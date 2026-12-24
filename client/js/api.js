// api.js - תקשורת עם השרת, ופרטי הנהג שהתחבר

// הנהג שהתחבר (נשמר בדפדפן בזמן ההתחברות), או null אם לא התחבר
function getLoggedInUser() {
    const text = localStorage.getItem("mycar-user");
    if (text == null) {
        return null;
    }
    // אם הנתון השמור פגום, מתייחסים אליו כאילו המשתמש לא התחבר
    try {
        return JSON.parse(text);
    } catch (error) {
        localStorage.removeItem("mycar-user");
        return null;
    }
}

// מי שלא התחבר מועבר לדף ההתחברות
function requireLogin() {
    const user = getLoggedInUser();
    if (user == null) {
        window.location.href = "login.html";
    }
    return user;
}

// שליחת בקשה לשרת. בסוף נקראת onDone(הצליח, מידע) - המידע הוא התשובה, או {error} אם נכשל
function callServer(method, url, body, onDone) {
    const options = { method: method, headers: {} };
    if (body != null) {
        options.headers["Content-Type"] = "application/json";
        options.body = JSON.stringify(body);
    }

    fetch(url, options)
        .then(function (response) {
            // 401 = אין קוקי התחברות (למשל הוא פג אחרי 7 ימים): חוזרים לדף ההתחברות.
            // בדף ההתחברות עצמו 401 פירושו סיסמה שגויה, ולכן שם לא מעבירים
            if (response.status == 401 && url != "/login") {
                localStorage.removeItem("mycar-user");
                window.location.href = "login.html";
            }
            return response.json().then(function (data) {
                return { ok: response.ok, data: data };
            });
        })
        .then(
            function (result) {
                onDone(result.ok, result.data);
            },
            function () {
                onDone(false, { error: "לא ניתן להתחבר לשרת. בדקו שהשרת פועל ונסו שוב." });
            }
        );
}
