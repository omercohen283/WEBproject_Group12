// פרטי החיבור למסד הנתונים. את המשתמש והסיסמה לא כותבים בקוד אלא בטרמינל:
// export DB_USER=mycar_user
// read -s "DB_PASSWORD?MySQL password: "
// export DB_PASSWORD

module.exports = {
  HOST: 'localhost',
  USER: process.env.DB_USER,
  PASSWORD: process.env.DB_PASSWORD,
  DB: 'mycar'
};
