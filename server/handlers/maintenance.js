const sql = require('../db.js');
const { serverError, withDriver } = require('./helpers.js');

// התאריך של היום בפורמט 2026-03-15
function todayText() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return now.getFullYear() + '-' + month + '-' + day;
}

// האם הטקסט הוא תאריך אמיתי בפורמט 2026-03-15 (דוחה למשל 2026-02-31)
function isRealDate(text) {
  if (typeof text !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = new Date(text);
  return !isNaN(date) && date.toISOString().slice(0, 10) === text;
}

// מספר שלם בין 0 ל-2,000,000 (מקבלת מספר או טקסט של מספר)
function isKilometer(value) {
  if (typeof value !== 'number' && typeof value !== 'string') return false;
  if (String(value).trim() === '') return false;
  const number = Number(value);
  return Number.isInteger(number) && number >= 0 && number <= 2000000;
}

// ערך ריק (או לא נשלח) אומר "לא צוין"
function isEmpty(value) {
  return value === undefined || value === null || value === '';
}

// מזהה מהכתובת. מחזיר 0 אם הוא לא מספר תקין
function readId(text) {
  const id = Number(text);
  return Number.isInteger(id) && id > 0 ? id : 0;
}

// קילומטראז' שנשמר במסד: מספר, או NULL אם לא צוין
function kilometerOrNull(value) {
  return isEmpty(value) ? null : Number(value);
}

// ---------- תזכורות ----------

// GET /reminders
function getReminders(req, res) {
  withDriver(req, res, (userId, carId) => {
    sql.execute('SELECT id, type, date, kilometer FROM reminders WHERE car_id = ? ORDER BY id', [carId], (err, rows) => {
      if (err) return serverError(res, err);
      res.json(rows.map(row => ({
        id: row.id,
        type: row.type,
        date: row.date,
        kilometer: row.kilometer === null ? '' : row.kilometer
      })));
    });
  });
}

// POST /reminders - הוספת תזכורת. התאריך חייב להיות בעתיד
function addReminder(req, res) {
  const body = req.body || {};

  withDriver(req, res, (userId, carId) => {
    if (typeof body.type !== 'string' || body.type.trim() === '') {
      return res.status(400).json({ error: 'יש לבחור סוג תזכורת.' });
    }
    if (body.type.trim().length > 100) {
      return res.status(400).json({ error: 'סוג התזכורת ארוך מדי (עד 100 תווים).' });
    }
    if (!isRealDate(body.date) || body.date <= todayText()) {
      return res.status(400).json({ error: 'תאריך התזכורת חייב להיות תאריך תקין בעתיד.' });
    }
    if (!isEmpty(body.kilometer) && !isKilometer(body.kilometer)) {
      return res.status(400).json({ error: 'הקילומטראז\' חייב להיות מספר שלם בין 0 ל-2,000,000.' });
    }

    sql.execute(
      'INSERT INTO reminders (car_id, type, date, kilometer) VALUES (?, ?, ?, ?)',
      [carId, body.type.trim(), body.date, kilometerOrNull(body.kilometer)],
      (err, result) => {
        if (err) return serverError(res, err);
        res.status(201).json({ id: result.insertId });
      }
    );
  });
}

// PUT /reminders/:id - עדכון תאריך וקילומטראז'. שדה ריק משאיר את הערך הקיים
function updateReminder(req, res) {
  const body = req.body || {};
  const reminderId = readId(req.params.id);
  if (reminderId === 0) {
    return res.status(400).json({ error: 'המזהה בכתובת אינו תקין.' });
  }

  withDriver(req, res, (userId, carId) => {
    if (!isEmpty(body.date) && (!isRealDate(body.date) || body.date <= todayText())) {
      return res.status(400).json({ error: 'תאריך התזכורת חייב להיות תאריך תקין בעתיד.' });
    }
    if (!isEmpty(body.kilometer) && !isKilometer(body.kilometer)) {
      return res.status(400).json({ error: 'הקילומטראז\' חייב להיות מספר שלם בין 0 ל-2,000,000.' });
    }

    sql.execute('SELECT date, kilometer FROM reminders WHERE id = ? AND car_id = ?', [reminderId, carId], (err, rows) => {
      if (err) return serverError(res, err);
      if (rows.length === 0) {
        return res.status(404).json({ error: 'התזכורת לא נמצאה.' });
      }

      const date = isEmpty(body.date) ? rows[0].date : body.date;
      const kilometer = isEmpty(body.kilometer) ? rows[0].kilometer : Number(body.kilometer);
      sql.execute('UPDATE reminders SET date = ?, kilometer = ? WHERE id = ?', [date, kilometer, reminderId], (err) => {
        if (err) return serverError(res, err);
        res.json({ id: reminderId });
      });
    });
  });
}

// DELETE /reminders/:id
function deleteReminder(req, res) {
  const reminderId = readId(req.params.id);
  if (reminderId === 0) {
    return res.status(400).json({ error: 'המזהה בכתובת אינו תקין.' });
  }

  withDriver(req, res, (userId, carId) => {
    sql.execute('DELETE FROM reminders WHERE id = ? AND car_id = ?', [reminderId, carId], (err, result) => {
      if (err) return serverError(res, err);
      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'התזכורת לא נמצאה.' });
      }
      res.json({ id: reminderId });
    });
  });
}

