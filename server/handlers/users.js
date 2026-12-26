const sql = require('../db.js');
const { serverError, withDriver, setLoginCookie, COOKIE_NAME } = require('./helpers.js');

// קוד רכב אקראי בן 6 תווים, למשל K3F9QZ
function makeCarCode() {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

// נהג חדש נשמר בטבלה ומוחזר ללקוח (בלי הסיסמה)
function saveDriver(res, name, email, password, carId, isOwner, carCode) {
  sql.execute(
    'INSERT INTO users (name, email, password, car_id, is_owner) VALUES (?, ?, ?, ?, ?)',
    [name, email, password, carId, isOwner],
    (err, result) => {
      // שני נרשמים עם אותו שם או מייל באותו רגע: ה-UNIQUE במסד עוצר את השני
      if (err && err.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ error: 'שם המשתמש או המייל כבר תפוסים.' });
      }
      if (err) return serverError(res, err);
      // נרשם חדש מחובר מיד, ולכן מקבל קוקי כמו בהתחברות
      setLoginCookie(res, result.insertId);
      res.status(201).json({
        id: result.insertId,
        name: name,
        carId: carId,
        isOwner: isOwner,
        // קוד הרכב נשלח רק לבעלים, שהוא זה שמזמין נהגים חדשים
        carCode: isOwner === 1 ? carCode : null
      });
    }
  );
}

// בדיקה פשוטה של כתובת מייל: טקסט, @, ואז דומיין עם נקודה, בלי רווחים
function isValidEmail(email) {
  return email.length <= 100 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// POST /register - הרשמה. בלי קוד רכב נפתח רכב חדש, עם קוד מצטרפים לרכב קיים
function register(req, res) {
  const { name, email, password, carCode } = req.body || {};

  // בדיקות תקינות בשרת, בלי להסתמך על הלקוח
  if (typeof name !== 'string' || name.trim() === '') {
    return res.status(400).json({ error: 'יש להזין שם משתמש.' });
  }
  if (name.trim().length > 30) {
    return res.status(400).json({ error: 'שם המשתמש ארוך מדי (עד 30 תווים).' });
  }
  if (typeof email !== 'string' || !isValidEmail(email.trim())) {
    return res.status(400).json({ error: 'כתובת המייל אינה תקינה.' });
  }
  if (typeof password !== 'string' || password.length < 4 || password.length > 50) {
    return res.status(400).json({ error: 'הסיסמה חייבת להכיל 4 עד 50 תווים.' });
  }
  // סיסמה שכולה רווחים לא נחשבת סיסמה
  if (password.trim() === '') {
    return res.status(400).json({ error: 'הסיסמה לא יכולה להכיל רק רווחים.' });
  }
  if (carCode !== undefined && typeof carCode !== 'string') {
    return res.status(400).json({ error: 'קוד הרכב אינו תקין.' });
  }

  const cleanName = name.trim();
  const cleanEmail = email.trim().toLowerCase();
  const cleanCode = (carCode || '').trim().toUpperCase();

  // האם השם או המייל כבר תפוסים
  sql.execute('SELECT name, email FROM users WHERE name = ? OR email = ?', [cleanName, cleanEmail], (err, rows) => {
    if (err) return serverError(res, err);
    if (rows.length > 0) {
      if (rows[0].email === cleanEmail) {
        return res.status(409).json({ error: 'כתובת המייל כבר רשומה.' });
      }
      return res.status(409).json({ error: 'שם המשתמש כבר תפוס.' });
    }

    // הצטרפות לרכב קיים לפי הקוד
    if (cleanCode !== '') {
      sql.execute('SELECT id FROM cars WHERE code = ?', [cleanCode], (err, cars) => {
        if (err) return serverError(res, err);
        if (cars.length === 0) {
          return res.status(404).json({ error: 'לא נמצא רכב עם הקוד הזה.' });
        }
        saveDriver(res, cleanName, cleanEmail, password, cars[0].id, 0, cleanCode);
      });
      return;
    }

    // פתיחת רכב חדש, והנהג שפתח אותו הוא הבעלים
    const newCode = makeCarCode();
    sql.execute('INSERT INTO cars (code) VALUES (?)', [newCode], (err, result) => {
      if (err) return serverError(res, err);
      saveDriver(res, cleanName, cleanEmail, password, result.insertId, 1, newCode);
    });
  });
}

// POST /login - התחברות לפי מייל וסיסמה
function login(req, res) {
  const { email, password } = req.body || {};

  if (typeof email !== 'string' || email.trim() === '' || typeof password !== 'string' || password === '') {
    return res.status(400).json({ error: 'יש להזין מייל וסיסמה.' });
  }
  if (!isValidEmail(email.trim())) {
    return res.status(400).json({ error: 'כתובת המייל אינה תקינה.' });
  }

  sql.execute(
    'SELECT users.id, users.name, users.password, users.car_id, users.is_owner, cars.code FROM users JOIN cars ON cars.id = users.car_id WHERE users.email = ?',
    [email.trim().toLowerCase()],
    (err, rows) => {
      if (err) return serverError(res, err);
      // את הסיסמה משווים ב-JavaScript ולא ב-SQL: המסד לא מבחין בין אותיות גדולות לקטנות,
      // ו-JavaScript כן ('Abcd' !== 'abcd')
      if (rows.length === 0 || rows[0].password !== password) {
        // לא מפרטים מה שגוי, כדי לא לחשוף אילו מיילים קיימים
        return res.status(401).json({ error: 'מייל או סיסמה שגויים.' });
      }
      const user = rows[0];
      // הסיסמה נכונה: השרת שומר בדפדפן קוקי עם מזהה המשתמש
      setLoginCookie(res, user.id);
      res.json({
        id: user.id,
        name: user.name,
        carId: user.car_id,
        isOwner: user.is_owner,
        carCode: user.is_owner === 1 ? user.code : null
      });
    }
  );
}

// GET /drivers - הנהגים של הרכב של המשתמש
function getDrivers(req, res) {
  withDriver(req, res, (userId, carId) => {
    sql.execute('SELECT id, name, is_owner FROM users WHERE car_id = ? ORDER BY id', [carId], (err, rows) => {
      if (err) return serverError(res, err);
      res.json(rows.map(row => ({ id: row.id, name: row.name, isOwner: row.is_owner })));
    });
  });
}

// GET /logout - יציאה: מוחקים את הקוקי וחוזרים לדף ההתחברות (כמו בהרצאה על Cookies)
function logout(req, res) {
  res.clearCookie(COOKIE_NAME);
  res.redirect('/login.html');
}

module.exports = { register, login, logout, getDrivers };
