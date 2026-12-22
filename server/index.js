const express = require('express');
const path = require('path');
const app = express();
const port = 3000;

// קריאת גוף הבקשה (JSON וטפסים רגילים)
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// הגשת קבצי הלקוח (HTML, CSS, JS, תמונות) מתיקיית client
app.use(express.static(path.join(__dirname, '..', 'client')));

// Browser: http://localhost:3000/status
// route בדיקה, רק כדי לראות שהשרת עובד
app.get('/status', (req, res) => {
  res.send('Server is running');
});

app.listen(port, () => {
  console.log('Listening on port ' + port);
});
