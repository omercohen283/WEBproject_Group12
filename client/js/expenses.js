

// הנהג שהתחבר. מי שלא התחבר מועבר לדף ההתחברות
const loggedInUser = requireLogin();
let drivers = [];
let currentDriverId = loggedInUser == null ? 0 : loggedInUser.id;
let expenses = [];
let editingId = null;
let manualSplit = false;

const form = document.getElementById("expense-form");
const panel = document.getElementById("expense-modal");
const openButton = document.getElementById("open-expense-modal");
const closeButton = document.getElementById("close-expense-modal");
const descriptionButton = document.getElementById("show-description");
const descriptionContainer = document.getElementById("description-container");
const description = document.getElementById("description");
const expenseName = document.getElementById("expense-name");
const amount = document.getElementById("amount");
const amountError = document.getElementById("amount-error");
const category = document.getElementById("category");
const date = document.getElementById("expense-date");
const payer = document.getElementById("payer");
const participants = document.getElementById("participants-list");
const shares = document.getElementById("split-amounts");
const splitTotal = document.getElementById("split-total");
const equalSplitButton = document.getElementById("equal-split-button");
const error = document.getElementById("split-error");
const message = document.getElementById("form-message");
const submitButton = document.getElementById("expense-submit-button");
const filterSelect = document.getElementById("filter-category");
const historyBody = document.getElementById("expenses-body");
const filteredTotal = document.getElementById("filtered-total");

// הצגה והסתרה של החלונית הקופצת
function showElement(element) {
    element.style.display = "block";
}

function hideElement(element) {
    element.style.display = "none";
}

function isShown(element) {
    return element.style.display == "block";
}

// טעינת הנהגים וההוצאות מהשרת
function loadPageData(onLoaded) {
    callServer("GET", "/drivers", null, function (ok, data) {
        if (!ok) {
            message.textContent = data.error;
            return;
        }
        drivers = data;

        callServer("GET", "/expenses", null, function (ok, data) {
            if (!ok) {
                message.textContent = data.error;
                return;
            }
            expenses = data;
            onLoaded();
        });
    });
}

// שם הנהג לפי המזהה, או טקסט ריק אם אין נהג כזה
function getDriverName(driverId) {
    for (const driver of drivers) {
        if (driver.id == driverId) {
            return driver.name;
        }
    }
    return "";
}

// הופכת סכום שהוקלד לאגורות, כדי לא לעבוד עם שברים
function readCents(text) {
    if (text.trim() == "") {
        return null;
    }

    const number = Number(text);
    if (isNaN(number) || number < 0 || number > 1000000) {
        return null;
    }

    const cents = Math.round(number * 100);
    if (Math.abs(number * 100 - cents) > 0.000001) {
        return null;
    }
    return cents;
}

function addText(parent, tag, value) {
    const element = document.createElement(tag);
    element.textContent = value;
    parent.appendChild(element);
    return element;
}

// חלוקת ההוצאה בין המשתתפים
function updateSplitTotal() {
    let total = 0;
    for (const input of shares.querySelectorAll("input")) {
        total += readCents(input.value) || 0;
    }

    const cents = readCents(amount.value) || 0;
    let text = 'סה"כ חלוקה: ' + myCarData.formatMoney(total);

    if (cents > 0 && total < cents) {
        text += " | נותר לחלק: " + myCarData.formatMoney(cents - total);
    } else if (cents > 0 && total > cents) {
        text += " | חריגה של: " + myCarData.formatMoney(total - cents);
    }
    splitTotal.textContent = text;
}

// מחשבת מחדש את החלקים של המשתתפים לפי הסכום, בחלוקה שווה או אישית
function refreshShares(expense) {
    const previous = {};
    for (const input of shares.querySelectorAll("input")) {
        previous[input.getAttribute("data-driver")] = input.value;
    }

    const selected = participants.querySelectorAll("input:checked");
    const cents = readCents(amount.value) || 0;
    shares.textContent = "";

    for (let index = 0; index < selected.length; index++) {
        const driverId = selected[index].value;

        const field = document.createElement("div");
        field.className = "form-field";

        const label = addText(field, "label", getDriverName(driverId));
        const input = document.createElement("input");
        input.id = "expense-share-" + index;
        label.htmlFor = input.id;
        input.type = "number";
        input.min = "0";
        input.step = "0.01";
        input.setAttribute("data-driver", driverId);

        const equal = Math.floor(cents / selected.length) + (index < cents % selected.length ? 1 : 0);

        if (expense) {
            input.value = (expense.shares[driverId] / 100).toFixed(2);
        } else if (manualSplit && previous[driverId] != undefined) {
            input.value = previous[driverId];
        } else {
            input.value = ((manualSplit ? 0 : equal) / 100).toFixed(2);
        }

        input.addEventListener("input", function () {
            manualSplit = true;
            error.textContent = "";
            updateSplitTotal();
        });

        field.appendChild(input);
        shares.appendChild(field);
    }

    updateSplitTotal();
}

