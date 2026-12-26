const sql = require('../db.js');
const { serverError, withDriver } = require('./helpers.js');

const CATEGORIES = ['fuel', 'insurance', 'maintenance', 'repair', 'other'];

// האם הטקסט הוא תאריך אמיתי בפורמט 2026-03-15 (דוחה למשל 2026-02-31)
function isRealDate(text) {
  if (typeof text !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = new Date(text);
  return !isNaN(date) && date.toISOString().slice(0, 10) === text;
}

// התאריך של היום בפורמט 2026-03-15
function todayText() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return now.getFullYear() + '-' + month + '-' + day;
}

// בדיקות תקינות להוצאה. מחזירה הודעת שגיאה, או טקסט ריק אם הכול תקין
function checkExpense(body, driverIds) {
  if (typeof body.name !== 'string' || body.name.trim() === '') {
    return 'יש למלא שם הוצאה.';
  }
  if (body.name.trim().length > 100) {
    return 'שם ההוצאה ארוך מדי (עד 100 תווים).';
  }
  if (!CATEGORIES.includes(body.category)) {
    return 'יש לבחור קטגוריה.';
  }
  if (!isRealDate(body.date)) {
    return 'יש להזין תאריך תקין.';
  }
  // הוצאה היא משהו שכבר שולם, ולכן התאריך לא יכול להיות בעתיד
  if (body.date > todayText()) {
    return 'תאריך ההוצאה לא יכול להיות בעתיד.';
  }
  if (!Number.isInteger(body.cents) || body.cents <= 0 || body.cents > 100000000) {
    return 'הסכום חייב להיות חיובי, עד מיליון ש"ח.';
  }
  if (body.description !== undefined && (typeof body.description !== 'string' || body.description.length > 500)) {
    return 'התיאור אינו תקין (עד 500 תווים).';
  }
  if ((typeof body.payer !== 'number' && typeof body.payer !== 'string') || !driverIds.includes(Number(body.payer))) {
    return 'יש לבחור נהג ששילם.';
  }
  if (typeof body.shares !== 'object' || body.shares === null || Array.isArray(body.shares)) {
    return 'החלוקה אינה תקינה.';
  }

  let total = 0;
  let count = 0;
  let onlyDriver = 0;
  const seen = [];
  for (const driverId in body.shares) {
    const share = body.shares[driverId];
    if (!driverIds.includes(Number(driverId)) || !Number.isInteger(share) || share <= 0) {
      return 'החלוקה כוללת משתתף או סכום לא תקינים.';
    }
    // "1" ו-"01" הם אותו נהג
    if (seen.includes(Number(driverId))) {
      return 'החלוקה כוללת את אותו נהג יותר מפעם אחת.';
    }
    seen.push(Number(driverId));
    total += share;
    count++;
    onlyDriver = Number(driverId);
  }
  if (count === 0) {
    return 'יש לבחור לפחות משתתף אחד.';
  }
  if (total !== body.cents) {
    return 'סכום החלוקה חייב להיות שווה לסכום ההוצאה.';
  }
  if (count === 1 && onlyDriver !== Number(body.payer)) {
    return 'בהוצאה אישית (משתתף אחד) המשתתף הוא גם המשלם.';
  }
  return '';
}

// מזהה הוצאה מהכתובת. מחזיר 0 אם הוא לא מספר תקין
function readId(text) {
  const id = Number(text);
  return Number.isInteger(id) && id > 0 ? id : 0;
}

// שמירת החלוקה: שאילתת INSERT לכל משתתף.
// כשכל השאילתות הסתיימו קוראים ל-done. אם אחת נכשלה, קוראים ל-done עם השגיאה פעם אחת בלבד
function saveShares(expenseId, shares, done) {
  const driverIds = Object.keys(shares);
  let left = driverIds.length;
  let failed = false;

  for (const driverId of driverIds) {
    sql.execute(
      'INSERT INTO expense_shares (expense_id, user_id, cents) VALUES (?, ?, ?)',
      [expenseId, Number(driverId), shares[driverId]],
      (err) => {
        if (failed) return;
        if (err) {
          failed = true;
          return done(err);
        }
        left = left - 1;
        if (left === 0) done(null);
      }
    );
  }
}

// הנהגים של הרכב, כדי לוודא שהמשלם והמשתתפים שייכים לאותו רכב
function getDriverIds(res, carId, callback) {
  sql.execute('SELECT id FROM users WHERE car_id = ?', [carId], (err, rows) => {
    if (err) return serverError(res, err);
    callback(rows.map(row => row.id));
  });
}

// GET /expenses - כל ההוצאות של הרכב, כולל החלוקה
function getExpenses(req, res) {
  withDriver(req, res, (userId, carId) => {
    sql.execute(
      'SELECT id, name, category, date, cents, description, payer_id, created_by FROM expenses WHERE car_id = ? ORDER BY id',
      [carId],
      (err, expenseRows) => {
        if (err) return serverError(res, err);

        sql.execute(
          'SELECT s.expense_id, s.user_id, s.cents FROM expense_shares s JOIN expenses e ON e.id = s.expense_id WHERE e.car_id = ?',
          [carId],
          (err, shareRows) => {
            if (err) return serverError(res, err);

            const list = [];
            const byId = {};
            for (const row of expenseRows) {
              const expense = {
                id: row.id,
                name: row.name,
                category: row.category,
                date: row.date,
                cents: row.cents,
                description: row.description,
                payer: row.payer_id,
                createdBy: row.created_by,
                shares: {}
              };
              byId[row.id] = expense;
              list.push(expense);
            }
            for (const row of shareRows) {
              byId[row.expense_id].shares[row.user_id] = row.cents;
            }
            res.json(list);
          }
        );
      }
    );
  });
}

