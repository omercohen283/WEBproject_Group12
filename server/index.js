const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const users = require('./handlers/users.js');
const expenses = require('./handlers/expenses.js');
const car = require('./handlers/car.js');
const maintenance = require('./handlers/maintenance.js');
const notes = require('./handlers/notes.js');
const documents = require('./handlers/documents.js');
const { serverError } = require('./handlers/helpers.js');
const app = express();
const port = 3000;

// קריאת גוף הבקשה (JSON וטפסים רגילים)
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// קריאת הקוקיז שהדפדפן שולח. בלי זה req.cookies ריק
app.use(cookieParser());

// הגשת קבצי הלקוח (HTML, CSS, JS, תמונות) מתיקיית client
app.use(express.static(path.join(__dirname, '..', 'client')));

// Browser: http://localhost:3000/status
// route בדיקה, רק כדי לראות שהשרת עובד
app.get('/status', (req, res) => {
  res.send('Server is running');
});

// הרשמה, התחברות ויציאה (הרשמה והתחברות נשלחות עם fetch)
app.post('/register', users.register);
app.post('/login', users.login);
app.get('/logout', users.logout);
app.get('/drivers', users.getDrivers);

// פרטי הרכב
app.get('/car', car.getCar);
app.put('/car', car.updateCar);

// הוצאות ויתרות (המשתמש מזוהה לפי הקוקי שנשמר בהתחברות)
app.get('/expenses', expenses.getExpenses);
app.post('/expenses', expenses.addExpense);
app.put('/expenses/:id', expenses.updateExpense);
app.delete('/expenses/:id', expenses.deleteExpense);
app.get('/balances', expenses.getBalances);

// תחזוקה: תזכורות וטיפולים
app.get('/reminders', maintenance.getReminders);
app.post('/reminders', maintenance.addReminder);
app.put('/reminders/:id', maintenance.updateReminder);
app.delete('/reminders/:id', maintenance.deleteReminder);
app.get('/treatments', maintenance.getTreatments);
app.post('/treatments', maintenance.addTreatment);
app.put('/treatments/:id', maintenance.updateTreatment);
app.put('/treatments/:id/complete', maintenance.completeTreatment);
app.delete('/treatments/:id', maintenance.deleteTreatment);

// תיק הרכב: הערות ומסמכים
app.get('/notes', notes.getNotes);
app.post('/notes', notes.addNote);
app.put('/notes/:id', notes.updateNote);
app.delete('/notes/:id', notes.deleteNote);
app.get('/documents', documents.getDocuments);
app.post('/documents', documents.addDocument);
app.delete('/documents/:id', documents.deleteDocument);

// route שלא קיים: תשובה ב-JSON ולא דף HTML
app.use((req, res) => {
  res.status(404).json({ error: 'הכתובת המבוקשת לא נמצאה.' });
});

// טיפול בשגיאות (4 פרמטרים = error middleware של Express)
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'גוף הבקשה אינו JSON תקין.' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'גוף הבקשה גדול מדי.' });
  }
  // 500 עם הודעה כללית, הפרטים רק בטרמינל
  serverError(res, err);
});

app.listen(port, () => {
  console.log('Listening on port ' + port);
});
