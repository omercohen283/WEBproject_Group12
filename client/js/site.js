// site.js - קוד שמשותף לכל הדפים


// בחירת משתמש בסימולציה
function showUserSelect() {
    const select = document.getElementById("user-select");
    if (select == null) {
        return;
    }

    const currentDriver = myCarData.getCurrentDriver();
    select.textContent = "";

    for (let driver of myCarData.getDrivers()) {
        const option = document.createElement("option");
        option.value = driver.id;
        option.textContent = driver.name;
        if (currentDriver != null && driver.id == currentDriver.id) {
            option.selected = true;
        }
        select.appendChild(option);
    }
}

// החלפת משתמש והטענה מחדש של הדף
function changeUser() {
    const select = document.getElementById("user-select");
    myCarData.setCurrentDriver(select.value);
    window.location.reload();
}

function logout() {
    // מוחקים את הנהג שהתחבר (נשמר בדפדפן בזמן ההתחברות)
    localStorage.removeItem("mycar-user");
    window.location.href = "login.html";
}

let confirmModal = null;
let confirmText = null;
let confirmAction = null;

// חלונית אישור מחיקה
function buildConfirmModal() {
    confirmModal = document.createElement("div");
    confirmModal.id = "confirm-modal";
    confirmModal.setAttribute("role", "alertdialog");
    confirmModal.setAttribute("aria-modal", "true");
    confirmModal.setAttribute("aria-labelledby", "confirm-text");

    const box = document.createElement("div");
    box.className = "confirm-box";

    const icon = document.createElement("div");
    icon.className = "confirm-icon";
    icon.innerHTML = "<i data-lucide='trash-2'></i>";

    confirmText = document.createElement("p");
    confirmText.id = "confirm-text";

    const buttons = document.createElement("div");
    buttons.className = "confirm-buttons";

    const yesButton = document.createElement("button");
    yesButton.type = "button";
    yesButton.id = "confirm-yes";
    yesButton.textContent = "מחיקה";

    const noButton = document.createElement("button");
    noButton.type = "button";
    noButton.id = "confirm-no";
    noButton.textContent = "ביטול";

    buttons.appendChild(yesButton);
    buttons.appendChild(noButton);
    box.appendChild(icon);
    box.appendChild(confirmText);
    box.appendChild(buttons);
    confirmModal.appendChild(box);
    document.body.appendChild(confirmModal);

    yesButton.addEventListener("click", function () {
        const action = confirmAction;
        closeConfirm();
        if (action != null) {
            action();
        }
    });
    noButton.addEventListener("click", closeConfirm);

    confirmModal.addEventListener("click", function (event) {
        if (event.target == confirmModal) {
            closeConfirm();
        }
    });

    if (window.lucide) {
        lucide.createIcons();
    }
}

// חלונית אישור מחיקה; action רץ רק אחרי אישור
function askToDelete(kind, name, action) {
    if (confirmModal == null) {
        buildConfirmModal();
    }

    confirmAction = action;
    confirmText.textContent = "בטוח/ה שאת/ה רוצה למחוק את " + kind + ' "' + name + '"?';
    confirmModal.style.display = "block";
    document.getElementById("confirm-no").focus();
}

function closeConfirm() {
    confirmAction = null;
    if (confirmModal != null) {
        confirmModal.style.display = "none";
    }
}

// מקש Escape סוגר חלונית או טופס פתוח
document.addEventListener("keydown", function (event) {
    if (event.key != "Escape") {
        return;
    }

    if (confirmModal != null && confirmModal.style.display == "block") {
        closeConfirm();
        return;
    }

    for (const details of document.querySelectorAll("main details[open]")) {
        details.open = false;
    }
});

showUserSelect();

const userSelect = document.getElementById("user-select");
if (userSelect != null) {
    userSelect.addEventListener("change", changeUser);
}

const logoutButton = document.getElementById("logout-button");
if (logoutButton != null) {
    logoutButton.addEventListener("click", logout);
}
