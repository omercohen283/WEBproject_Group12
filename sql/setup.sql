-- יצירת מסד הנתונים והטבלאות של MyCar. מריצים פעם אחת (הנתונים להדגמה נמצאים ב-seed.sql)
-- קידוד עברית לחיבור הנוכחי
SET NAMES utf8mb4;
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
  email VARCHAR(100) NOT NULL UNIQUE,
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

-- תזכורת של הרכב (טסט, ביטוח). תאריך ריק אם לא נקבע, וקילומטראז' ריק (NULL) אם לא נקבע
CREATE TABLE IF NOT EXISTS reminders (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  car_id INT NOT NULL,
  type VARCHAR(100) NOT NULL,
  date VARCHAR(10) NOT NULL DEFAULT '',
  kilometer INT NULL
);

-- טיפול. status = 'planned' לטיפול מתוכנן, ו-'completed' אחרי שסימנו אותו כבוצע
-- (סימון כבוצע הוא עדכון של אותה שורה, והעלות נשמרת באגורות)
CREATE TABLE IF NOT EXISTS treatments (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  car_id INT NOT NULL,
  name VARCHAR(100) NOT NULL,
  status VARCHAR(10) NOT NULL DEFAULT 'planned',
  planned_date VARCHAR(10) NOT NULL DEFAULT '',
  planned_kilometer INT NULL,
  completion_date VARCHAR(10) NOT NULL DEFAULT '',
  completion_kilometer INT NULL,
  cost_cents INT NULL
);

-- הערה על הרכב. התאריך הוא היום שבו נכתבה
CREATE TABLE IF NOT EXISTS notes (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  car_id INT NOT NULL,
  content VARCHAR(500) NOT NULL,
  related_item VARCHAR(100) NOT NULL DEFAULT '',
  date VARCHAR(10) NOT NULL
);

-- מסמך של הרכב. נשמרים רק פרטי המסמך, לא הקובץ עצמו.
-- url מלא רק במסמכי ההדגמה (תמונות שנמצאות בתיקיית images)
CREATE TABLE IF NOT EXISTS documents (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  car_id INT NOT NULL,
  name VARCHAR(200) NOT NULL,
  type VARCHAR(20) NOT NULL,
  date VARCHAR(10) NOT NULL DEFAULT '',
  note VARCHAR(300) NOT NULL DEFAULT '',
  is_image TINYINT NOT NULL DEFAULT 0,
  url VARCHAR(300) NOT NULL DEFAULT ''
);
