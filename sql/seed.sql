-- נתוני הדגמה (הרכב והנהגים והוצאות מחלק ב'). מריצים פעם אחת אחרי setup.sql
-- הסיסמה של כל הנהגים היא 1234, רק לבדיקות
-- קידוד עברית: בלי השורה הזו שמות בעברית יכולים להישמר משובשים (למשל ב-Windows)
SET NAMES utf8mb4;
USE mycar;

INSERT INTO cars (code, make, model, year, color, license_number, current_mileage)
VALUES ('AUDI01', 'אאודי', 'A1', '2016', 'לבן', '123-45-678', 98500);

-- מיקה (2) היא בעלת הרכב
INSERT INTO users (name, email, password, car_id, is_owner)
VALUES ('עומר', 'omer@mycar.com', '1234', 1, 0),
       ('מיקה', 'mika@mycar.com', '1234', 1, 1),
       ('טליה', 'talia@mycar.com', '1234', 1, 0);

INSERT INTO expenses (car_id, name, category, date, cents, description, payer_id, created_by)
VALUES (1, 'דלק', 'fuel', DATE_FORMAT(CURDATE(), '%Y-%m-01'), 30000, '', 3, 3),
       (1, 'תיקון מראה', 'repair', DATE_FORMAT(CURDATE(), '%Y-%m-02'), 45000, '', 2, 2),
       (1, 'ביטוח יומי', 'insurance', DATE_FORMAT(CURDATE(), '%Y-%m-03'), 25000, 'ביטוח לבן זוג יומי', 3, 3),
       (1, 'טיפול תקופתי', 'maintenance', DATE_FORMAT(CURDATE(), '%Y-%m-04'), 157000, '', 2, 2),
       (1, 'שטיפת רכב', 'other', DATE_FORMAT(CURDATE(), '%Y-%m-05'), 8000, '', 1, 1);

INSERT INTO expense_shares (expense_id, user_id, cents)
VALUES (1, 1, 10000), (1, 2, 10000), (1, 3, 10000),
       (2, 2, 45000),
       (3, 3, 25000),
       (4, 1, 52334), (4, 2, 52333), (4, 3, 52333),
       (5, 1, 4000), (5, 3, 4000);

INSERT INTO reminders (car_id, type, date, kilometer)
VALUES (1, 'טסט לרכב', '2026-02-09', 105000),
       (1, 'חידוש ביטוח', '2026-08-08', NULL),
       (1, 'חידוש רישיון פלסטיק - מיקה', '2026-12-25', NULL);

INSERT INTO treatments (car_id, name, status, planned_date, planned_kilometer, completion_date, completion_kilometer, cost_cents)
VALUES (1, 'החלפת רפידות בלם', 'planned', '2027-03-15', 110000, '', NULL, NULL),
       (1, 'טיפול תקופתי', 'completed', DATE_FORMAT(CURDATE(), '%Y-%m-04'), NULL, DATE_FORMAT(CURDATE(), '%Y-%m-04'), 98000, 157000),
       (1, 'החלפת מצבר', 'completed', '2026-05-12', NULL, '2026-05-12', 91500, 250000);

INSERT INTO notes (car_id, content, related_item, date)
VALUES (1, 'חידוש רישיון פלסטיק למיקה בתאריך 25.12.2026', 'רישיון נהיגה - מיקה', DATE_FORMAT(CURDATE(), '%Y-%m-05'));

INSERT INTO documents (car_id, name, type, date, note, is_image, url)
VALUES (1, 'insurance-2025-2026.png', 'insurance', '2025-08-08', 'ביטוח רכב 2025-2026', 1, 'images/documents/insurance-2025-2026.png'),
       (1, 'test-2025.png', 'test', '2025-02-09', 'אישור טסט שנתי 2025', 1, 'images/documents/test-2025.png'),
       (1, 'receipt-mirror-repair.png', 'repair', DATE_FORMAT(CURDATE(), '%Y-%m-02'), 'קבלה - תיקון מראה (₪450)', 1, 'images/documents/receipt-mirror-repair.png'),
       (1, 'receipt-fuel.png', 'other', DATE_FORMAT(CURDATE(), '%Y-%m-01'), 'קבלה - דלק (₪300)', 1, 'images/documents/receipt-fuel.png'),
       (1, 'receipt-service.png', 'treatment', DATE_FORMAT(CURDATE(), '%Y-%m-04'), 'קבלה - טיפול תקופתי (₪1570)', 1, 'images/documents/receipt-service.png'),
       (1, 'license-omer.png', 'other', '2019-03-14', 'רישיון נהיגה - עומר', 1, 'images/licenses/license-omer.png'),
       (1, 'license-mika.png', 'other', '2020-12-25', 'רישיון נהיגה - מיקה (תוקף עד 25.12.2026)', 1, 'images/licenses/license-mika.png'),
       (1, 'license-talia.png', 'other', '2021-06-02', 'רישיון נהיגה - טליה', 1, 'images/licenses/license-talia.png');
