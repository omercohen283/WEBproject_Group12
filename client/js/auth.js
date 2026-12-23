// שמירת הנהג שהתחבר בדפדפן, משותף לדף ההתחברות ולדף ההרשמה
// (הנתונים עצמם נמצאים במסד הנתונים בשרת, כאן שומרים רק מי המשתמש הנוכחי)
function saveLoggedInUser(user) {
    localStorage.setItem("mycar-user", JSON.stringify(user));
}

// שליחת טופס התחברות או הרשמה. אם הצליח - שומרים את הנהג, אחרת מציגים את השגיאה
function sendToServer(url, body, messageElement, onSuccess) {
    messageElement.textContent = "";

    callServer("POST", url, body, function (ok, data) {
        if (ok) {
            saveLoggedInUser(data);
            onSuccess(data);
        } else {
            messageElement.textContent = data.error;
        }
    });
}