function updateDescriptionButton() {
    if (isShown(descriptionContainer)) {
        descriptionButton.textContent = "הסתרת שדה התיאור";
        descriptionButton.setAttribute("aria-expanded", "true");
    } else {
        descriptionButton.textContent = "+ הוספת תיאור נוסף";
        descriptionButton.setAttribute("aria-expanded", "false");
    }
}

// פתיחה וסגירה של טופס ההוצאה
function openForm(expense) {
    if (expense) {
        editingId = expense.id;
    } else {
        editingId = null;
    }
    manualSplit = Boolean(expense);

    form.reset();
    participants.textContent = "";
    shares.textContent = "";
    error.textContent = "";
    amountError.textContent = "";
    message.textContent = "";
    payer.options.length = 1;
    date.value = myCarData.getTodayText();

    for (const driver of drivers) {
        const option = addText(payer, "option", driver.name);
        option.value = driver.id;

        const label = document.createElement("label");
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.value = driver.id;
        checkbox.checked = !expense || expense.shares[driver.id] != undefined;
        checkbox.addEventListener("change", function () {
            error.textContent = "";
            refreshShares();
        });
        label.appendChild(checkbox);
        label.appendChild(document.createTextNode(" " + driver.name));
        participants.appendChild(label);
    }

    if (expense) {
        expenseName.value = expense.name;
        amount.value = (expense.cents / 100).toFixed(2);
        category.value = expense.category;
        date.value = expense.date;
        description.value = expense.description;
        payer.value = expense.payer;
    } else {
        payer.value = currentDriverId;
    }
    if (payer.selectedIndex == -1) {
        payer.selectedIndex = 0;
    }

    if (description.value != "") {
        showElement(descriptionContainer);
    } else {
        hideElement(descriptionContainer);
    }
    updateDescriptionButton();

    if (expense) {
        submitButton.textContent = "שמירת שינויים";
    } else {
        submitButton.textContent = "חשב ושמור";
    }

    if (drivers.length == 0) {
        error.textContent = "רשימת הנהגים ריקה. יש להוסיף נהגים בדף הבית.";
    } else if (getDriverName(currentDriverId) == "") {
        error.textContent = "יש להגדיר משתמש נוכחי מתוך רשימת הנהגים לפני שמירת הוצאה.";
    }

    refreshShares(expense);
    showElement(panel);
    document.body.classList.add("expense-modal-open");
    openButton.setAttribute("aria-expanded", "true");
    expenseName.focus();
}

// סגירת הטופס
function closeForm() {
    hideElement(panel);
    document.body.classList.remove("expense-modal-open");
    openButton.setAttribute("aria-expanded", "false");
    openButton.focus();
}

