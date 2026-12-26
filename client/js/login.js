const loginForm = document.getElementById("login-form");
const loginMessage = document.getElementById("login-message");

// שליחת טופס ההתחברות
loginForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const body = {
        email: document.getElementById("email").value,
        password: document.getElementById("password").value
    };

    // התחברות מוצלחת מעבירה לדף הבית
    sendToServer("/login", body, loginMessage, function () {
        window.location.href = "index.html";
    });
});

lucide.createIcons();
