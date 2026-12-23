const mysql = require('mysql2');
const dbConfig = require('./db.config.js');

// מאגר חיבורים (pool) למסד הנתונים, כל הקבצים בשרת משתמשים בו.
// טרנזקציה לוקחת חיבור משלה, כדי שבקשות אחרות לא ייכנסו לתוכה
const pool = mysql.createPool({
  host: dbConfig.HOST,
  user: dbConfig.USER,
  password: dbConfig.PASSWORD,
  database: dbConfig.DB,
  allowPublicKeyRetrieval: true
});

// בדיקה שהחיבור עובד כשהשרת עולה
pool.getConnection((error, connection) => {
  if (error) throw error;
  console.log('Connected to MySQL');
  connection.release();
});
module.exports = pool;
