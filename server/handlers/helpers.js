const sql = require('../db.js');

// שגיאת שרת כללית: הפרטים נשארים בטרמינל ולא נשלחים למשתמש
function serverError(res, err) {
  console.error(err);
  return res.status(500).json({ error: 'אירעה שגיאה בשרת, נסו שוב.' });
}

// שם הקוקי שבו נשמר מזהה המשתמש המחובר
const COOKIE_NAME = 'mycarUser';

// אחרי התחברות או הרשמה מוצלחת: שומרים בדפדפן קוקי עם מזהה המשתמש (כמו בהרצאה על Cookies)
function setLoginCookie(res, userId) {
  res.cookie(COOKIE_NAME, String(userId), {
    httpOnly: true, // ג'אווהסקריפט בדף לא יכול לקרוא או לשנות את הקוקי
    secure: false, // ב-localhost אין HTTPS. באתר אמיתי שמים true
    sameSite: 'Strict', // הקוקי לא נשלח מאתרים אחרים (הגנה מ-CSRF)
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 ימים במילישניות
  });
}

// מזהה המשתמש נקרא מהקוקי שהשרת שמר בהתחברות, ולא ממה שהלקוח שולח.
// בודקת שהמשתמש קיים ומוצאת את הרכב שלו. משם ממשיכים לפעולה עצמה
function withDriver(req, res, callback) {
  const userId = req.cookies[COOKIE_NAME];
  if (userId === undefined) {
    return res.status(401).json({ error: 'יש להתחבר כדי להמשיך.' });
  }

  const id = Number(userId);
  if (!Number.isInteger(id) || id <= 0) {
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

module.exports = { serverError, withDriver, setLoginCookie, COOKIE_NAME };
