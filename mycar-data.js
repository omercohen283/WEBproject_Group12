// מקור נתונים מקומי לעמודי MyCar.
const myCarData = {
    storageKey: "mycar-data",

    read: function () {
        const saved = localStorage.getItem(this.storageKey);
        if (saved === null) {
            return {
                drivers: [], // כל נהג יכלול id ו־name.
                currentDriverId: "", // מזהה המשתמשת מתוך רשימת הנהגים.
                expenses: [],
                nextExpenseId: 1
            };
        }
        const data = JSON.parse(saved);
        if (!Array.isArray(data.drivers) || !Array.isArray(data.expenses) ||
            typeof data.currentDriverId !== "string" || !Number.isSafeInteger(data.nextExpenseId)) {
            throw new Error("Invalid MyCar data");
        }
        return data;
    },

    write: function (data) {
        localStorage.setItem(this.storageKey, JSON.stringify(data));
    },

    saveDrivers: function (drivers, currentDriverId) {
        const ids = [];
        for (const driver of drivers) {
            if (typeof driver.id !== "string" || !driver.id.trim() || ids.includes(driver.id) ||
                typeof driver.name !== "string" || !driver.name.trim()) {
                throw new Error("Invalid driver");
            }
            ids.push(driver.id);
        }
        if (currentDriverId !== "" && !ids.includes(currentDriverId)) {
            throw new Error("Current driver is missing");
        }
        const data = this.read();
        data.drivers = drivers;
        data.currentDriverId = currentDriverId;
        this.write(data);
    },

    saveExpense: function (expense, editingId) {
        const data = this.read();
        if (editingId === null) {
            expense.id = data.nextExpenseId;
            data.nextExpenseId++;
            data.expenses.push(expense);
        } else {
            const index = data.expenses.findIndex(function (entry) {
                return entry.id === editingId;
            });
            if (index === -1) {
                throw new Error("Expense no longer exists");
            }
            expense.id = editingId;
            data.expenses[index] = expense;
        }
        this.write(data);
        return data.expenses;
    },

    deleteExpense: function (id) {
        const data = this.read();
        data.expenses = data.expenses.filter(function (expense) {
            return expense.id !== id;
        });
        this.write(data);
        return data.expenses;
    }
};
