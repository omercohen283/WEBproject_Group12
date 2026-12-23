
// הגנה על טקסט שהמשתמש מקליד לפני שמכניסים אותו ל-innerHTML
function escapeHtml(text) {
    const helper = document.createElement("div");
    helper.textContent = text;
    return helper.innerHTML;
}

function getMakeModel(vehicle) {
    return (vehicle.make + " " + vehicle.model).trim();
}

// הנהג שהתחבר. מי שלא התחבר מועבר לדף ההתחברות
const loggedInUser = requireLogin();

function showUserName() {
    if (loggedInUser != null) {
        document.getElementById("user-name").innerHTML = escapeHtml(loggedInUser.name);
    }
}

// הצגת הנתונים בכרטיסיות של דף הבית
function showCarDetails() {
    const vehicle = myCarData.getVehicle();

    document.getElementById("car-make-model").innerHTML = escapeHtml(getMakeModel(vehicle));
    document.getElementById("car-year").innerHTML = escapeHtml(vehicle.year);
    document.getElementById("car-color").innerHTML = escapeHtml(vehicle.color);

    const owner = myCarData.getOwner();
    if (owner != null) {
        document.getElementById("car-owner").innerHTML = escapeHtml(owner.name);
    }
    document.getElementById("car-number").innerHTML = escapeHtml(vehicle.licenseNumber);
    document.getElementById("car-kilometers").innerHTML = escapeHtml(vehicle.currentMileage) + " ק\"מ";
}

function showDrivers() {
    let listContent = "";

    const owner = myCarData.getOwner();

    for (let driver of myCarData.getDrivers()) {
        let ownerText = "";
        if (owner != null && driver.id == owner.id) {
            ownerText = " (בעלת הרכב)";
        }
        listContent += "<li><i data-lucide='user-round'></i>" + escapeHtml(driver.name) + ownerText + "</li>";
    }

    document.getElementById("drivers-list").innerHTML = listContent;
}

// סיכום ההוצאות של החודש, לפי ההוצאות שהגיעו מהשרת
function showExpenses() {
    callServer("GET", "/expenses?userId=" + loggedInUser.id, null, function (ok, expenses) {
        if (ok) {
            showMonthlySummary(myCarData.getMonthlySummary(expenses));
        }
    });
}

function showMonthlySummary(summary) {
    let listContent = "";

    for (let category of summary.categories) {
        let percent = 0;
        if (summary.totalCents > 0) {
            percent = category.cents / summary.totalCents * 100;
        }

        listContent += "<li class='expense-category'>" +
            "<div class='category-details'>" +
            "<span>" + category.label + "</span>" +
            "<span>" + myCarData.formatMoney(category.cents) + "</span>" +
            "</div>" +
            "<div class='category-bar'>" +
            "<div class='category-progress' style='width: " + percent + "%'></div>" +
            "</div>" +
            "</li>";
    }

    document.getElementById("expenses-month").innerHTML = summary.label;
    document.getElementById("monthly-expenses").innerHTML = myCarData.formatMoney(summary.totalCents);
    document.getElementById("expense-categories-list").innerHTML = listContent;
}

// יתרות מול כל נהג (החישוב נעשה בשרת)
function showBalances() {
    callServer("GET", "/balances?userId=" + loggedInUser.id, null, function (ok, balances) {
        if (ok) {
            showBalanceRows(balances);
        }
    });
}

function showBalanceRows(balances) {
    let owedToMe = 0;
    let iOwe = 0;
    let listContent = "";

    for (let row of balances.rows) {
        if (row.cents > 0) {
            owedToMe += row.cents;
            listContent += "<li><span>" + escapeHtml(row.name) + " חייב לי</span>" +
                "<span class='balance-amount positive'>" + myCarData.formatMoney(row.cents) + "</span></li>";
        } else if (row.cents < 0) {
            const debt = row.cents * -1;
            iOwe += debt;
            listContent += "<li><span>חייב ל-" + escapeHtml(row.name) + "</span>" +
                "<span class='balance-amount negative'>" + myCarData.formatMoney(debt) + "</span></li>";
        }
    }

    const netBalance = owedToMe - iOwe;
    const netElement = document.getElementById("net-balance");

    if (netBalance >= 0) {
        netElement.setAttribute("class", "positive");
    } else {
        netElement.setAttribute("class", "negative");
    }

    netElement.innerHTML = myCarData.formatBalance(netBalance);
    document.getElementById("owed-to-me").innerHTML = myCarData.formatMoney(owedToMe);
    document.getElementById("i-owe").innerHTML = myCarData.formatMoney(iOwe);
    document.getElementById("drivers-balances-list").innerHTML = listContent;
}

// תזכורות קרובות - חישוב כמה ימים נשארו
function calculateDaysLeft(dueDate) {
    const millisecondsInDay = 1000 * 60 * 60 * 24;
    const difference = new Date(dueDate) - new Date();

    if (difference <= -millisecondsInDay) {
        return -1;
    }

    let days = 0;
    while (days * millisecondsInDay < difference) {
        days++;
    }

    return days;
}

// כמה זמן נשאר לתזכורת, לפי תאריך או קילומטרים
function getTimeLeftText(item) {
    if (item.date == "") {
        if (item.kilometer == "") {
            return "";
        }

        const kilometersLeft = Number(item.kilometer) - Number(myCarData.getVehicle().currentMileage);

        if (kilometersLeft > 0) {
            return "עוד " + kilometersLeft + " ק\"מ";
        }
        return "הגיע מועד הטיפול";
    }

    const daysLeft = calculateDaysLeft(item.date + "T00:00:00");

    if (daysLeft < 0) {
        return "המועד עבר";
    } else if (daysLeft == 0) {
        return "היום";
    } else if (daysLeft == 1) {
        return "מחר";
    }
    return "עוד " + daysLeft + " ימים";
}

