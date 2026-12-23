const sql = require('../db.js');

// שגיאת שרת כללית: הפרטים נשארים בטרמינל ולא נשלחים למשתמש
function serverError(res, err) {
  console.error(err);
  return res.status(500).json({ error: 'אירעה שגיאה בשרת, נסו שוב.' });
}

// בודקת שהמשתמש קיים ומוצאת את הרכב שלו. משם ממשיכים לפעולה עצמה
function withDriver(res, userId, callback) {
  const id = Number(userId);
  if (userId === undefined || userId === null || userId === '' || !Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'מזהה המשתמש חסר או אינו תקין.' });
  }

  sql.execute('SELECT car_id FROM users WHERE id = ?', [id], (err, rows) => {
    if (err) return serverError(res, err);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'המשתמש לא נמצא.' });
    }
    callback(id, rows[0].car_id);
  });
}

module.exports = { serverError, withDriver };
