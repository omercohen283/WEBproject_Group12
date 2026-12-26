const sql = require('../db.js');
const { serverError, withDriver } = require('./helpers.js');

// פרטי הרכב. את קוד הרכב רואה רק הבעלים
function getCar(req, res) {
  withDriver(req, res, (userId, carId) => {
    sql.execute(
      'SELECT cars.code, cars.make, cars.model, cars.year, cars.color, cars.license_number, cars.current_mileage, users.id AS owner_id, users.name AS owner_name FROM cars LEFT JOIN users ON users.car_id = cars.id AND users.is_owner = 1 WHERE cars.id = ?',
      [carId],
      (err, rows) => {
        if (err) return serverError(res, err);
        if (rows.length === 0) {
          return res.status(404).json({ error: 'הרכב לא נמצא.' });
        }

        const car = rows[0];
        // בודקים אם המשתמש הוא בעל הרכב
        const isOwner = car.owner_id === userId;
        res.json({
          make: car.make,
          model: car.model,
          year: car.year,
          color: car.color,
          licenseNumber: car.license_number,
          currentMileage: car.current_mileage,
          ownerId: car.owner_id,
          ownerName: car.owner_name,
          code: isOwner ? car.code : undefined
        });
      }
    );
  });
}

// בדיקות תקינות לפרטי הרכב. מחזירה הודעת שגיאה, או טקסט ריק אם הכול תקין
function checkCar(body) {
  const currentYear = new Date().getFullYear();

  if (typeof body.make !== 'string' || body.make.trim() === '') {
    return 'יש למלא יצרן.';
  }
  if (body.make.trim().length > 50) {
    return 'שם היצרן ארוך מדי (עד 50 תווים).';
  }
  if (body.model !== undefined && (typeof body.model !== 'string' || body.model.trim().length > 50)) {
    return 'הדגם אינו תקין (עד 50 תווים).';
  }

  const year = Number(body.year);
  if ((typeof body.year !== 'string' && typeof body.year !== 'number') || String(body.year).trim() === '' ||
      !Number.isInteger(year) || year < 1900 || year > currentYear) {
    return 'שנת הייצור חייבת להיות בין 1900 ל-' + currentYear + '.';
  }

  if (body.color !== undefined && (typeof body.color !== 'string' || body.color.trim().length > 30)) {
    return 'הצבע אינו תקין (עד 30 תווים).';
  }
  if (typeof body.licenseNumber !== 'string' || body.licenseNumber.trim() === '') {
    return 'יש למלא מספר רישוי.';
  }
  if (body.licenseNumber.trim().length > 20) {
    return 'מספר הרישוי ארוך מדי (עד 20 תווים).';
  }

  const mileage = Number(body.currentMileage);
  if ((typeof body.currentMileage !== 'string' && typeof body.currentMileage !== 'number') ||
      String(body.currentMileage).trim() === '' || !Number.isInteger(mileage) || mileage < 0 || mileage > 2000000) {
    return 'הקילומטראז\' חייב להיות מספר שלם בין 0 ל-2,000,000.';
  }
  return '';
}

// עדכון פרטי הרכב - רק בעל הרכב יכול
function updateCar(req, res) {
  const body = req.body || {};

  withDriver(req, res, (userId, carId) => {
    sql.execute('SELECT is_owner FROM users WHERE id = ?', [userId], (err, rows) => {
      if (err) return serverError(res, err);
      if (rows[0].is_owner !== 1) {
        return res.status(403).json({ error: 'רק בעל הרכב יכול לעדכן את פרטי הרכב.' });
      // בדיקת הנתונים
      }

      const problem = checkCar(body);
      if (problem !== '') {
        return res.status(400).json({ error: problem });
      }

      sql.execute(
        'UPDATE cars SET make = ?, model = ?, year = ?, color = ?, license_number = ?, current_mileage = ? WHERE id = ?',
        [body.make.trim(), (body.model || '').trim(), String(Number(body.year)), (body.color || '').trim(), body.licenseNumber.trim(), Number(body.currentMileage), carId],
        (err) => {
          if (err) return serverError(res, err);
          res.json({ id: carId });
        }
      );
    });
  });
}

module.exports = { getCar, updateCar };
