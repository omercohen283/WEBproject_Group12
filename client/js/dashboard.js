
// הגנה על טקסט שהמשתמש מקליד לפני שמכניסים אותו ל-innerHTML
function escapeHtml(text) {
    const helper = document.createElement("div");
    helper.textContent = text;
    return helper.innerHTML;
}

// פרטי הרכב והנהגים, כפי שהגיעו מהשרת
let car = null;
let drivers = [];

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

// טעינת פרטי הרכב והנהגים מהשרת, ואז הצגתם
function loadCarAndDrivers() {
    callServer("GET", "/car?userId=" + loggedInUser.id, null, function (ok, data) {
        if (!ok) {
            return;
        }
        car = data;

        callServer("GET", "/drivers?userId=" + loggedInUser.id, null, function (ok, data) {
            if (!ok) {
                return;
            }
            drivers = data;

            showCarDetails();
            showDrivers();
            applyOwnerRules();
            showReminders();
            lucide.createIcons();
        });
    });
}

// הצגת הנתונים בכרטיסיות של דף הבית
function showCarDetails() {
    document.getElementById("car-make-model").innerHTML = escapeHtml(getMakeModel(car));
    document.getElementById("car-year").innerHTML = escapeHtml(car.year);
    document.getElementById("car-color").innerHTML = escapeHtml(car.color);
    document.getElementById("car-owner").innerHTML = escapeHtml(car.ownerName || "");
    document.getElementById("car-number").innerHTML = escapeHtml(car.licenseNumber);
    document.getElementById("car-kilometers").innerHTML = escapeHtml(String(car.currentMileage)) + " ק\"מ";
}

function showDrivers() {
    let listContent = "";

    for (let driver of drivers) {
        let ownerText = "";
        if (driver.isOwner == 1) {
            ownerText = " (בעל הרכב)";
        }
        listContent += "<li><i data-lucide='user-round'></i>" + escapeHtml(driver.name) + ownerText + "</li>";
    }

    document.getElementById("drivers-list").innerHTML = listContent;
}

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

        const kilometersLeft = Number(item.kilometer) - Number(car.currentMileage);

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
function getUpcomingItems(reminders, plannedTreatments) {
    const allItems = [];
    const items = [];

    for (let reminder of reminders) {
        allItems.push({ title: reminder.type, date: reminder.date, kilometer: reminder.kilometer });
    }

    for (let treatment of plannedTreatments) {
        allItems.push({ title: treatment.name, date: treatment.plannedDate, kilometer: treatment.plannedKilometer });
    }

    // פריטים שהמועד שלהם עבר לא מוצגים בדף הבית
    for (let item of allItems) {
        if (item.date == "" || calculateDaysLeft(item.date + "T00:00:00") >= 0) {
            items.push(item);
        }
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

// תזכורות וטיפולים מתוכננים מהשרת
function showReminders() {
    callServer("GET", "/reminders?userId=" + loggedInUser.id, null, function (ok, reminders) {
        if (!ok) {
            return;
        }

        callServer("GET", "/treatments?userId=" + loggedInUser.id, null, function (ok, treatments) {
            if (ok) {
                showUpcomingItems(getUpcomingItems(reminders, treatments.planned));
            }
        });
    });
}

function showUpcomingItems(items) {
    let listContent = "";

    for (let item of items) {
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
    document.getElementById("make-input").value = car.make;
    document.getElementById("model-input").value = car.model;
    document.getElementById("year-input").value = car.year;
    document.getElementById("number-input").value = car.licenseNumber;
    document.getElementById("kilometers-input").value = car.currentMileage;
    document.getElementById("vehicle-message").innerHTML = "";

    toggleElement("vehicle-form");
}

// שליחת פרטי הרכב לשרת (השרת בודק שהמשתמש הוא בעל הרכב ושהפרטים תקינים)
function saveVehicle() {
    // יצרן ודגם בשדות נפרדים, כמו בתיק הרכב (כדי ש-"Land Rover" לא ייחתך באמצע)
    const make = document.getElementById("make-input").value.trim();
    const model = document.getElementById("model-input").value.trim();
    const year = document.getElementById("year-input").value;
    const number = document.getElementById("number-input").value;
    const kilometers = document.getElementById("kilometers-input").value;
    const message = document.getElementById("vehicle-message");

    if (make == "" || year == "" || number == "" || kilometers == "") {
        message.setAttribute("class", "form-message negative");
        message.innerHTML = "יש למלא את כל השדות";
        return;
    }

    const body = {
        userId: loggedInUser.id,
        make: make,
        model: model,
        year: year,
        color: car.color,
        licenseNumber: number,
        currentMileage: kilometers
    };

    callServer("PUT", "/car", body, function (ok, data) {
        if (!ok) {
            message.setAttribute("class", "form-message negative");
            message.innerHTML = escapeHtml(data.error);
            return;
        }

        message.setAttribute("class", "form-message positive");
        message.innerHTML = "פרטי הרכב עודכנו בהצלחה";
        loadCarAndDrivers();
    });
}

// רק בעל הרכב רואה את כפתור העריכה ואת קוד הרכב (שבעזרתו נהגים חדשים מצטרפים)
function applyOwnerRules() {
    let display = "none";
    if (car.ownerId == loggedInUser.id) {
        display = "inline-block";
        document.getElementById("car-code").innerHTML = escapeHtml(car.code);
    }
    document.getElementById("edit-vehicle-button").style.display = display;
    document.getElementById("car-code-line").style.display = display;
}

document.getElementById("edit-vehicle-button").addEventListener("click", openVehicleForm);
document.getElementById("save-vehicle-button").addEventListener("click", saveVehicle);

// טוענים נתונים רק אם יש משתמש מחובר (אחרת הדף כבר עובר לדף ההתחברות)
if (loggedInUser != null) {
    showUserName();
    loadCarAndDrivers();
    showExpenses();
    showBalances();
}
lucide.createIcons();
