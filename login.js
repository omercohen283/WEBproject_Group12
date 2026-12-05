const usernameInput = document.getElementById("username");
usernameInput.value = myCarData.getCurrentDriver().name;

document.getElementById("login-form").addEventListener("submit", function (event) {
    event.preventDefault();
    window.location.href = "index.html";
});

lucide.createIcons();
