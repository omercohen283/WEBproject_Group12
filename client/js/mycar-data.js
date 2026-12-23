// mycar-data.js - פונקציות עזר להצגה: פורמט כסף ותאריכים, קטגוריות וסיכום חודשי (הנתונים עצמם מגיעים מהשרת)

const myCarData = {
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

    // סיכום חודשי לפי קטגוריה, מתוך רשימת ההוצאות שהגיעה מהשרת. משמש את דף הבית ואת דף ההוצאות
    getMonthlySummary: function (expenses, monthKey) {
        if (monthKey == undefined) {
            monthKey = this.getMonthKey();
        }

        const totals = {};
        let totalCents = 0;
        for (const expense of expenses) {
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
    }
};