// אוספת תזכורות וטיפולים מתוכננים לרשימה אחת
function getUpcomingItems() {
    const items = [];

    for (let reminder of myCarData.getReminders()) {
        items.push({ title: reminder.type, date: reminder.date, kilometer: reminder.kilometer });
    }

    for (let treatment of myCarData.getPlannedTreatments()) {
        items.push({ title: treatment.name, date: treatment.plannedDate, kilometer: treatment.plannedKilometer });
    }

    items.sort(function (first, second) {
        if (first.date == "" && second.date == "") {
            return 0;
        } else if (first.date == "") {
            return 1;
        } else if (second.date == "") {
            return -1;
        }
        return first.date < second.date ? -1 : 1;
    });

    return items;
}

function showReminders() {
    let listContent = "";

    for (let item of getUpcomingItems()) {
        let details = "ללא תאריך";
        if (item.date != "") {
            details = myCarData.formatLongDate(item.date);
        }
        if (item.kilometer != "") {
            details += " · " + item.kilometer + " ק\"מ";
        }

        listContent += "<li>" +
            "<div class='reminder-details'>" +
            "<strong>" + escapeHtml(item.title) + "</strong>" +
            "<span>" + details + "</span>" +
            "</div>" +
            "<span class='reminder-date'>" + getTimeLeftText(item) + "</span>" +
            "</li>";
    }

    if (listContent == "") {
        listContent = "<li>אין כרגע תזכורות להצגה.</li>";
    }

    document.getElementById("upcoming-reminders-list").innerHTML = listContent;
}

// הצגה והסתרה של טפסים עם display
function toggleElement(elementId) {
    const element = document.getElementById(elementId);

    if (element.style.display == "block") {
        element.style.display = "none";
    } else {
        element.style.display = "block";
    }
}

// עריכת פרטי הרכב
function openVehicleForm() {
    const vehicle = myCarData.getVehicle();

    document.getElementById("make-model-input").value = getMakeModel(vehicle);
    document.getElementById("year-input").value = vehicle.year;
    document.getElementById("number-input").value = vehicle.licenseNumber;
    document.getElementById("kilometers-input").value = vehicle.currentMileage;
    document.getElementById("vehicle-message").innerHTML = "";

    toggleElement("vehicle-form");
}

// שמירת פרטי הרכב מהטופס (רק בעל הרכב)
function saveVehicle() {
    const makeModel = document.getElementById("make-model-input").value;
    const year = document.getElementById("year-input").value;
    const number = document.getElementById("number-input").value;
    const kilometers = document.getElementById("kilometers-input").value;
    const message = document.getElementById("vehicle-message");

    if (makeModel == "" || year == "" || number == "" || kilometers == "") {
        message.setAttribute("class", "form-message negative");
        message.innerHTML = "יש למלא את כל השדות";
        return;
    }

    let make = makeModel;
    let model = "";
    const spaceIndex = makeModel.indexOf(" ");
    if (spaceIndex != -1) {
        make = makeModel.slice(0, spaceIndex);
        model = makeModel.slice(spaceIndex + 1).trim();
    }

    const result = myCarData.saveVehicle({
        make: make,
        model: model,
        year: year,
        licenseNumber: number,
        currentMileage: kilometers,
        color: myCarData.getVehicle().color
    });

    if (!result.ok) {
        message.setAttribute("class", "form-message negative");
        message.innerHTML = escapeHtml(result.error);
        return;
    }

    showCarDetails();
    showReminders();

    message.setAttribute("class", "form-message positive");
    message.innerHTML = "פרטי הרכב עודכנו בהצלחה";
}

// ניהול נהגים
function openDriverForm() {
    document.getElementById("driver-message").innerHTML = "";
    toggleElement("driver-form");
}

// הוספת נהג חדש לרכב (רק בעל הרכב)
function addDriver() {
    const input = document.getElementById("driver-name-input");
    const message = document.getElementById("driver-message");

    const result = myCarData.addDriver(input.value);

    if (!result.ok) {
        message.setAttribute("class", "form-message negative");
        message.innerHTML = escapeHtml(result.error);
        return;
    }

    showDrivers();
    showBalances();
    lucide.createIcons();

    input.value = "";
    message.setAttribute("class", "form-message positive");
    message.innerHTML = "הנהג נוסף בהצלחה";
}

// רק בעל הרכב רואה את כפתורי העריכה והניהול
function applyOwnerRules() {
    let display = "none";
    if (myCarData.isCurrentDriverOwner()) {
        display = "inline-block";
    }
    document.getElementById("edit-vehicle-button").style.display = display;
    document.getElementById("manage-drivers-button").style.display = display;
}

document.getElementById("edit-vehicle-button").addEventListener("click", openVehicleForm);
document.getElementById("save-vehicle-button").addEventListener("click", saveVehicle);
document.getElementById("manage-drivers-button").addEventListener("click", openDriverForm);
document.getElementById("add-driver-button").addEventListener("click", addDriver);

showUserName();
applyOwnerRules();
showCarDetails();
showDrivers();
showExpenses();
showBalances();
showReminders();
lucide.createIcons();
