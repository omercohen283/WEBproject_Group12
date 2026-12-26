// פרטי החיבור למסד הנתונים. את המשתמש והסיסמה לא כותבים בקוד אלא בטרמינל, לפני שמפעילים את השרת.
// Mac or Linux:
//   export DB_USER=mycar_user
//   read -s DB_PASSWORD
//   export DB_PASSWORD
// Git Bash on Windows:
//   export DB_USER=mycar_user
//   read -s -p "MySQL password: " DB_PASSWORD
//   export DB_PASSWORD

module.exports = {
  HOST: 'localhost',
  USER: process.env.DB_USER,
  PASSWORD: process.env.DB_PASSWORD,
  DB: 'mycar'
};
