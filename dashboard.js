// ===== נתוני דמה (בחלק ג' הנתונים יגיעו מהשרת) =====

const currentUser = "מיקה כהן";

const car = {
    makeModel: "יונדאי איוניק 5",
    year: "2022",
    number: "123-45-678",
    kilometers: "96000"
};

const drivers = ["מיקה כהן", "נועם לוי", "דנה רוזן"];

const currentMonth = "דצמבר 2026";

// לכל הוצאה: מי שילם, ומה החלק של כל משתתף
const expenses = [
    {
        category: "טיפולים ותחזוקה",
        amount: 1150,
        payer: "מיקה כהן",
        shares: { "מיקה כהן": 750, "נועם לוי": 200, "דנה רוזן": 200 }
    },
    {
        category: "דלק",
        amount: 780,
        payer: "נועם לוי",
        shares: { "מיקה כהן": 260, "נועם לוי": 260, "דנה רוזן": 260 }
    },
    {
        category: "חניה",
        amount: 30,
        payer: "דנה רוזן",
        shares: { "מיקה כהן": 10, "נועם לוי": 10, "דנה רוזן": 10 }
    }
];

// לכל תזכורת יש תאריך יעד (dueDate) או יעד בקילומטרים (dueKilometers)
const reminders = [
    { title: "טסט שנתי", date: "15 בדצמבר 2026", dueDate: "2026-12-15T00:00:00" },
    { title: "חידוש ביטוח", date: "1 בינואר 2027", dueDate: "2027-01-01T00:00:00" },
    { title: "טיפול תקופתי", date: "ב-100,000 ק\"מ", dueKilometers: 100000 }
];


// ===== הצגת הנתונים בעמוד =====

function showUserName() {
    document.getElementById("user-name").innerHTML = currentUser;
}

function showCarDetails() {
    document.getElementById("car-make-model").innerHTML = car.makeModel;
    document.getElementById("car-year").innerHTML = car.year;
    document.getElementById("car-number").innerHTML = car.number;
    document.getElementById("car-kilometers").innerHTML = car.kilometers + " ק\"מ";
}

function showDrivers() {
    let listContent = "";

    for (let driver of drivers) {
        listContent += "<li><i data-lucide='user-round'></i>" + driver + "</li>";
    }

    document.getElementById("drivers-list").innerHTML = listContent;
}

function showExpenses() {
    let total = 0;
    const categoryTotals = {};

    // חישוב הסכום הכולל והסכום בכל קטגוריה
    for (let expense of expenses) {
        total += expense.amount;

        if (categoryTotals[expense.category] == undefined) {
            categoryTotals[expense.category] = 0;
        }
        categoryTotals[expense.category] += expense.amount;
    }

    let listContent = "";

    for (let category in categoryTotals) {
        const percent = categoryTotals[category] / total * 100;

        listContent += "<li class='expense-category'>" +
            "<div class='category-details'>" +
            "<span>" + category + "</span>" +
            "<span>" + categoryTotals[category] + " ₪</span>" +
            "</div>" +
            "<div class='category-bar'>" +
            "<div class='category-progress' style='width: " + percent + "%'></div>" +
            "</div>" +
            "</li>";
    }

    document.getElementById("expenses-month").innerHTML = currentMonth;
    document.getElementById("monthly-expenses").innerHTML = total + " ₪";
    document.getElementById("expense-categories-list").innerHTML = listContent;
}

// מחזירה אובייקט: לכל נהג אחר, מספר חיובי = חייב לי, מספר שלילי = אני חייבת לו
function calculateBalances() {
    const balances = {};

    for (let driver of drivers) {
        if (driver != currentUser) {
            balances[driver] = 0;
        }
    }

    for (let expense of expenses) {
        if (expense.payer == currentUser) {
            for (let participant in expense.shares) {
                if (participant != currentUser) {
                    balances[participant] += expense.shares[participant];
                }
            }
        } else {
            balances[expense.payer] -= expense.shares[currentUser];
        }
    }

    return balances;
}

function showBalances() {
    const balances = calculateBalances();
    let owedToMe = 0;
    let iOwe = 0;
    let listContent = "";

    for (let driver in balances) {
        if (balances[driver] > 0) {
            owedToMe += balances[driver];
            listContent += "<li><span>" + driver + " – חוב אליי</span>" +
                "<span class='balance-amount positive'>" + balances[driver] + " ₪</span></li>";
        } else if (balances[driver] < 0) {
            const debt = balances[driver] * -1;
            iOwe += debt;
            listContent += "<li><span>אני חייבת ל" + driver + "</span>" +
                "<span class='balance-amount negative'>" + debt + " ₪</span></li>";
        }
    }

    const netBalance = owedToMe - iOwe;
    const netElement = document.getElementById("net-balance");

    if (netBalance >= 0) {
        netElement.setAttribute("class", "positive");
    } else {
        netElement.setAttribute("class", "negative");
    }

    netElement.innerHTML = netBalance + " ₪";
    document.getElementById("owed-to-me").innerHTML = owedToMe + " ₪";
    document.getElementById("i-owe").innerHTML = iOwe + " ₪";
    document.getElementById("drivers-balances-list").innerHTML = listContent;
}

