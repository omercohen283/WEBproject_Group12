// שמירת הנהג שהתחבר בדפדפן, משותף לדף ההתחברות ולדף ההרשמה
// (הנתונים עצמם נמצאים במסד הנתונים בשרת, כאן שומרים רק מי המשתמש הנוכחי)
function saveLoggedInUser(user) {
    localStorage.setItem("mycar-user", JSON.stringify(user));

    // זמני: שאר הדפים עדיין קוראים נהגים מ-myCarData, אז מתאימים לפי שם
    for (const driver of myCarData.getDrivers()) {
        if (driver.name == user.name) {
            myCarData.setCurrentDriver(driver.id);
        }
    }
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
