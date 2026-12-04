let drivers = [];
let currentDriverId = "";
let expenses = [];
let editingExpense = null;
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
const category = document.getElementById("category");
const date = document.getElementById("expense-date");
const payer = document.getElementById("payer");
const participants = document.getElementById("participants-list");
const shares = document.getElementById("split-amounts");
const splitTotal = document.getElementById("split-total");
const error = document.getElementById("split-error");
const message = document.getElementById("form-message");
const submitButton = document.getElementById("expense-submit-button");
const filter = document.getElementById("filter-category");
const history = document.getElementById("expenses-body");
const filteredTotal = document.getElementById("filtered-total");

function loadPageData() {
    try {
        const data = myCarData.read();
        drivers = data.drivers;
        currentDriverId = data.currentDriverId;
        expenses = data.expenses;
        return true;
    } catch (storageError) {
        message.textContent = "לא ניתן לקרוא את נתוני MyCar מהדפדפן.";
        return false;
    }
}

function money(cents) {
    return "₪" + (cents / 100).toFixed(2);
}

function readCents(value) {
    if (value.trim() === "") {
        return null;
    }
    const number = Number(value);
    const cents = Math.round(number * 100);
    if (!Number.isSafeInteger(cents) || cents < 0 || Math.abs(number * 100 - cents) > 0.000001) {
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

function driverName(id) {
    for (const driver of drivers) {
        if (driver.id === id) {
            return driver.name;
        }
    }
    return "";
}

function categoryName(value) {
    for (const option of category.options) {
        if (option.value === value) {
            return option.textContent;
        }
    }
    return "";
}

function updateSplitTotal() {
    let total = 0;
    for (const input of shares.querySelectorAll("input")) {
        total += readCents(input.value) || 0;
    }
    splitTotal.textContent = 'סה"כ חלוקה: ' + money(total);
}

function refreshShares(expense) {
    const previous = {};
    for (const input of shares.querySelectorAll("input")) {
        previous[input.dataset.driver] = input.value;
    }
    const selected = participants.querySelectorAll("input:checked");
    const cents = readCents(amount.value) || 0;
    shares.textContent = "";
    for (let index = 0; index < selected.length; index++) {
        const driverId = selected[index].value;
        const field = document.createElement("div");
        field.className = "form-field";
        const label = addText(field, "label", driverName(driverId));
        const input = document.createElement("input");
        input.id = "expense-share-" + index;
        label.htmlFor = input.id;
        input.type = "number";
        input.min = "0";
        input.step = "0.01";
        input.dataset.driver = driverId;
        const equal = Math.floor(cents / selected.length) + (index < cents % selected.length ? 1 : 0);
        if (expense) {
            input.value = (expense.shares[driverId] / 100).toFixed(2);
        } else if (manualSplit && previous[driverId] !== undefined) {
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

function openForm(expense) {
    editingExpense = expense;
    manualSplit = Boolean(expense);
    form.reset();
    participants.textContent = "";
    shares.textContent = "";
    error.textContent = "";
    message.textContent = "";
    payer.options.length = 1;

    for (const driver of drivers) {
        const option = addText(payer, "option", driver.name);
        option.value = driver.id;
        const label = document.createElement("label");
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.value = driver.id;
        checkbox.checked = !expense || expense.shares[driver.id] !== undefined;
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
    }
    payer.value = expense ? expense.payer : currentDriverId;
    if (payer.selectedIndex === -1) {
        payer.selectedIndex = 0;
    }
    descriptionContainer.hidden = !description.value;
    descriptionButton.textContent = descriptionContainer.hidden ? "+ הוספת תיאור נוסף" : "הסתרת שדה התיאור";
    descriptionButton.setAttribute("aria-expanded", String(!descriptionContainer.hidden));
    submitButton.textContent = expense ? "שמירת שינויים" : "חשב ושמור";
    if (drivers.length === 0) {
        error.textContent = "רשימת הנהגים עדיין ריקה. אפשר לשמור הוצאה לאחר הגדרת נהגים ומשתמשת נוכחית.";
    } else if (!driverName(currentDriverId)) {
        error.textContent = "יש להגדיר משתמשת נוכחית מתוך רשימת הנהגים לפני שמירת הוצאה.";
    }
    refreshShares(expense);
    panel.hidden = false;
    document.body.classList.add("expense-modal-open");
    openButton.setAttribute("aria-expanded", "true");
    expenseName.focus();
}

function closeForm() {
    panel.hidden = true;
    document.body.classList.remove("expense-modal-open");
    openButton.setAttribute("aria-expanded", "false");
    openButton.focus();
}

function saveExpense(event) {
    event.preventDefault();
    const cents = readCents(amount.value);
    const name = expenseName.value.trim();

    if (!drivers.length) {
        error.textContent = "יש להוסיף נהגים לפני שמירת הוצאה.";
        return;
    }
    if (!driverName(currentDriverId)) {
        error.textContent = "יש להגדיר משתמשת נוכחית מתוך רשימת הנהגים לפני שמירת הוצאה.";
        return;
    }
    if (!name || !category.value || !date.value) {
        error.textContent = "יש למלא שם הוצאה, קטגוריה ותאריך.";
        return;
    }
    if (cents === null || cents === 0) {
        error.textContent = "יש להזין סכום חיובי עם עד שתי ספרות אחרי הנקודה.";
        amount.focus();
        return;
    }
    if (!driverName(payer.value)) {
        error.textContent = "יש לבחור נהג ששילם.";
        payer.focus();
        return;
    }
    const inputs = shares.querySelectorAll("input");
    if (!inputs.length) {
        error.textContent = "יש לבחור לפחות משתתף אחד.";
        return;
    }
    const amounts = {};
    let total = 0;
    for (const input of inputs) {
        const share = readCents(input.value);
        if (share === null) {
            error.textContent = "יש להזין לכל משתתף סכום תקין שאינו שלילי.";
            input.focus();
            return;
        }
        amounts[input.dataset.driver] = share;
        total += share;
    }
    if (total !== cents) {
        error.textContent = "סכום החלוקה צריך להיות " + money(cents) + ". הפרש: " + money(Math.abs(cents - total)) + ".";
        return;
    }
    const expense = {
        name: name, cents: cents, category: category.value, date: date.value,
        description: description.value.trim(), payer: payer.value, shares: amounts,
        createdBy: currentDriverId
    };
    try {
        expenses = myCarData.saveExpense(expense, editingExpense ? editingExpense.id : null);
    } catch (storageError) {
        error.textContent = "לא ניתן לשמור את ההוצאה. בדקי שהאחסון בדפדפן זמין ונסי שוב.";
        return;
    }
    message.textContent = editingExpense ? "השינויים נשמרו." : "ההוצאה נשמרה.";
    closeForm();
    renderExpenses();
}

function addCell(row, label, value) {
    const cell = document.createElement("td");
    addText(cell, "span", label).className = "expense-cell-label";
    if (value !== undefined) {
        addText(cell, "span", value);
    }
    row.appendChild(cell);
    return cell;
}

function renderHistory() {
    history.textContent = "";
    let total = 0;
    for (const expense of expenses) {
        if (filter.value !== "all" && expense.category !== filter.value) {
            continue;
        }
        const row = document.createElement("tr");
        const nameCell = addCell(row, "שם ההוצאה", expense.name);
        const details = document.createElement("details");
        addText(details, "summary", "פרטי חלוקה");
        addText(details, "p", "שילם/ה: " + driverName(expense.payer));
        if (expense.description) {
            addText(details, "p", expense.description);
        }
        for (const id in expense.shares) {
            addText(details, "p", driverName(id) + ": " + money(expense.shares[id]));
        }
        nameCell.appendChild(details);
        addCell(row, "קטגוריה", categoryName(expense.category));
        addCell(row, "סכום", money(expense.cents));
        addCell(row, "תאריך", expense.date.split("-").reverse().join("/"));
        const actions = addCell(row, "פעולות");
        if (expense.createdBy === currentDriverId) {
            const edit = addText(actions, "button", "עריכה");
            edit.type = "button";
            edit.addEventListener("click", function () {
                openForm(expense);
            });
            const remove = addText(actions, "button", "מחיקה");
            remove.type = "button";
            remove.addEventListener("click", function () {
                if (window.confirm("למחוק את ההוצאה?")) {
                    try {
                        expenses = myCarData.deleteExpense(expense.id);
                    } catch (storageError) {
                        message.textContent = "לא ניתן למחוק את ההוצאה כרגע.";
                        return;
                    }
                    if (editingExpense === expense && !panel.hidden) {
                        closeForm();
                    }
                    renderExpenses();
                    message.textContent = "ההוצאה נמחקה.";
                    filter.focus();
                }
            });
        }
        history.appendChild(row);
        total += expense.cents;
    }
    filteredTotal.textContent = expenses.length ? 'סה"כ בתצוגה: ' + money(total) : "";
}

function renderMonthlySummary() {
    const now = new Date();
    const month = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0");
    const totalsByCategory = {};
    let total = 0;
    for (const expense of expenses) {
        if (expense.date.slice(0, 7) === month) {
            total += expense.cents;
            totalsByCategory[expense.category] = (totalsByCategory[expense.category] || 0) + expense.cents;
        }
    }
    document.getElementById("monthly-total").textContent = total ? money(total) : "";
    const summary = document.getElementById("category-summary");
    summary.textContent = "";
    for (const key in totalsByCategory) {
        addText(summary, "p", categoryName(key) + ": " + money(totalsByCategory[key]));
    }
}

function renderBalances() {
    const list = document.getElementById("balances-list");
    const balance = document.getElementById("net-balance");
    list.textContent = "";
    balance.textContent = "";
    if (!driverName(currentDriverId) || !expenses.length) {
        return;
    }
    let net = 0;
    for (const driver of drivers) {
        if (driver.id === currentDriverId) {
            continue;
        }
        let total = 0;
        for (const expense of expenses) {
            if (expense.payer === currentDriverId) {
                total += expense.shares[driver.id] || 0;
            }
            if (expense.payer === driver.id) {
                total -= expense.shares[currentDriverId] || 0;
            }
        }
        net += total;
        const text = total > 0 ? "מגיע לי " : total < 0 ? "עליי לשלם " : "";
        addText(list, "p", driver.name + ": " + text + money(Math.abs(total)));
    }
    balance.textContent = net < 0 ? "−" + money(-net) : money(net);
}

function renderExpenses() {
    renderHistory();
    renderMonthlySummary();
    renderBalances();
}

openButton.addEventListener("click", function () {
    if (loadPageData()) {
        renderExpenses();
        openForm(null);
    }
});
closeButton.addEventListener("click", closeForm);
panel.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
        event.preventDefault();
        closeForm();
    }

    if (event.key === "Tab") {
        const controls = Array.from(panel.querySelectorAll("button, input, select, textarea"))
            .filter(function (control) {
                return !control.disabled && control.offsetParent !== null;
            });
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
        }
    }
});
descriptionButton.addEventListener("click", function () {
    descriptionContainer.hidden = !descriptionContainer.hidden;
    descriptionButton.textContent = descriptionContainer.hidden ? "+ הוספת תיאור נוסף" : "הסתרת שדה התיאור";
    descriptionButton.setAttribute("aria-expanded", String(!descriptionContainer.hidden));
    if (!descriptionContainer.hidden) {
        description.focus();
    }
});
amount.addEventListener("input", function () {
    error.textContent = "";
    refreshShares();
});
form.addEventListener("submit", saveExpense);
filter.addEventListener("change", renderHistory);
loadPageData();
renderExpenses();