// ---------- טיפולים ----------

// GET /treatments - הטיפולים המתוכננים והטיפולים שבוצעו
function getTreatments(req, res) {
  withDriver(req, res, (userId, carId) => {
    sql.execute(
      'SELECT id, name, status, planned_date, planned_kilometer, completion_date, completion_kilometer, cost_cents FROM treatments WHERE car_id = ? ORDER BY id',
      [carId],
      (err, rows) => {
        if (err) return serverError(res, err);

        const planned = [];
        const completed = [];
        for (const row of rows) {
          if (row.status === 'planned') {
            planned.push({
              id: row.id,
              name: row.name,
              plannedDate: row.planned_date,
              plannedKilometer: row.planned_kilometer === null ? '' : row.planned_kilometer
            });
          } else {
            completed.push({
              id: row.id,
              name: row.name,
              completionDate: row.completion_date,
              completionKilometer: row.completion_kilometer === null ? '' : row.completion_kilometer,
              costCents: row.cost_cents
            });
          }
        }
        res.json({ planned: planned, completed: completed });
      }
    );
  });
}

// POST /treatments - הוספת טיפול מתוכנן. התאריך חייב להיות בעתיד
function addTreatment(req, res) {
  const body = req.body || {};

  withDriver(req, res, (userId, carId) => {
    if (typeof body.name !== 'string' || body.name.trim() === '') {
      return res.status(400).json({ error: 'יש להזין סוג טיפול.' });
    }
    if (body.name.trim().length > 100) {
      return res.status(400).json({ error: 'שם הטיפול ארוך מדי (עד 100 תווים).' });
    }
    if (!isRealDate(body.plannedDate) || body.plannedDate <= todayText()) {
      return res.status(400).json({ error: 'תאריך היעד של הטיפול חייב להיות תאריך תקין בעתיד.' });
    }
    if (!isEmpty(body.plannedKilometer) && !isKilometer(body.plannedKilometer)) {
      return res.status(400).json({ error: 'הקילומטראז\' חייב להיות מספר שלם בין 0 ל-2,000,000.' });
    }

    sql.execute(
      'INSERT INTO treatments (car_id, name, status, planned_date, planned_kilometer) VALUES (?, ?, \'planned\', ?, ?)',
      [carId, body.name.trim(), body.plannedDate, kilometerOrNull(body.plannedKilometer)],
      (err, result) => {
        if (err) return serverError(res, err);
        res.status(201).json({ id: result.insertId });
      }
    );
  });
}