// POST /expenses - הוספת הוצאה. השרת בודק הכול מחדש ולא סומך על הלקוח
function addExpense(req, res) {
  const body = req.body || {};

  withDriver(req, res, (userId, carId) => {
    getDriverIds(res, carId, (driverIds) => {
      const problem = checkExpense(body, driverIds);
      if (problem !== '') {
        return res.status(400).json({ error: problem });
      }

      sql.execute(
        'INSERT INTO expenses (car_id, name, category, date, cents, description, payer_id, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [carId, body.name.trim(), body.category, body.date, body.cents, (body.description || '').trim(), Number(body.payer), userId],
        (err, result) => {
          if (err) return serverError(res, err);

          saveShares(result.insertId, body.shares, (err) => {
            if (err) {
              // אם החלוקה נכשלה לא משאירים הוצאה בלי חלוקה
              sql.execute('DELETE FROM expenses WHERE id = ?', [result.insertId], () => {});
              return serverError(res, err);
            }
            res.status(201).json({ id: result.insertId });
          });
        }
      );
    });
  });
}

// PUT /expenses/:id - עריכת הוצאה. רק מי שהוסיף אותה יכול לערוך
function updateExpense(req, res) {
  const body = req.body || {};
  const expenseId = readId(req.params.id);
  if (expenseId === 0) {
    return res.status(400).json({ error: 'המזהה בכתובת אינו תקין.' });
  }

  withDriver(req, res, (userId, carId) => {
    sql.execute('SELECT created_by FROM expenses WHERE id = ? AND car_id = ?', [expenseId, carId], (err, rows) => {
      if (err) return serverError(res, err);
      if (rows.length === 0) {
        return res.status(404).json({ error: 'ההוצאה לא נמצאה.' });
      }
      if (rows[0].created_by !== userId) {
        return res.status(403).json({ error: 'אפשר לערוך רק הוצאות שהוספת.' });
      }

      getDriverIds(res, carId, (driverIds) => {
        const problem = checkExpense(body, driverIds);
        if (problem !== '') {
          return res.status(400).json({ error: problem });
        }

        // 1. מעדכנים את פרטי ההוצאה
        sql.execute(
          'UPDATE expenses SET name = ?, category = ?, date = ?, cents = ?, description = ?, payer_id = ? WHERE id = ?',
          [body.name.trim(), body.category, body.date, body.cents, (body.description || '').trim(), Number(body.payer), expenseId],
          (err) => {
            if (err) return serverError(res, err);

            // 2. מוחקים את החלוקה הישנה
            sql.execute('DELETE FROM expense_shares WHERE expense_id = ?', [expenseId], (err) => {
              if (err) return serverError(res, err);

              // 3. שומרים את החלוקה החדשה
              saveShares(expenseId, body.shares, (err) => {
                if (err) return serverError(res, err);
                res.json({ id: expenseId });
              });
            });
          }
        );
      });
    });
  });
}

// DELETE /expenses/:id - מחיקת הוצאה. רק מי שהוסיף אותה יכול למחוק
function deleteExpense(req, res) {
  const expenseId = readId(req.params.id);
  if (expenseId === 0) {
    return res.status(400).json({ error: 'המזהה בכתובת אינו תקין.' });
  }

  withDriver(req, res, (userId, carId) => {
    sql.execute('SELECT created_by FROM expenses WHERE id = ? AND car_id = ?', [expenseId, carId], (err, rows) => {
      if (err) return serverError(res, err);
      if (rows.length === 0) {
        return res.status(404).json({ error: 'ההוצאה לא נמצאה.' });
      }
      if (rows[0].created_by !== userId) {
        return res.status(403).json({ error: 'אפשר למחוק רק הוצאות שהוספת.' });
      }

      // קודם מוחקים את החלוקה של ההוצאה, ואחר כך את ההוצאה עצמה
      sql.execute('DELETE FROM expense_shares WHERE expense_id = ?', [expenseId], (err) => {
        if (err) return serverError(res, err);

        sql.execute('DELETE FROM expenses WHERE id = ?', [expenseId], (err) => {
          if (err) return serverError(res, err);
          res.json({ id: expenseId });
        });
      });
    });
  });
}

// GET /balances - יתרה מול כל נהג אחר. חיובי = חייבים לי, שלילי = אני חייב
function getBalances(req, res) {
  withDriver(req, res, (userId, carId) => {
    sql.execute('SELECT id, name FROM users WHERE car_id = ? ORDER BY id', [carId], (err, drivers) => {
      if (err) return serverError(res, err);

      sql.execute(
        'SELECT e.payer_id, s.user_id, s.cents FROM expenses e JOIN expense_shares s ON s.expense_id = e.id WHERE e.car_id = ?',
        [carId],
        (err, shareRows) => {
          if (err) return serverError(res, err);

          const rows = [];
          let netCents = 0;
          for (const driver of drivers) {
            if (driver.id === userId) continue;

            let cents = 0;
            for (const share of shareRows) {
              if (share.payer_id === userId && share.user_id === driver.id) cents += share.cents;
              if (share.payer_id === driver.id && share.user_id === userId) cents -= share.cents;
            }
            rows.push({ driverId: driver.id, name: driver.name, cents: cents });
            netCents += cents;
          }
          res.json({ rows: rows, netCents: netCents });
        }
      );
    });
  });
}

module.exports = { getExpenses, addExpense, updateExpense, deleteExpense, getBalances };
