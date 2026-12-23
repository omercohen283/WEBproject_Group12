// page-helpers.js - פונקציות עזר שמשותפות לדף התחזוקה ולדף תיק הרכב

function getElement(id) {
    return document.getElementById(id);
}

// ערך של שדה בטופס בלי רווחים בקצוות
function valueFrom(form, name) {
    const field = form.elements.namedItem(name);
    return field ? field.value.trim() : "";
}

// פונקציות עזר לתאריכים ולסכומים
function formatDate(value) {
    if (!value) {
        return "לא צוין";
    }

    const date = new Date(`${value}T00:00:00`);
    return Number.isNaN(date.getTime())
        ? value
        : new Intl.DateTimeFormat("he-IL").format(date);
}

function formatCurrency(value) {
    return new Intl.NumberFormat("he-IL", {
        style: "currency",
        currency: "ILS"
    }).format(Number(value) || 0);
}

function localDateValue(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function isFutureDate(value) {
    return Boolean(value) && value > localDateValue(new Date());
}

// האם התאריך כבר עבר (היום עצמו לא נחשב כעבר)
function isPastDate(value) {
    return Boolean(value) && value < localDateValue(new Date());
}

// מגבילה שדה תאריך לתאריכים עתידיים בלבד
function configureFutureDateInput(input, required) {
    if (!input) {
        return;
    }

    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    input.min = localDateValue(tomorrow);
    input.required = required;

    const validate = () => {
        if (!input.value && !required) {
            input.setCustomValidity("");
            return;
        }
        input.setCustomValidity(
            isFutureDate(input.value)
                ? ""
                : "יש לבחור תאריך עתידי."
        );
    };

    input.addEventListener("input", validate);
    input.addEventListener("change", validate);
    validate();
}

function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === "function") {
        window.lucide.createIcons();
    }
}

// מוסיפה כפתור מחיקה לשורה
function addDeleteButton(parent, action, label) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.action = action;
    button.setAttribute("aria-label", label);
    const icon = document.createElement("i");
    icon.dataset.lucide = "trash-2";
    button.append(icon, document.createTextNode(" מחיקה"));
    parent.append(button);
}

// הודעת מצב בתחתית הדף (בדף התחזוקה או בדף תיק הרכב)
function showMessage(message) {
    const status = getElement("maintenance-message") || getElement("passport-message");

    if (status) {
        status.textContent = message;
    }
}

// כפתור סגירה של טפסים שנפתחים בתוך details
document.addEventListener("click", (event) => {
    const closeButton = event.target.closest("[data-action='close-details']");
    if (!closeButton) {
        return;
    }
    const details = closeButton.closest("details");
    if (details) {
        details.open = false;
    }
});