// PUT /treatments/:id - עריכת תאריך וקילומטראז' יעד של טיפול מתוכנן.
// תאריך ריק משאיר את התאריך הקודם (כמו בתזכורות), קילומטראז' ריק מנקה אותו
function updateTreatment(req, res) {
  const body = req.body || {};
  const treatmentId = readId(req.params.id);
  if (treatmentId === 0) {
    return res.status(400).json({ error: 'המזהה בכתובת אינו תקין.' });
  }

  withDriver(req, res, (userId, carId) => {
    if (!isEmpty(body.plannedDate) && (!isRealDate(body.plannedDate) || body.plannedDate <= todayText())) {
      return res.status(400).json({ error: 'תאריך היעד של הטיפול חייב להיות תאריך תקין בעתיד.' });
    }
    if (!isEmpty(body.plannedKilometer) && !isKilometer(body.plannedKilometer)) {
      return res.status(400).json({ error: 'הקילומטראז\' חייב להיות מספר שלם בין 0 ל-2,000,000.' });
    }

    sql.execute(
      'SELECT planned_date FROM treatments WHERE id = ? AND car_id = ? AND status = \'planned\'',
      [treatmentId, carId],
      (err, rows) => {
        if (err) return serverError(res, err);
        if (rows.length === 0) {
          return res.status(404).json({ error: 'הטיפול המתוכנן לא נמצא.' });
        }

        const plannedDate = isEmpty(body.plannedDate) ? rows[0].planned_date : body.plannedDate;
        sql.execute(
          'UPDATE treatments SET planned_date = ?, planned_kilometer = ? WHERE id = ?',
          [plannedDate, kilometerOrNull(body.plannedKilometer), treatmentId],
          (err) => {
            if (err) return serverError(res, err);
            res.json({ id: treatmentId });
          }
        );
      }
    );
  });
}

// PUT /treatments/:id/complete - סימון טיפול מתוכנן כבוצע (עדכון של אותה שורה)
function completeTreatment(req, res) {
  const body = req.body || {};
  const treatmentId = readId(req.params.id);
  if (treatmentId === 0) {
    return res.status(400).json({ error: 'המזהה בכתובת אינו תקין.' });
  }

  withDriver(req, res, (userId, carId) => {
    if (!isRealDate(body.completionDate) || body.completionDate > todayText()) {
      return res.status(400).json({ error: 'תאריך הביצוע חייב להיות תאריך תקין שאינו בעתיד.' });
    }
    if (!isKilometer(body.completionKilometer)) {
      return res.status(400).json({ error: 'הקילומטראז\' חייב להיות מספר שלם בין 0 ל-2,000,000.' });
    }
    if (!Number.isInteger(body.costCents) || body.costCents < 0 || body.costCents > 100000000) {
      return res.status(400).json({ error: 'עלות הטיפול חייבת להיות סכום תקין (עד מיליון ש"ח).' });
    }

    sql.execute(
      'UPDATE treatments SET status = \'completed\', completion_date = ?, completion_kilometer = ?, cost_cents = ? WHERE id = ? AND car_id = ? AND status = \'planned\'',
      [body.completionDate, Number(body.completionKilometer), body.costCents, treatmentId, carId],
      (err, result) => {
        if (err) return serverError(res, err);
        if (result.affectedRows === 0) {
          return res.status(404).json({ error: 'הטיפול המתוכנן לא נמצא.' });
        }
        res.json({ id: treatmentId });
      }
    );
  });
}

// DELETE /treatments/:id - מחיקת טיפול (מתוכנן או שבוצע)
function deleteTreatment(req, res) {
  const treatmentId = readId(req.params.id);
  if (treatmentId === 0) {
    return res.status(400).json({ error: 'המזהה בכתובת אינו תקין.' });
  }

  withDriver(req, res, (userId, carId) => {
    sql.execute('DELETE FROM treatments WHERE id = ? AND car_id = ?', [treatmentId, carId], (err, result) => {
      if (err) return serverError(res, err);
      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'הטיפול לא נמצא.' });
      }
      res.json({ id: treatmentId });
    });
  });
}

module.exports = {
  getReminders, addReminder, updateReminder, deleteReminder,
  getTreatments, addTreatment, updateTreatment, completeTreatment, deleteTreatment
};