// שמירת ההוצאה אחרי בדיקות
function saveExpense(event) {
    event.preventDefault();
    error.textContent = "";
    amountError.textContent = "";

    const cents = readCents(amount.value);
    const name = expenseName.value.trim();

    if (drivers.length == 0) {
        error.textContent = "יש להוסיף נהגים לפני שמירת הוצאה.";
        return;
    }
    if (getDriverName(currentDriverId) == "") {
        error.textContent = "יש להגדיר משתמש נוכחי מתוך רשימת הנהגים לפני שמירת הוצאה.";
        return;
    }
    if (name == "" || category.value == "" || date.value == "") {
        error.textContent = "יש למלא שם הוצאה, קטגוריה ותאריך.";
        return;
    }
    // הוצאה כבר שולמה, ולכן התאריך לא יכול להיות בעתיד (אותה בדיקה יש גם בשרת)
    if (date.value > myCarData.getTodayText()) {
        error.textContent = "תאריך ההוצאה לא יכול להיות בעתיד.";
        return;
    }
    if (cents == null || cents == 0) {
        amountError.textContent = "יש להזין סכום חיובי (עד מיליון) עם עד שתי ספרות אחרי הנקודה.";
        amount.focus();
        return;
    }
    if (getDriverName(payer.value) == "") {
        error.textContent = "יש לבחור נהג ששילם.";
        payer.focus();
        return;
    }

    const inputs = shares.querySelectorAll("input");
    if (inputs.length == 0) {
        error.textContent = "יש לבחור לפחות משתתף אחד.";
        return;
    }

    const amounts = {};
    let total = 0;
    for (const input of inputs) {
        const share = readCents(input.value);
        if (share == null) {
            error.textContent = "יש להזין לכל משתתף סכום תקין שאינו שלילי.";
            input.focus();
            return;
        }
        if (share == 0) {
            // משתתף בלי חלק בהוצאה לא צריך להופיע בה - מסירים אותו מהרשימה
            error.textContent = "יש להסיר מהמשתתפים נהג שחלקו 0 ₪ (בטלו את הסימון שלו ברשימת המשתתפים).";
            input.focus();
            return;
        }
        amounts[input.getAttribute("data-driver")] = share;
        total += share;
    }

    if (total != cents) {
        error.textContent = "סכום החלוקה צריך להיות " + myCarData.formatMoney(cents) +
            ". הפרש: " + myCarData.formatMoney(Math.abs(cents - total)) + ".";
        return;
    }

    if (inputs.length == 1 && inputs[0].getAttribute("data-driver") != payer.value) {
        error.textContent = "בהוצאה אישית (משתתף אחד) המשתתף הוא גם המשלם.";
        return;
    }

    const expense = {
        name: name,
        cents: cents,
        category: category.value,
        date: date.value,
        description: description.value.trim(),
        payer: payer.value,
        shares: amounts
    };

    // הוצאה חדשה או עריכה של הוצאה קיימת
    let method = "POST";
    let url = "/expenses";
    if (editingId != null) {
        method = "PUT";
        url = "/expenses/" + editingId;
    }

    // מונעים שליחה כפולה עד שהשרת עונה
    submitButton.disabled = true;
    callServer(method, url, expense, function (ok, data) {
        submitButton.disabled = false;
        if (!ok) {
            error.textContent = data.error;
            return;
        }

        if (editingId == null) {
            message.textContent = "ההוצאה נשמרה.";
            playCashSound();
        } else {
            message.textContent = "השינויים נשמרו.";
        }
        closeForm();
        loadPageData(renderExpenses);
    });
}

function addCell(row, label, value) {
    const cell = document.createElement("td");
    addText(cell, "span", label).className = "expense-cell-label";
    if (value != undefined) {
        addText(cell, "span", value);
    }
    row.appendChild(cell);
    return cell;
}

// צליל בעת שמירה
function playCashSound() {
    const sound = new Audio("sounds/cha-ching.wav");
    sound.volume = 0.6;
    sound.play().catch(function () {});
}

// טבלת ההיסטוריה ומחיקה
function addDeleteButton(parent, expense) {
    const remove = addText(parent, "button", "מחיקה");
    remove.type = "button";

    // מחיקה רק אחרי אישור
    remove.addEventListener("click", function () {
        askToDelete("ההוצאה", expense.name, function () {
            callServer("DELETE", "/expenses/" + expense.id, null, function (ok, data) {
                if (!ok) {
                    message.textContent = data.error;
                    return;
                }

                message.textContent = "ההוצאה נמחקה.";
                loadPageData(renderExpenses);
                filterSelect.focus();
            });
        });
    });
}

