// קוד שמשותף לכל הדפים


// יציאה מהחשבון
function logout() {
    // מוחקים את פרטי הנהג שנשמרו בדפדפן לתצוגה
    localStorage.removeItem("mycar-user");
    // השרת מוחק את קוקי ההתחברות ומעביר לדף ההתחברות
    window.location.href = "/logout";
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

// חלונית אישור מחיקה - המחיקה רצה רק אחרי אישור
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

// מקש אסקייפ סוגר חלונית או טופס פתוח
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

const logoutButton = document.getElementById("logout-button");
if (logoutButton != null) {
    logoutButton.addEventListener("click", logout);
}
