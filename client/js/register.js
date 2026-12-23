const registerForm = document.getElementById("register-form");
const registerMessage = document.getElementById("register-message");
const registerDone = document.getElementById("register-done");

registerForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const body = {
        name: document.getElementById("username").value,
        email: document.getElementById("email").value,
        password: document.getElementById("password").value,
        carCode: document.getElementById("car-code").value
    };

    // אחרי הרשמה מציגים את קוד הרכב, כדי שאפשר יהיה לתת אותו לנהגים אחרים
    sendToServer("/register", body, registerMessage, function (user) {
        registerForm.style.display = "none";
        document.getElementById("new-car-code").textContent = user.carCode;
        registerDone.style.display = "block";
    });
});

lucide.createIcons();
