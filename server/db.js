const mysql = require('mysql2');
const dbConfig = require('./db.config.js');

// חיבור אחד למסד הנתונים, כל הקבצים בשרת משתמשים בו (כמו בדוגמאות של הקורס)
const connection = mysql.createConnection({
  host: dbConfig.HOST,
  user: dbConfig.USER,
  password: dbConfig.PASSWORD,
  database: dbConfig.DB,
  allowPublicKeyRetrieval: true
});

// התחברות למסד
connection.connect(error => {
  if (error) throw error;
  console.log('Connected to MySQL');
});
module.exports = connection;
