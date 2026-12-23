const sql = require('../db.js');
const { serverError, withDriver } = require('./helpers.js');

// התאריך של היום בפורמט 2026-03-15
function todayText() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return now.getFullYear() + '-' + month + '-' + day;
}

// מזהה מהכתובת. מחזיר 0 אם הוא לא מספר תקין
function readId(text) {
  const id = Number(text);
  return Number.isInteger(id) && id > 0 ? id : 0;
}

// בדיקת תוכן ההערה. מחזירה הודעת שגיאה, או טקסט ריק אם תקין
function checkContent(content) {
  if (typeof content !== 'string' || content.trim() === '') {
    return 'יש לכתוב את תוכן ההערה.';
  }
  if (content.trim().length > 500) {
    return 'ההערה ארוכה מדי (עד 500 תווים).';
  }
  return '';
}

// GET /notes?userId=1 - הערות הרכב
function getNotes(req, res) {
  withDriver(res, req.query.userId, (userId, carId) => {
    sql.execute('SELECT id, content, related_item, date FROM notes WHERE car_id = ? ORDER BY id DESC', [carId], (err, rows) => {
      if (err) return serverError(res, err);
      res.json(rows.map(row => ({
        id: row.id,
        content: row.content,
        relatedItem: row.related_item,
        date: row.date
      })));
    });
  });
}

// POST /notes - הוספת הערה (התאריך נקבע בשרת)
function addNote(req, res) {
  const body = req.body || {};

  withDriver(res, body.userId, (userId, carId) => {
    const problem = checkContent(body.content);
    if (problem !== '') {
      return res.status(400).json({ error: problem });
    }

    sql.execute(
      'INSERT INTO notes (car_id, content, date) VALUES (?, ?, ?)',
      [carId, body.content.trim(), todayText()],
      (err, result) => {
        if (err) return serverError(res, err);
        res.status(201).json({ id: result.insertId });
      }
    );
  });
}

// PUT /notes/:id - עריכת תוכן ההערה
function updateNote(req, res) {
  const body = req.body || {};
  const noteId = readId(req.params.id);
  if (noteId === 0) {
    return res.status(400).json({ error: 'המזהה בכתובת אינו תקין.' });
  }

  withDriver(res, body.userId, (userId, carId) => {
    const problem = checkContent(body.content);
    if (problem !== '') {
      return res.status(400).json({ error: problem });
    }

    sql.execute('UPDATE notes SET content = ? WHERE id = ? AND car_id = ?', [body.content.trim(), noteId, carId], (err, result) => {
      if (err) return serverError(res, err);
      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'ההערה לא נמצאה.' });
      }
      res.json({ id: noteId });
    });
  });
}

// DELETE /notes/:id?userId=1
function deleteNote(req, res) {
  const noteId = readId(req.params.id);
  if (noteId === 0) {
    return res.status(400).json({ error: 'המזהה בכתובת אינו תקין.' });
  }

  withDriver(res, req.query.userId, (userId, carId) => {
    sql.execute('DELETE FROM notes WHERE id = ? AND car_id = ?', [noteId, carId], (err, result) => {
      if (err) return serverError(res, err);
      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'ההערה לא נמצאה.' });
      }
      res.json({ id: noteId });
    });
  });
}

module.exports = { getNotes, addNote, updateNote, deleteNote };
