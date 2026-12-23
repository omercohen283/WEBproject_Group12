const sql = require('../db.js');
const { serverError, withDriver } = require('./helpers.js');

// קוד רכב אקראי בן 6 תווים, למשל K3F9QZ
function makeCarCode() {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

// נהג חדש נשמר בטבלה ומוחזר ללקוח (בלי הסיסמה)
function saveDriver(res, name, password, carId, isOwner, carCode) {
  sql.execute(
    'INSERT INTO users (name, password, car_id, is_owner) VALUES (?, ?, ?, ?)',
    [name, password, carId, isOwner],
    (err, result) => {
      if (err) return serverError(res, err);
      res.status(201).json({
        id: result.insertId,
        name: name,
        carId: carId,
        isOwner: isOwner,
        carCode: carCode
      });
    }
  );
}

// POST /register - הרשמה. בלי קוד רכב נפתח רכב חדש, עם קוד מצטרפים לרכב קיים
function register(req, res) {
  const { name, password, carCode } = req.body || {};

  // בדיקות תקינות בשרת, בלי להסתמך על הלקוח
  if (typeof name !== 'string' || name.trim() === '') {
    return res.status(400).json({ error: 'יש להזין שם משתמש.' });
  }
  if (name.trim().length > 30) {
    return res.status(400).json({ error: 'שם המשתמש ארוך מדי (עד 30 תווים).' });
  }
  if (typeof password !== 'string' || password.length < 4 || password.length > 50) {
    return res.status(400).json({ error: 'הסיסמה חייבת להכיל 4 עד 50 תווים.' });
  }
  if (carCode !== undefined && typeof carCode !== 'string') {
    return res.status(400).json({ error: 'קוד הרכב אינו תקין.' });
  }

  const cleanName = name.trim();
  const cleanCode = (carCode || '').trim().toUpperCase();

  // האם השם כבר תפוס
  sql.execute('SELECT id FROM users WHERE name = ?', [cleanName], (err, rows) => {
    if (err) return serverError(res, err);
    if (rows.length > 0) {
      return res.status(409).json({ error: 'שם המשתמש כבר תפוס.' });
    }

    // הצטרפות לרכב קיים לפי הקוד
    if (cleanCode !== '') {
      sql.execute('SELECT id FROM cars WHERE code = ?', [cleanCode], (err, cars) => {
        if (err) return serverError(res, err);
        if (cars.length === 0) {
          return res.status(404).json({ error: 'לא נמצא רכב עם הקוד הזה.' });
        }
        saveDriver(res, cleanName, password, cars[0].id, 0, cleanCode);
      });
      return;
    }

    // פתיחת רכב חדש, והנהג שפתח אותו הוא הבעלים
    const newCode = makeCarCode();
    sql.execute('INSERT INTO cars (code) VALUES (?)', [newCode], (err, result) => {
      if (err) return serverError(res, err);
      saveDriver(res, cleanName, password, result.insertId, 1, newCode);
    });
  });
}

// POST /login - התחברות לפי שם וסיסמה
function login(req, res) {
  const { name, password } = req.body || {};

  if (typeof name !== 'string' || name.trim() === '' || typeof password !== 'string' || password === '') {
    return res.status(400).json({ error: 'יש להזין שם משתמש וסיסמה.' });
  }

  sql.execute(
    'SELECT users.id, users.name, users.car_id, users.is_owner, cars.code FROM users JOIN cars ON cars.id = users.car_id WHERE users.name = ? AND users.password = ?',
    [name.trim(), password],
    (err, rows) => {
      if (err) return serverError(res, err);
      if (rows.length === 0) {
        // לא מפרטים מה שגוי, כדי לא לחשוף אילו שמות קיימים
        return res.status(401).json({ error: 'שם משתמש או סיסמה שגויים.' });
      }
      const user = rows[0];
      res.json({
        id: user.id,
        name: user.name,
        carId: user.car_id,
        isOwner: user.is_owner,
        carCode: user.code
      });
    }
  );
}

// GET /drivers?userId=1 - הנהגים של הרכב של המשתמש
function getDrivers(req, res) {
  withDriver(res, req.query.userId, (userId, carId) => {
    sql.execute('SELECT id, name, is_owner FROM users WHERE car_id = ? ORDER BY id', [carId], (err, rows) => {
      if (err) return serverError(res, err);
      res.json(rows.map(row => ({ id: row.id, name: row.name, isOwner: row.is_owner })));
    });
  });
}

module.exports = { register, login, getDrivers };