// מחזירה כמה ימים נשארו עד התאריך, או 1- אם התאריך כבר עבר
function calculateDaysLeft(dueDate) {
    const millisecondsInDay = 1000 * 60 * 60 * 24;
    const difference = new Date(dueDate) - new Date(); // ההפרש במילישניות

    if (difference <= -millisecondsInDay) {
        return -1;
    }

    // ספירת הימים, כולל יום שהתחיל חלקית
    let days = 0;
    while (days * millisecondsInDay < difference) {
        days++;
    }

    return days;
}

// מחזירה את הטקסט שמוצג ליד התזכורת
function getTimeLeftText(reminder) {
    if (reminder.dueKilometers != undefined) {
        const kilometersLeft = reminder.dueKilometers - car.kilometers;

        if (kilometersLeft > 0) {
            return "עוד " + kilometersLeft + " ק\"מ";
        }
        return "הגיע מועד הטיפול";
    }

    const daysLeft = calculateDaysLeft(reminder.dueDate);

    if (daysLeft < 0) {
        return "המועד עבר";
    } else if (daysLeft == 0) {
        return "היום";
    } else if (daysLeft == 1) {
        return "מחר";
    }
    return "עוד " + daysLeft + " ימים";
}

function showReminders() {
    let listContent = "";

    for (let reminder of reminders) {
        listContent += "<li>" +
            "<div class='reminder-details'>" +
            "<strong>" + reminder.title + "</strong>" +
            "<span>" + reminder.date + "</span>" +
            "</div>" +
            "<span class='reminder-date'>" + getTimeLeftText(reminder) + "</span>" +
            "</li>";
    }

    document.getElementById("upcoming-reminders-list").innerHTML = listContent;
}


// ===== אינטראקציה 1: עריכת פרטי הרכב =====

// פותחת את הטופס אם הוא סגור, וסוגרת אם הוא פתוח
function toggleElement(elementId) {
    const element = document.getElementById(elementId);

    if (element.style.display == "block") {
        element.style.display = "none";
    } else {
        element.style.display = "block";
    }
}

function openVehicleForm() {
    // מילוי השדות בפרטים הקיימים
    document.getElementById("make-model-input").value = car.makeModel;
    document.getElementById("year-input").value = car.year;
    document.getElementById("number-input").value = car.number;
    document.getElementById("kilometers-input").value = car.kilometers;
    document.getElementById("vehicle-message").innerHTML = "";

    toggleElement("vehicle-form");
}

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

    car.makeModel = makeModel;
    car.year = year;
    car.number = number;
    car.kilometers = kilometers;
    showCarDetails();
    showReminders(); // הקילומטרים שנשארו עד הטיפול תלויים בקילומטראז'

    message.setAttribute("class", "form-message positive");
    message.innerHTML = "פרטי הרכב עודכנו בהצלחה";
}


// ===== אינטראקציה 2: ניהול נהגים =====

function openDriverForm() {
    document.getElementById("driver-message").innerHTML = "";
    toggleElement("driver-form");
}

function addDriver() {
    const input = document.getElementById("driver-name-input");
    const message = document.getElementById("driver-message");
    const name = input.value;

    if (name == "") {
        message.setAttribute("class", "form-message negative");
        message.innerHTML = "יש להזין שם נהג";
        return;
    }

    if (drivers.includes(name)) {
        message.setAttribute("class", "form-message negative");
        message.innerHTML = "הנהג כבר קיים ברשימה";
        return;
    }

    drivers.push(name);
    showDrivers();
    lucide.createIcons(); // יצירת האייקונים ברשימה החדשה

    input.value = "";
    message.setAttribute("class", "form-message positive");
    message.innerHTML = "הנהג נוסף בהצלחה";
}


// ===== התנתקות =====

function logout() {
    alert("התנתקת מהמערכת");
}


// ===== חיבור האירועים לכפתורים =====

document.getElementById("edit-vehicle-button").addEventListener("click", openVehicleForm);
document.getElementById("save-vehicle-button").addEventListener("click", saveVehicle);
document.getElementById("manage-drivers-button").addEventListener("click", openDriverForm);
document.getElementById("add-driver-button").addEventListener("click", addDriver);
document.getElementById("logout-button").addEventListener("click", logout);


// ===== טעינת העמוד =====

showUserName();
showCarDetails();
showDrivers();
showExpenses();
showBalances();
showReminders();
lucide.createIcons();
