-- יצירת מסד הנתונים והטבלאות של MyCar. מריצים פעם אחת (הנתונים להדגמה נמצאים ב-seed.sql)
CREATE DATABASE IF NOT EXISTS mycar CHARACTER SET utf8mb4;
USE mycar;

-- רכב. כל רכב מזוהה בקוד קצר שאפשר לתת לנהגים אחרים כדי שיצטרפו
CREATE TABLE IF NOT EXISTS cars (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(10) NOT NULL UNIQUE,
  make VARCHAR(50) NOT NULL DEFAULT '',
  model VARCHAR(50) NOT NULL DEFAULT '',
  year VARCHAR(4) NOT NULL DEFAULT '',
  color VARCHAR(30) NOT NULL DEFAULT '',
  license_number VARCHAR(20) NOT NULL DEFAULT '',
  current_mileage INT NOT NULL DEFAULT 0
);

-- נהג. שם המשתמש ייחודי, וכל נהג שייך לרכב אחד. is_owner = 1 אצל בעל הרכב
CREATE TABLE IF NOT EXISTS users (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(30) NOT NULL UNIQUE,
  password VARCHAR(50) NOT NULL,
  car_id INT NOT NULL,
  is_owner TINYINT NOT NULL DEFAULT 0
);

-- הוצאה של רכב. הסכום באגורות (מספר שלם) כדי לא לעבוד עם שברים
CREATE TABLE IF NOT EXISTS expenses (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  car_id INT NOT NULL,
  name VARCHAR(100) NOT NULL,
  category VARCHAR(20) NOT NULL,
  date VARCHAR(10) NOT NULL,
  cents INT NOT NULL,
  description VARCHAR(500) NOT NULL DEFAULT '',
  payer_id INT NOT NULL,
  created_by INT NOT NULL
);

-- חלוקת ההוצאה: שורה לכל נהג שמשתתף, עם החלק שלו באגורות
CREATE TABLE IF NOT EXISTS expense_shares (
  expense_id INT NOT NULL,
  user_id INT NOT NULL,
  cents INT NOT NULL,
  PRIMARY KEY (expense_id, user_id)
);
