// page-helpers.js - פונקציות עזר שמשותפות לדף התחזוקה ולדף תיק הרכב

// קיצור ל-document.getElementById
function getElement(id) {
    return document.getElementById(id);
}

// ערך של שדה בטופס בלי רווחים בקצוות
function valueFrom(form, name) {
    const field = form.elements.namedItem(name);
    if (field == null) {
        return "";
    }
    return field.value.trim();
}

// מספר עם שתי ספרות (5 הופך ל-"05")
function twoDigits(number) {
    if (number < 10) {
        return "0" + number;
    }
    return "" + number;
}

// תאריך מהשרת (2026-03-15) בתצוגה 15/03/2026, כמו בשאר האתר
function formatDate(value) {
    if (!value) {
        return "לא צוין";
    }

    const parts = value.split("-");
    if (parts.length != 3) {
        return value;
    }
    return parts[2] + "/" + parts[1] + "/" + parts[0];
}

// סכום בשקלים בתצוגה 150.00 ₪
function formatCurrency(value) {
    const number = Number(value) || 0;
    return number.toFixed(2) + " ₪";
}

// תאריך בפורמט של שדה תאריך: 2026-03-15
function localDateValue(date) {
    return date.getFullYear() + "-" + twoDigits(date.getMonth() + 1) + "-" + twoDigits(date.getDate());
}

// האם התאריך אחרי היום (טקסטים בפורמט 2026-03-15 אפשר להשוות ישירות)
function isFutureDate(value) {
    if (!value) {
        return false;
    }
    return value > localDateValue(new Date());
}

// האם התאריך כבר עבר (היום עצמו לא נחשב כעבר)
function isPastDate(value) {
    if (!value) {
        return false;
    }
    return value < localDateValue(new Date());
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

    // הודעת שגיאה של הדפדפן אם נבחר תאריך שאינו עתידי
    function validate() {
        if (!input.value && !required) {
            input.setCustomValidity("");
            return;
        }
        if (isFutureDate(input.value)) {
            input.setCustomValidity("");
        } else {
            input.setCustomValidity("יש לבחור תאריך עתידי.");
        }
    }

    input.addEventListener("input", validate);
    input.addEventListener("change", validate);
    validate();
}

// מציירת מחדש את האייקונים (ספריית lucide) אחרי שהוספנו אלמנטים לדף
function refreshIcons() {
    if (window.lucide && window.lucide.createIcons) {
        window.lucide.createIcons();
    }
}

// מוסיפה כפתור מחיקה לשורה ומחזירה אותו, כדי לחבר אליו את פעולת המחיקה
function addDeleteButton(parent, action, label) {
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("data-action", action);
    button.setAttribute("aria-label", label);
    const icon = document.createElement("i");
    icon.setAttribute("data-lucide", "trash-2");
    button.appendChild(icon);
    button.appendChild(document.createTextNode(" מחיקה"));
    parent.appendChild(button);
    return button;
}

// הודעת מצב בתחתית הדף (בדף התחזוקה או בדף תיק הרכב)
function showMessage(message) {
    let status = getElement("maintenance-message");
    if (status == null) {
        status = getElement("passport-message");
    }

    if (status != null) {
        status.textContent = message;
    }
}

// כפתורי סגירה (X) של טפסים שנפתחים בתוך details: כל כפתור סוגר את ה-details שהוא נמצא בתוכו
function installCloseButtons(parent) {
    const buttons = parent.querySelectorAll("[data-action='close-details']");
    for (const button of buttons) {
        button.addEventListener("click", function () {
            // עולים מהכפתור למעלה עד שמגיעים לתגית details
            let element = button.parentNode;
            while (element != null && element.tagName != "DETAILS") {
                element = element.parentNode;
            }
            if (element != null) {
                element.open = false;
            }
        });
    }
}