// היסטוריית ההוצאות, החדשה ביותר למעלה
function renderHistory() {
    historyBody.textContent = "";
    let total = 0;

    // ההוצאות נשמרות לפי סדר ההוספה, ולכן עוברים עליהן מהסוף להתחלה: החדשה ביותר למעלה
    for (let index = expenses.length - 1; index >= 0; index--) {
        const expense = expenses[index];
        if (filterSelect.value != "all" && expense.category != filterSelect.value) {
            continue;
        }

        const row = document.createElement("tr");
        const nameCell = addCell(row, "שם ההוצאה", expense.name);

        const details = document.createElement("details");
        addText(details, "summary", "פרטי חלוקה");
        addText(details, "p", "שילם/ה: " + getDriverName(expense.payer));
        if (expense.description != "") {
            addText(details, "p", expense.description);
        }
        for (const id in expense.shares) {
            addText(details, "p", getDriverName(id) + ": " + myCarData.formatMoney(expense.shares[id]));
        }
        nameCell.appendChild(details);

        addCell(row, "קטגוריה", myCarData.getCategoryName(expense.category));
        addCell(row, "סכום", myCarData.formatMoney(expense.cents));
        addCell(row, "תאריך", myCarData.formatDate(expense.date));

        const actions = addCell(row, "פעולות");
        if (expense.createdBy == currentDriverId) {
            const edit = addText(actions, "button", "עריכה");
            edit.type = "button";
            // פתיחת הטופס לעריכה
            edit.addEventListener("click", function () {
                openForm(expense);
            });
            addDeleteButton(actions, expense);
        }

        historyBody.appendChild(row);
        total += expense.cents;
    }

    if (expenses.length > 0) {
        filteredTotal.textContent = 'סה"כ בתצוגה: ' + myCarData.formatMoney(total);
    } else {
        filteredTotal.textContent = "";
    }
}

// סיכום חודשי ויתרות
function renderMonthlySummary() {
    const summary = myCarData.getMonthlySummary(expenses);
    document.getElementById("monthly-total").textContent = myCarData.formatMoney(summary.totalCents);

    const list = document.getElementById("category-summary");
    list.textContent = "";
    for (const item of summary.categories) {
        addText(list, "p", item.label + ": " + myCarData.formatMoney(item.cents));
    }
}

// יתרות מול שאר הנהגים (החישוב נעשה בשרת)
function renderBalances() {
    const list = document.getElementById("balances-list");
    const balance = document.getElementById("net-balance");
    list.textContent = "";
    balance.textContent = "";

    if (getDriverName(currentDriverId) == "" || expenses.length == 0) {
        return;
    }

    callServer("GET", "/balances", null, function (ok, balances) {
        if (!ok) {
            message.textContent = balances.error;
            return;
        }

        list.textContent = "";
        for (const row of balances.rows) {
            if (row.cents > 0) {
                const line = addText(list, "p", row.name + " חייב לי: " + myCarData.formatMoney(row.cents));
                line.className = "positive";
            } else if (row.cents < 0) {
                const line = addText(list, "p", "חייב ל-" + row.name + ": " + myCarData.formatMoney(-row.cents));
                line.className = "negative";
            }
        }

        balance.textContent = myCarData.formatBalance(balances.netCents);
        if (balances.netCents < 0) {
            balance.className = "negative";
        } else {
            balance.className = "positive";
        }
    });
}

// רענון כל הדף אחרי שינוי
function renderExpenses() {
    renderHistory();
    renderMonthlySummary();
    renderBalances();
}

// טופס ריק להוצאה חדשה
function openNewExpense() {
    loadPageData(function () {
        renderExpenses();
        openForm(null);
    });
}

// חיבור האירועים
openButton.addEventListener("click", openNewExpense);

closeButton.addEventListener("click", closeForm);

document.addEventListener("keydown", function (event) {
    if (event.key == "Escape" && isShown(panel)) {
        closeForm();
    }
});

descriptionButton.addEventListener("click", function () {
    if (isShown(descriptionContainer)) {
        hideElement(descriptionContainer);
    } else {
        showElement(descriptionContainer);
        description.focus();
    }
    updateDescriptionButton();
});

amount.addEventListener("input", function () {
    error.textContent = "";
    amountError.textContent = "";
    refreshShares();
});

// חלוקה שווה בין המשתתפים
equalSplitButton.addEventListener("click", function () {
    for (const checkbox of participants.querySelectorAll("input")) {
        checkbox.checked = true;
    }
    manualSplit = false;
    error.textContent = "";
    refreshShares();
});

form.addEventListener("submit", saveExpense);
filterSelect.addEventListener("change", renderHistory);

// טוענים נתונים רק אם יש משתמש מחובר (אחרת הדף כבר עובר לדף ההתחברות)
if (loggedInUser != null) {
    loadPageData(renderExpenses);
}

if (window.location.hash == "#new") {
    openNewExpense();
}
