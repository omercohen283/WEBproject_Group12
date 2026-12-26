const registerForm = document.getElementById("register-form");
const registerMessage = document.getElementById("register-message");
const registerDone = document.getElementById("register-done");

// שליחת טופס ההרשמה
registerForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const body = {
        name: document.getElementById("username").value,
        email: document.getElementById("email").value,
        password: document.getElementById("password").value,
        carCode: document.getElementById("car-code").value
    };

    // אחרי הרשמה: מי שפתח רכב חדש רואה את קוד הרכב כדי לתת אותו לנהגים אחרים,
    // ומי שהצטרף לרכב קיים רואה רק הודעת הצלחה
    sendToServer("/register", body, registerMessage, function (user) {
        registerForm.style.display = "none";
        if (user.isOwner == 1) {
            document.getElementById("new-car-code").textContent = user.carCode;
        } else {
            document.getElementById("owner-done").style.display = "none";
            document.getElementById("joined-done").style.display = "block";
        }
        registerDone.style.display = "block";
    });
});

lucide.createIcons();
