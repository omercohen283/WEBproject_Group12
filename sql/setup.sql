-- יצירת מסד הנתונים והטבלאות של MyCar. מריצים פעם אחת.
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

-- נתוני התחלה (הרכב והנהגים מחלק ב'). הסיסמה של כולם 1234, רק לבדיקות
INSERT INTO cars (code, make, model, year, color, license_number, current_mileage)
VALUES ('AUDI01', 'אאודי', 'A1', '2016', 'לבן', '123-45-678', 98500);

INSERT INTO users (name, password, car_id, is_owner)
VALUES ('עומר', '1234', 1, 1),
       ('מיקה', '1234', 1, 0),
       ('טליה', '1234', 1, 0);
