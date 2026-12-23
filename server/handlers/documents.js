const sql = require('../db.js');
const { serverError, withDriver } = require('./helpers.js');

const TYPES = ['license', 'insurance', 'test', 'treatment', 'repair', 'other'];

// האם הטקסט הוא תאריך אמיתי בפורמט 2026-03-15 (דוחה למשל 2026-02-31)
function isRealDate(text) {
  if (typeof text !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = new Date(text);
  return !isNaN(date) && date.toISOString().slice(0, 10) === text;
}

// מזהה מהכתובת. מחזיר 0 אם הוא לא מספר תקין
function readId(text) {
  const id = Number(text);
  return Number.isInteger(id) && id > 0 ? id : 0;
}

// GET /documents?userId=1 - פרטי המסמכים של הרכב
function getDocuments(req, res) {
  withDriver(res, req.query.userId, (userId, carId) => {
    sql.execute('SELECT id, name, type, date, note, is_image, url FROM documents WHERE car_id = ? ORDER BY id', [carId], (err, rows) => {
      if (err) return serverError(res, err);
      res.json(rows.map(row => ({
        id: row.id,
        name: row.name,
        type: row.type,
        date: row.date,
        note: row.note,
        isImage: row.is_image === 1,
        url: row.url
      })));
    });
  });
}

// POST /documents - שמירת פרטי מסמך. הקובץ עצמו לא נשמר בשרת, רק שמו וסוגו
function addDocument(req, res) {
  const body = req.body || {};

  withDriver(res, body.userId, (userId, carId) => {
    if (typeof body.name !== 'string' || body.name.trim() === '' || body.name.trim().length > 200) {
      return res.status(400).json({ error: 'שם הקובץ חסר או ארוך מדי.' });
    }

    // רק תמונה או PDF. סוג הקובץ נקבע לפי הסיומת
    const isImage = /\.(avif|bmp|gif|jpe?g|png|svg|webp)$/i.test(body.name.trim());
    const isPdf = /\.pdf$/i.test(body.name.trim());
    if (!isImage && !isPdf) {
      return res.status(400).json({ error: 'אפשר להציג רק קובצי תמונה או PDF.' });
    }
    if (!TYPES.includes(body.type)) {
      return res.status(400).json({ error: 'יש לבחור סוג מסמך.' });
    }
    if (body.date !== undefined && body.date !== '' && !isRealDate(body.date)) {
      return res.status(400).json({ error: 'התאריך אינו תקין.' });
    }
    if (body.note !== undefined && (typeof body.note !== 'string' || body.note.trim().length > 300)) {
      return res.status(400).json({ error: 'ההערה ארוכה מדי (עד 300 תווים).' });
    }

    sql.execute(
      'INSERT INTO documents (car_id, name, type, date, note, is_image) VALUES (?, ?, ?, ?, ?, ?)',
      [carId, body.name.trim(), body.type, body.date || '', (body.note || '').trim(), isImage ? 1 : 0],
      (err, result) => {
        if (err) return serverError(res, err);
        res.status(201).json({ id: result.insertId });
      }
    );
  });
}

// DELETE /documents/:id?userId=1
function deleteDocument(req, res) {
  const documentId = readId(req.params.id);
  if (documentId === 0) {
    return res.status(400).json({ error: 'המזהה בכתובת אינו תקין.' });
  }

  withDriver(res, req.query.userId, (userId, carId) => {
    sql.execute('DELETE FROM documents WHERE id = ? AND car_id = ?', [documentId, carId], (err, result) => {
      if (err) return serverError(res, err);
      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'המסמך לא נמצא.' });
      }
      res.json({ id: documentId });
    });
  });
}

module.exports = { getDocuments, addDocument, deleteDocument };
