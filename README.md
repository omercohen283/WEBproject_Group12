# MyCar - ניהול רכב משותף

פרויקט הקורס "בניית מערכות מבוססות WEB", קבוצה 12.
אתר לניהול רכב משותף: הוצאות וחלוקה בין הנהגים, יתרות, תחזוקה ותיק רכב.
צד לקוח ב-HTML, CSS ו-JavaScript, צד שרת ב-Node.js ו-Express, ומסד נתונים MySQL.

## מבנה הפרויקט

```
client/          קבצי צד הלקוח (דפי HTML, css, js, תמונות)
server/          צד השרת
  index.js         הקמת השרת והגדרת ה-routes
  db.config.js     הגדרות החיבור למסד (המשתמש והסיסמה מגיעים ממשתני סביבה)
  db.js            החיבור ל-MySQL
  handlers/        הפונקציות שמטפלות בבקשות (משתמשים, רכב, הוצאות, תחזוקה)
sql/
  setup.sql        יצירת מסד הנתונים והטבלאות
  seed.sql         נתוני הדגמה (רכב, שלושה נהגים והוצאות)
package.json     התלויות של הפרויקט
```

## מה צריך להתקין

1. [Node.js](https://nodejs.org)
2. [MySQL Community Server](https://dev.mysql.com/downloads/mysql/)

## התקנה והפעלה

כל הפקודות מורצות בטרמינל, בתיקיית הפרויקט (אלא אם כתוב אחרת).

**1. התקנת התלויות** (יוצר את התיקייה `node_modules`):

```
npm install
```

**2. יצירת משתמש במסד הנתונים.** נכנסים ל-MySQL עם המשתמש root:

```
mysql -u root -p
```

(ב-Mac, אם הפקודה לא נמצאת: `/usr/local/mysql/bin/mysql -u root -p`)

ובתוכו מריצים, כשבמקום `YOUR_PASSWORD` בוחרים סיסמה משלכם:

```
CREATE USER IF NOT EXISTS 'mycar_user'@'localhost' IDENTIFIED BY 'YOUR_PASSWORD';
GRANT ALL PRIVILEGES ON mycar.* TO 'mycar_user'@'localhost';
exit
```

**3. יצירת מסד הנתונים והטבלאות, והכנסת נתוני ההדגמה** (מבקש את סיסמת root):

```
mysql -u root -p < sql/setup.sql
mysql -u root -p < sql/seed.sql
```

**4. הגדרת פרטי החיבור.** הסיסמה לא נכתבת בקוד, אלא בטרמינל שבו מפעילים את השרת
(צריך לעשות את זה בכל טרמינל חדש):

```
export DB_USER=mycar_user
read -s DB_PASSWORD
export DB_PASSWORD
```

אחרי הפקודה `read -s DB_PASSWORD` מקלידים את הסיסמה (לא רואים אותה) ולוחצים Enter.
ב-Git Bash ב-Windows אפשר `read -s -p "MySQL password: " DB_PASSWORD`.

**5. הפעלת השרת:**

```
npm start
```

או `npm run dev`, שמפעיל מחדש את השרת אוטומטית בכל שינוי בקוד. אם הכול תקין תופיע ההודעה
`Connected to MySQL`.

**6. פתיחת האתר** בדפדפן: http://localhost:3000/login.html

## משתמשי הדגמה

הסיסמה של כולם היא `1234`:

| שם | מייל | תפקיד |
|---|---|---|
| מיקה | mika@mycar.com | בעלת הרכב |
| עומר | omer@mycar.com | נהג |
| טליה | talia@mycar.com | נהג |

ההתחברות היא עם מייל וסיסמה.

אפשר גם להירשם בדף ההרשמה: בלי קוד רכב נפתח רכב חדש (והנהג הוא הבעלים שלו),
ועם קוד רכב מצטרפים לרכב קיים. קוד הרכב של נתוני ההדגמה הוא `AUDI01`.

## Routes של השרת

| שיטה | נתיב | תיאור |
|---|---|---|
| POST | `/register` | הרשמה עם שם, מייל וסיסמה (פתיחת רכב חדש או הצטרפות עם קוד) |
| POST | `/login` | התחברות עם מייל וסיסמה |
| GET | `/drivers?userId=` | נהגי הרכב |
| GET | `/car?userId=` | פרטי הרכב (קוד הרכב מוצג רק לבעלים) |
| PUT | `/car` | עדכון פרטי הרכב (רק בעל הרכב) |
| GET | `/expenses?userId=` | הוצאות הרכב |
| POST | `/expenses` | הוספת הוצאה |
| PUT | `/expenses/:id` | עריכת הוצאה (רק מי שהוסיף אותה) |
| DELETE | `/expenses/:id?userId=` | מחיקת הוצאה (רק מי שהוסיף אותה) |
| GET | `/balances?userId=` | יתרות מול שאר הנהגים |
| GET | `/reminders?userId=` | תזכורות הרכב |
| POST | `/reminders` | הוספת תזכורת (תאריך עתידי) |
| PUT | `/reminders/:id` | עדכון תאריך וקילומטראז' של תזכורת |
| DELETE | `/reminders/:id?userId=` | מחיקת תזכורת |
| GET | `/treatments?userId=` | טיפולים מתוכננים וטיפולים שבוצעו |
| POST | `/treatments` | הוספת טיפול מתוכנן |
| PUT | `/treatments/:id` | עריכת תאריך וקילומטראז' יעד של טיפול מתוכנן |
| PUT | `/treatments/:id/complete` | סימון טיפול כבוצע |
| DELETE | `/treatments/:id?userId=` | מחיקת טיפול |
| GET | `/notes?userId=` | הערות על הרכב (החדשה ראשונה) |
| POST | `/notes` | הוספת הערה |
| PUT | `/notes/:id` | עריכת הערה |
| DELETE | `/notes/:id?userId=` | מחיקת הערה |
| GET | `/documents?userId=` | רשימת מסמכי הרכב |
| POST | `/documents` | הוספת מסמך (נשמרים רק הפרטים, לא הקובץ עצמו) |
| DELETE | `/documents/:id?userId=` | מחיקת מסמך |

## הערות

- הסיסמאות של הנהגים נשמרות במסד כטקסט רגיל (לא נלמד אצלנו הצפנה). באתר אמיתי היו מצפינים אותן.
- זיהוי המשתמש נעשה לפי מזהה שנשלח בכל בקשה, ללא cookies או sessions.
- במסמכים נשמרים בשרת רק פרטי המסמך (שם, סוג, תאריך, הערה). הקובץ עצמו לא נשמר, ולכן קובץ שהועלה נפתח רק עד רענון הדף.
