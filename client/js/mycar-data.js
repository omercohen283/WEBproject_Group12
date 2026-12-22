// mycar-data.js - השרת המדומה של האתר. כל הדפים קוראים ממנו וכותבים אליו

const myCarData = {
    storageKey: "mycar-data",
    version: 4,
    lastError: "",

    categories: {
        fuel: "דלק",
        insurance: "ביטוח",
        maintenance: "טיפול",
        repair: "תיקון",
        other: "אחר"
    },

    monthNames: ["ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני",
        "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר"],

    twoDigits: function (number) {
        if (number < 10) {
            return "0" + number;
        }
        return "" + number;
    },

    getTodayText: function () {
        const now = new Date();
        return now.getFullYear() + "-" + this.twoDigits(now.getMonth() + 1) + "-" + this.twoDigits(now.getDate());
    },

    getMonthKey: function (dateText) {
        if (dateText == undefined) {
            dateText = this.getTodayText();
        }
        return dateText.slice(0, 7);
    },

    getMonthLabel: function (monthKey) {
        const parts = monthKey.split("-");
        return this.monthNames[Number(parts[1]) - 1] + " " + parts[0];
    },

    formatDate: function (dateText) {
        return dateText.split("-").reverse().join("/");
    },

    formatLongDate: function (dateText) {
        const parts = dateText.split("-");
        return Number(parts[2]) + " ב" + this.monthNames[Number(parts[1]) - 1] + " " + parts[0];
    },

    formatMoney: function (cents) {
        return "₪" + (cents / 100).toFixed(2);
    },

    formatBalance: function (cents) {
        if (cents < 0) {
            return "\u2066₪–" + (-cents / 100).toFixed(2) + "\u2069";
        }
        return this.formatMoney(cents);
    },

    getCategoryName: function (categoryKey) {
        if (this.categories[categoryKey] == undefined) {
            return "";
        }
        return this.categories[categoryKey];
    },

    seedDate: function (day) {
        const today = new Date();
        if (day > today.getDate()) {
            day = today.getDate();
        }
        return today.getFullYear() + "-" + this.twoDigits(today.getMonth() + 1) + "-" + this.twoDigits(day);
    },

    // נתוני ההתחלה של האתר (נהגים, הוצאות, רכב, תזכורות, מסמכים)
    createSeed: function () {
        return {
            version: this.version,

            drivers: [
                { id: "driver-1", name: "עומר" },
                { id: "driver-2", name: "מיקה" },
                { id: "driver-3", name: "טליה" }
            ],
            nextDriverId: 4,
            currentDriverId: "driver-3",
            ownerDriverId: "driver-2",

            expenses: [
                {
                    id: 1,
                    name: "דלק",
                    cents: 30000,
                    category: "fuel",
                    date: this.seedDate(1),
                    description: "",
                    payer: "driver-3",
                    shares: { "driver-1": 10000, "driver-2": 10000, "driver-3": 10000 },
                    createdBy: "driver-3"
                },
                {
                    id: 2,
                    name: "תיקון מראה",
                    cents: 45000,
                    category: "repair",
                    date: this.seedDate(2),
                    description: "",
                    payer: "driver-2",
                    shares: { "driver-2": 45000 },
                    createdBy: "driver-2"
                },
                {
                    id: 3,
                    name: "ביטוח יומי",
                    cents: 25000,
                    category: "insurance",
                    date: this.seedDate(3),
                    description: "ביטוח לבן זוג יומי",
                    payer: "driver-3",
                    shares: { "driver-3": 25000 },
                    createdBy: "driver-3"
                },
                {
                    id: 4,
                    name: "טיפול תקופתי",
                    cents: 157000,
                    category: "maintenance",
                    date: this.seedDate(4),
                    description: "",
                    payer: "driver-2",
                    shares: { "driver-1": 52334, "driver-2": 52333, "driver-3": 52333 },
                    createdBy: "driver-2"
                },
                {
                    id: 5,
                    name: "שטיפת רכב",
                    cents: 8000,
                    category: "other",
                    date: this.seedDate(5),
                    description: "",
                    payer: "driver-1",
                    shares: { "driver-1": 4000, "driver-3": 4000 },
                    createdBy: "driver-1"
                }
            ],
            nextExpenseId: 6,

            vehicle: {
                make: "אאודי",
                model: "A1",
                year: "2016",
                color: "לבן",
                licenseNumber: "123-45-678",
                currentMileage: "98500"
            },

            reminders: [
                { id: "reminder-1", type: "טסט לרכב", date: "2026-02-09", kilometer: "105000" },
                { id: "reminder-2", type: "חידוש ביטוח", date: "2026-08-08", kilometer: "" },
                { id: "reminder-3", type: "חידוש רישיון פלסטיק - מיקה", date: "2026-12-25", kilometer: "" }
            ],

            plannedTreatments: [
                { id: "planned-1", name: "החלפת רפידות בלם", plannedDate: "2027-03-15", plannedKilometer: "110000" }
            ],
            completedTreatments: [
                {
                    id: "completed-1",
                    name: "טיפול תקופתי",
                    completionDate: this.seedDate(4),
                    completionKilometer: "98000",
                    cost: 1570
                },
                {
                    id: "completed-2",
                    name: "החלפת מצבר",
                    completionDate: "2026-05-12",
                    completionKilometer: "91500",
                    cost: 2500
                }
            ],

            notes: [
                {
                    id: "note-1",
                    content: "חידוש רישיון פלסטיק למיקה בתאריך 25.12.2026",
                    relatedItem: "רישיון נהיגה - מיקה",
                    date: this.seedDate(5)
                }
            ],

            documents: [
                {
                    id: "document-1", name: "insurance-2025-2026.png", type: "insurance",
                    date: "2025-08-08", note: "ביטוח רכב 2025-2026", isImage: true,
                    url: "images/documents/insurance-2025-2026.png"
                },
                {
                    id: "document-2", name: "test-2025.png", type: "test",
                    date: "2025-02-09", note: "אישור טסט שנתי 2025", isImage: true,
                    url: "images/documents/test-2025.png"
                },
                {
                    id: "document-3", name: "receipt-mirror-repair.png", type: "repair",
                    date: this.seedDate(2), note: "קבלה - תיקון מראה (₪450)", isImage: true,
                    url: "images/documents/receipt-mirror-repair.png"
                },
                {
                    id: "document-4", name: "receipt-fuel.png", type: "other",
                    date: this.seedDate(1), note: "קבלה - דלק (₪300)", isImage: true,
                    url: "images/documents/receipt-fuel.png"
                },
                {
                    id: "document-5", name: "receipt-service.png", type: "treatment",
                    date: this.seedDate(4), note: "קבלה - טיפול תקופתי (₪1570)", isImage: true,
                    url: "images/documents/receipt-service.png"
                },
                {
                    id: "document-6", name: "license-omer.png", type: "other",
                    date: "2019-03-14", note: "רישיון נהיגה - עומר", isImage: true,
                    url: "images/licenses/license-omer.png"
                },
                {
                    id: "document-7", name: "license-mika.png", type: "other",
                    date: "2020-12-25", note: "רישיון נהיגה - מיקה (תוקף עד 25.12.2026)", isImage: true,
                    url: "images/licenses/license-mika.png"
                },
                {
                    id: "document-8", name: "license-talia.png", type: "other",
                    date: "2021-06-02", note: "רישיון נהיגה - טליה", isImage: true,
                    url: "images/licenses/license-talia.png"
                }
            ]
        };
    },

    // בודק שהנתונים השמורים במבנה הנכון, אחרת מתחילים מנתוני ההתחלה
    isValidStore: function (data) {
        if (data == null || typeof data != "object" || data.version != this.version) {
            return false;
        }
        if (!Array.isArray(data.drivers) || !Array.isArray(data.expenses) ||
            !Array.isArray(data.reminders) || !Array.isArray(data.plannedTreatments) ||
            !Array.isArray(data.completedTreatments) || !Array.isArray(data.notes) ||
            !Array.isArray(data.documents)) {
            return false;
        }
        if (data.vehicle == null || typeof data.vehicle != "object") {
            return false;
        }
        return typeof data.currentDriverId == "string" &&
            typeof data.ownerDriverId == "string" &&
            typeof data.nextDriverId == "number" &&
            typeof data.nextExpenseId == "number";
    },

    // קריאה ושמירה של הנתונים ב-localStorage
    read: function () {
        let data = null;

        try {
            const saved = localStorage.getItem(this.storageKey);
            if (saved != null) {
                data = JSON.parse(saved);
            }
        } catch (error) {
            data = null;
        }

        if (this.isValidStore(data)) {
            return data;
        }

        const seed = this.createSeed();
        this.write(seed);
        return seed;
    },

    write: function (data) {
        this.lastError = "";

        try {
            localStorage.setItem(this.storageKey, JSON.stringify(data));
            return true;
        } catch (error) {
            if (error != null && error.name == "QuotaExceededError") {
                this.lastError = "quota";
            } else {
                this.lastError = "storage";
            }
            return false;
        }
    },

    getStorageErrorText: function () {
        if (this.lastError == "quota") {
            return "האחסון בדפדפן מלא.";
        }
        if (this.lastError == "owner") {
            return this.getOwnerOnlyError();
        }
        return "לא ניתן לשמור את הנתונים. בדקו שהאחסון בדפדפן זמין ונסו שוב.";
    },

    resetData: function () {
        return this.write(this.createSeed());
    },

    getDrivers: function () {
        return this.read().drivers;
    },

    getDriverName: function (driverId) {
        for (const driver of this.read().drivers) {
            if (driver.id == driverId) {
                return driver.name;
            }
        }
        return "";
    },

    // המשתמש הנוכחי ובעל הרכב
    getCurrentDriver: function () {
        const data = this.read();
        for (const driver of data.drivers) {
            if (driver.id == data.currentDriverId) {
                return driver;
            }
        }
        return null;
    },

    getOwner: function () {
        const data = this.read();
        for (const driver of data.drivers) {
            if (driver.id == data.ownerDriverId) {
                return driver;
            }
        }
        return null;
    },

    isCurrentDriverOwner: function () {
        const data = this.read();
        return data.currentDriverId == data.ownerDriverId;
    },

    getOwnerOnlyError: function () {
        const owner = this.getOwner();
        let ownerName = "";
        if (owner != null) {
            ownerName = " (" + owner.name + ")";
        }
        return "רק בעל הרכב" + ownerName + " יכול לבצע פעולה זו.";
    },

    setCurrentDriver: function (driverId) {
        const data = this.read();
        for (const driver of data.drivers) {
            if (driver.id == driverId) {
                data.currentDriverId = driverId;
                return { ok: this.write(data), error: this.getStorageErrorText() };
            }
        }
        return { ok: false, error: "הנהג לא נמצא." };
    },

    // הוספת נהג חדש - רק בעל הרכב יכול
    addDriver: function (name) {
        const cleanName = name.trim();

        if (!this.isCurrentDriverOwner()) {
            return { ok: false, error: this.getOwnerOnlyError() };
        }
        if (cleanName == "") {
            return { ok: false, error: "יש להזין שם נהג" };
        }

        const data = this.read();
        for (const driver of data.drivers) {
            if (driver.name == cleanName) {
                return { ok: false, error: "הנהג כבר קיים ברשימה" };
            }
        }

        const newDriver = { id: "driver-" + data.nextDriverId, name: cleanName };
        data.nextDriverId++;
        data.drivers.push(newDriver);

        if (!this.write(data)) {
            return { ok: false, error: this.getStorageErrorText() };
        }
        return { ok: true, driver: newDriver };
    },

    getVehicle: function () {
        return this.read().vehicle;
    },

    // עדכון פרטי הרכב - רק בעל הרכב יכול
    saveVehicle: function (vehicle) {
        if (!this.isCurrentDriverOwner()) {
            return { ok: false, error: this.getOwnerOnlyError() };
        }
        if (vehicle.make.trim() == "" || vehicle.year == "" ||
            vehicle.licenseNumber.trim() == "" || vehicle.currentMileage == "") {
            return { ok: false, error: "יש למלא את כל השדות" };
        }
        if (isNaN(Number(vehicle.currentMileage)) || Number(vehicle.currentMileage) < 0) {
            return { ok: false, error: "הקילומטראז' חייב להיות מספר חיובי" };
        }

        const data = this.read();
        data.vehicle = vehicle;

        if (!this.write(data)) {
            return { ok: false, error: this.getStorageErrorText() };
        }
        return { ok: true };
    },

    maintenanceKeys: ["reminders", "plannedTreatments", "completedTreatments", "vehicle", "notes", "documents"],

    // פונקציות לדפי התחזוקה ותיק הרכב
    readMaintenance: function () {
        const data = this.read();
        const maintenance = {};
        for (const key of this.maintenanceKeys) {
            maintenance[key] = data[key];
        }
        return maintenance;
    },

    // בודק אם פרטי הרכב השתנו (רק בעל הרכב רשאי לשנות)
    isVehicleChanged: function (newVehicle, oldVehicle) {
        const fields = ["make", "model", "year", "color", "licenseNumber", "currentMileage"];
        for (const field of fields) {
            const newValue = String(newVehicle[field] == undefined ? "" : newVehicle[field]);
            const oldValue = String(oldVehicle[field] == undefined ? "" : oldVehicle[field]);
            if (newValue != oldValue) {
                return true;
            }
        }
        return false;
    },

    writeMaintenance: function (maintenance) {
        const data = this.read();

        if (this.isVehicleChanged(maintenance.vehicle, data.vehicle) && !this.isCurrentDriverOwner()) {
            this.lastError = "owner";
            return false;
        }

        for (const key of this.maintenanceKeys) {
            data[key] = maintenance[key];
        }
        return this.write(data);
    },

    getReminders: function () {
        return this.read().reminders;
    },

    getPlannedTreatments: function () {
        return this.read().plannedTreatments;
    },

    getExpenses: function () {
        return this.read().expenses;
    },

    // בדיקות תקינות להוצאה לפני שמירה
    checkExpense: function (data, expense) {
        let currentDriverExists = false;
        for (const driver of data.drivers) {
            if (driver.id == data.currentDriverId) {
                currentDriverExists = true;
            }
        }
        if (!currentDriverExists || expense.createdBy != data.currentDriverId) {
            return "יש להגדיר משתמש נוכחי מתוך רשימת הנהגים לפני שמירת הוצאה.";
        }

        if (typeof expense.name != "string" || expense.name.trim() == "") {
            return "יש למלא שם הוצאה.";
        }
        if (this.categories[expense.category] == undefined) {
            return "יש לבחור קטגוריה.";
        }
        if (typeof expense.date != "string" || expense.date.length != 10 || isNaN(new Date(expense.date))) {
            return "יש להזין תאריך תקין.";
        }
        if (typeof expense.cents != "number" || expense.cents % 1 != 0 || expense.cents <= 0 || expense.cents > 100000000) {
            return "הסכום חייב להיות חיובי, עד מיליון ש\"ח.";
        }

        let payerExists = false;
        for (const driver of data.drivers) {
            if (driver.id == expense.payer) {
                payerExists = true;
            }
        }
        if (!payerExists) {
            return "יש לבחור נהג ששילם.";
        }

        let total = 0;
        let participantsCount = 0;
        let onlyParticipant = "";
        for (const driverId in expense.shares) {
            let driverExists = false;
            for (const driver of data.drivers) {
                if (driver.id == driverId) {
                    driverExists = true;
                }
            }
            const share = expense.shares[driverId];
            if (!driverExists || typeof share != "number" || share % 1 != 0 || share <= 0) {
                return "החלוקה כוללת משתתף או סכום לא תקינים.";
            }
            total += share;
            participantsCount++;
            onlyParticipant = driverId;
        }
        if (participantsCount == 0) {
            return "יש לבחור לפחות משתתף אחד.";
        }
        if (total != expense.cents) {
            return "סכום החלוקה צריך להיות " + this.formatMoney(expense.cents) + ".";
        }
        if (participantsCount == 1 && onlyParticipant != expense.payer) {
            return "בהוצאה אישית (משתתף אחד) המשתתף הוא גם המשלם.";
        }

        return "";
    },

    // שמירה ומחיקה של הוצאות
    saveExpense: function (expense, editingId) {
        const data = this.read();

        const problem = this.checkExpense(data, expense);
        if (problem != "") {
            return { ok: false, error: problem };
        }

        if (editingId == null) {
            expense.id = data.nextExpenseId;
            data.nextExpenseId++;
            data.expenses.push(expense);
        } else {
            let index = -1;
            for (let i = 0; i < data.expenses.length; i++) {
                if (data.expenses[i].id == editingId) {
                    index = i;
                }
            }
            if (index == -1) {
                return { ok: false, error: "ההוצאה כבר לא קיימת." };
            }
            if (data.expenses[index].createdBy != data.currentDriverId) {
                return { ok: false, error: "אפשר לערוך רק הוצאות שהוספת." };
            }
            expense.id = editingId;
            data.expenses[index] = expense;
        }

        if (!this.write(data)) {
            return { ok: false, error: this.getStorageErrorText() };
        }
        return { ok: true, expenses: data.expenses };
    },

    deleteExpense: function (expenseId) {
        const data = this.read();
        const remaining = [];
        let found = false;

        for (const expense of data.expenses) {
            if (expense.id == expenseId) {
                found = true;
                if (expense.createdBy != data.currentDriverId) {
                    return { ok: false, error: "אפשר למחוק רק הוצאות שהוספת." };
                }
            } else {
                remaining.push(expense);
            }
        }

        if (!found) {
            return { ok: false, error: "ההוצאה כבר לא קיימת." };
        }

        data.expenses = remaining;
        if (!this.write(data)) {
            return { ok: false, error: this.getStorageErrorText() };
        }
        return { ok: true, expenses: data.expenses };
    },

    // חישוב סיכום חודשי ויתרות - משמש גם את דף הבית וגם את דף ההוצאות
    getMonthlySummary: function (monthKey) {
        if (monthKey == undefined) {
            monthKey = this.getMonthKey();
        }

        const totals = {};
        let totalCents = 0;
        for (const expense of this.read().expenses) {
            if (this.getMonthKey(expense.date) == monthKey) {
                totalCents += expense.cents;
                if (totals[expense.category] == undefined) {
                    totals[expense.category] = 0;
                }
                totals[expense.category] += expense.cents;
            }
        }

        const categories = [];
        for (const key in this.categories) {
            if (totals[key] != undefined) {
                categories.push({ key: key, label: this.categories[key], cents: totals[key] });
            }
        }

        return { label: this.getMonthLabel(monthKey), totalCents: totalCents, categories: categories };
    },

    // יתרה של הנהג מול כל נהג אחר; חיובי = חייבים לו
    getBalances: function (driverId) {
        const data = this.read();
        const rows = [];
        let netCents = 0;

        for (const driver of data.drivers) {
            if (driver.id == driverId) {
                continue;
            }

            let cents = 0;
            for (const expense of data.expenses) {
                if (expense.payer == driverId && expense.shares[driver.id] != undefined) {
                    cents += expense.shares[driver.id];
                }
                if (expense.payer == driver.id && expense.shares[driverId] != undefined) {
                    cents -= expense.shares[driverId];
                }
            }

            rows.push({ driverId: driver.id, name: driver.name, cents: cents });
            netCents += cents;
        }

        return { rows: rows, netCents: netCents };
    }
};
