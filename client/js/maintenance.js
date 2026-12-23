// maintenance.js - דף התחזוקה: תזכורות וטיפולים. הנתונים נשמרים בשרת
(() => {
    "use strict";

    // מי שלא התחבר מועבר לדף ההתחברות
    const user = requireLogin();
    if (user == null) {
        return;
    }

    // הנתונים כפי שהגיעו מהשרת
    let reminders = [];
    let plannedTreatments = [];
    let completedTreatments = [];
    let vehicleMileage = 0;

    // טעינת התזכורות, הטיפולים והקילומטראז' הנוכחי של הרכב. בסוף נקראת onLoaded
    function loadData(onLoaded) {
        callServer("GET", "/reminders?userId=" + user.id, null, (ok, data) => {
            if (!ok) {
                showMessage(data.error);
                return;
            }
            reminders = data;

            callServer("GET", "/treatments?userId=" + user.id, null, (ok, data) => {
                if (!ok) {
                    showMessage(data.error);
                    return;
                }
                plannedTreatments = data.planned;
                completedTreatments = data.completed;

                callServer("GET", "/car?userId=" + user.id, null, (ok, data) => {
                    if (!ok) {
                        showMessage(data.error);
                        return;
                    }
                    vehicleMileage = data.currentMileage;
                    onLoaded();
                });
            });
        });
    }

    // שליחת שינוי לשרת. אם הצליח - טוענים את הנתונים מחדש, מציגים אותם ומציגים הודעה
    function sendChange(method, url, body, successMessage, onSaved) {
        callServer(method, url, body, (ok, data) => {
            if (!ok) {
                showMessage(data.error);
                return;
            }
            loadData(() => {
                renderMaintenance();
                showMessage(successMessage);
                if (onSaved) {
                    onSaved();
                }
            });
        });
    }

    // מוסיפה ליד התאריך את הכיתוב "המועד עבר", אם התאריך כבר עבר
    function markIfPast(dateElement, dateValue) {
        if (isPastDate(dateValue)) {
            const tag = document.createElement("span");
            tag.className = "overdue-tag";
            tag.textContent = "המועד עבר";
            dateElement.parentElement.append(" ", tag);
        }
    }

    // שם הרשומה, להצגה בחלונית אישור המחיקה
    function recordTitle(list, id) {
        const record = list.find((entry) => entry.id == id);
        if (!record) {
            return "";
        }
        return record.type || record.name || "";
    }

    // מוחקת רשומה בשרת אחרי אישור
    function confirmDelete(list, id, kind, path, successMessage) {
        askToDelete(kind, recordTitle(list, id), () => {
            sendChange("DELETE", path + "/" + id + "?userId=" + user.id, null, successMessage);
        });
    }

    // הצגת תזכורות וטיפולים (דף התחזוקה)
    function renderReminders() {
        const list = getElement("reminders-list");
        const template = getElement("reminder-item-template");
        if (!list || !template) {
            return;
        }

        list.innerHTML = "";
        if (reminders.length === 0) {
            const emptyItem = document.createElement("li");
            emptyItem.textContent = "אין כרגע תזכורות להצגה.";
            list.append(emptyItem);
            refreshIcons();
            return;
        }

        for (const reminder of reminders) {
            const item = template.content.firstElementChild.cloneNode(true);
            item.dataset.recordId = reminder.id;
            item.querySelector("[data-reminder-name]").textContent =
                reminder.type || "תזכורת";

            const date = item.querySelector("[data-reminder-date]");
            date.textContent = formatDate(reminder.date);
            date.dateTime = reminder.date || "";
            markIfPast(date, reminder.date);

            const kilometer = item.querySelector("[data-reminder-kilometer]");
            kilometer.textContent = reminder.kilometer || "לא צוין";

            const editForm = item.querySelector(".reminder-edit-form");
            if (editForm) {
                const editDate = editForm.elements.namedItem("reminderDate");
                editDate.value = reminder.date || "";
                configureFutureDateInput(editDate, false);
                editForm.elements.namedItem("reminderKilometer").value =
                    reminder.kilometer || "";
            }

            addDeleteButton(
                item,
                "delete-reminder",
                `מחיקת תזכורת ${reminder.type || ""}`
            );
            list.append(item);
        }

        refreshIcons();
    }

    function renderPlannedTreatments() {
        const list = getElement("planned-treatments-list");
        const template = getElement("planned-treatment-template");
        if (!list || !template) {
            return;
        }

        list.innerHTML = "";
        if (plannedTreatments.length === 0) {
            const emptyItem = document.createElement("li");
            emptyItem.textContent = "אין כרגע טיפולים מתוכננים להצגה.";
            list.append(emptyItem);
            refreshIcons();
            return;
        }

        for (const treatment of plannedTreatments) {
            const item = template.content.firstElementChild.cloneNode(true);
            item.dataset.recordId = treatment.id;
            item.querySelector("[data-treatment-name]").textContent = treatment.name;

            const date = item.querySelector("[data-planned-date]");
            date.textContent = formatDate(treatment.plannedDate);
            date.dateTime = treatment.plannedDate || "";
            markIfPast(date, treatment.plannedDate);

            item.querySelector("[data-planned-kilometer]").textContent =
                treatment.plannedKilometer || "לא צוין";

            const editForm = item.querySelector(".treatment-edit-form");
            if (editForm) {
                const editDate = editForm.elements.namedItem("plannedDate");
                editDate.value = treatment.plannedDate || "";
                configureFutureDateInput(editDate, false);
                editForm.elements.namedItem("plannedKilometer").value =
                    treatment.plannedKilometer || "";
            }

            addDeleteButton(
                item,
                "delete-planned-treatment",
                `מחיקת טיפול ${treatment.name}`
            );
            list.append(item);
        }

        refreshIcons();
    }

    // בונה את הסיכום, החיפוש והסינון של הטיפולים אם עוד לא קיימים
    function ensureMaintenanceControls() {
        const section = getElement("completed-treatments-section");
        const table = getElement("completed-treatments-table");
        if (!section || !table) {
            return;
        }

        let summary = getElement("maintenance-treatment-summary");
        if (!summary) {
            summary = document.createElement("div");
            summary.id = "maintenance-treatment-summary";

            const costs = document.createElement("p");
            costs.append("עלות טיפולים שהושלמו: ");
            const total = document.createElement("strong");
            total.id = "completed-treatment-cost-total";
            costs.append(total);

            const next = document.createElement("p");
            next.append("הטיפול הבא: ");
            const nextName = document.createElement("strong");
            nextName.id = "next-treatment-summary";
            next.append(nextName);

            summary.append(costs, next);
            section.insertBefore(summary, table);
        }

        let filters = getElement("maintenance-treatment-filters");
        if (!filters) {
            filters = document.createElement("div");
            filters.id = "maintenance-treatment-filters";

            const searchLabel = document.createElement("label");
            searchLabel.htmlFor = "maintenance-treatment-search";
            searchLabel.textContent = "חיפוש טיפול:";

            const search = document.createElement("input");
            search.type = "text";
            search.id = "maintenance-treatment-search";
            search.placeholder = "חיפוש לפי שם הטיפול";

            const typeLabel = document.createElement("label");
            typeLabel.htmlFor = "maintenance-treatment-type-filter";
            typeLabel.textContent = "סינון לפי סוג:";

            const typeFilter = document.createElement("select");
            typeFilter.id = "maintenance-treatment-type-filter";
            const allTypes = document.createElement("option");
            allTypes.value = "";
            allTypes.textContent = "כל סוגי הטיפולים";
            typeFilter.append(allTypes);

            filters.append(searchLabel, search, typeLabel, typeFilter);
            section.insertBefore(filters, table);

            search.addEventListener("input", renderCompletedTreatments);
            typeFilter.addEventListener("change", renderCompletedTreatments);
        }

        const headerRow = table.querySelector("thead tr");
        if (headerRow && !headerRow.querySelector("[data-action-column]")) {
            const actionHeading = document.createElement("th");
            actionHeading.scope = "col";
            actionHeading.dataset.actionColumn = "true";
            actionHeading.textContent = "פעולות";
            headerRow.append(actionHeading);
        }
    }

    // ממלאת את רשימת הסינון בשמות הטיפולים שבוצעו
    function updateTypeFilter() {
        const filter = getElement("maintenance-treatment-type-filter");
        if (!filter) {
            return;
        }

        const selected = filter.value;
        filter.innerHTML = "";

        const allTypes = document.createElement("option");
        allTypes.value = "";
        allTypes.textContent = "כל סוגי הטיפולים";
        filter.append(allTypes);

        const types = new Set(
            completedTreatments
                .map((treatment) => treatment.name)
                .filter(Boolean)
        );
        for (const type of types) {
            const option = document.createElement("option");
            option.value = type;
            option.textContent = type;
            filter.append(option);
        }

        filter.value = types.has(selected) ? selected : "";
    }

    function appendCell(row, value) {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.append(cell);
        return cell;
    }

    function renderCompletedTreatments() {
        const list = getElement("completed-treatments-list");
        const table = getElement("completed-treatments-table");
        if (!list || !table) {
            return;
        }

        updateTypeFilter();
        list.innerHTML = "";

        const search = getElement("maintenance-treatment-search");
        const typeFilter = getElement("maintenance-treatment-type-filter");
        const query = search ? search.value.trim().toLocaleLowerCase("he") : "";
        const selectedType = typeFilter ? typeFilter.value : "";
        const filtered = completedTreatments.filter((treatment) => {
            const matchesSearch = !query ||
                (treatment.name || "").toLocaleLowerCase("he").includes(query);
            const matchesType = !selectedType || treatment.name === selectedType;
            return matchesSearch && matchesType;
        });

        if (filtered.length === 0) {
            const row = document.createElement("tr");
            const cell = document.createElement("td");
            cell.colSpan = 5;
            cell.textContent = completedTreatments.length === 0
                ? "עדיין לא הושלמו טיפולים."
                : "לא נמצאו טיפולים התואמים לסינון.";
            row.append(cell);
            list.append(row);
            updateTreatmentSummary();
            refreshIcons();
            return;
        }

        for (const treatment of filtered) {
            const row = document.createElement("tr");
            row.dataset.recordId = treatment.id;
            appendCell(row, treatment.name);
            appendCell(row, formatDate(treatment.completionDate));
            appendCell(row, treatment.completionKilometer || "לא צוין");
            appendCell(row, formatCurrency(treatment.costCents / 100));

            const actions = document.createElement("td");
            addDeleteButton(
                actions,
                "delete-completed-treatment",
                `מחיקת טיפול ${treatment.name}`
            );
            row.append(actions);
            list.append(row);
        }

        updateTreatmentSummary();
        refreshIcons();
    }

    // מחשבת את סך העלויות ואת הטיפול הבא
    function updateTreatmentSummary() {
        const total = getElement("completed-treatment-cost-total");
        if (total) {
            const sumCents = completedTreatments.reduce(
                (amount, treatment) => amount + (treatment.costCents || 0),
                0
            );
            total.textContent = formatCurrency(sumCents / 100);
        }

        const nextSummary = getElement("next-treatment-summary");
        if (!nextSummary) {
            return;
        }

        if (plannedTreatments.length === 0) {
            nextSummary.textContent = "לא נקבע טיפול נוסף.";
            return;
        }

        // ממיינים לפי תאריך, ואם שווה לפי קילומטראז׳; בלי ערך זה בסוף
        const candidates = [...plannedTreatments].sort((left, right) => {
            const leftDate = left.plannedDate
                ? new Date(`${left.plannedDate}T00:00:00`).getTime()
                : Number.POSITIVE_INFINITY;
            const rightDate = right.plannedDate
                ? new Date(`${right.plannedDate}T00:00:00`).getTime()
                : Number.POSITIVE_INFINITY;
            if (leftDate !== rightDate) {
                return leftDate - rightDate;
            }
            const leftKilometer = left.plannedKilometer === ""
                ? Number.POSITIVE_INFINITY
                : Number(left.plannedKilometer);
            const rightKilometer = right.plannedKilometer === ""
                ? Number.POSITIVE_INFINITY
                : Number(right.plannedKilometer);
            return leftKilometer - rightKilometer;
        });

        // הטיפול הקרוב ביותר, ובודקים אם הוא מתקרב או באיחור
        const next = candidates[0];
        let status = "מתוכנן";
        if (next.plannedDate) {
            const dueDate = new Date(`${next.plannedDate}T00:00:00`);
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const daysRemaining = Math.ceil((dueDate - today) / 86400000);
            if (daysRemaining < 0) {
                status = "באיחור";
            } else if (daysRemaining <= 30) {
                status = "מתקרב";
            }
        } else if (next.plannedKilometer && vehicleMileage) {
            const kilometersRemaining =
                Number(next.plannedKilometer) - Number(vehicleMileage);
            if (kilometersRemaining < 0) {
                status = "עבר את הקילומטראז׳ היעד";
            } else if (kilometersRemaining <= 500) {
                status = "מתקרב";
            }
        }

        const dueDetails = next.plannedDate
            ? ` — ${formatDate(next.plannedDate)}`
            : next.plannedKilometer
                ? ` — ${next.plannedKilometer} ק״מ`
                : "";
        const statusText = status === "מתוכנן" ? "" : ` (${status})`;
        nextSummary.textContent = `${next.name}${dueDetails}${statusText}`;
    }

    function renderMaintenance() {
        ensureMaintenanceControls();
        renderReminders();
        renderPlannedTreatments();
        renderCompletedTreatments();
    }

    // מזהה הרשומה שהכפתור או הטופס נמצאים בתוכה
    function recordIdOf(element) {
        const item = element.closest("[data-record-id]");
        return item ? item.dataset.recordId : "";
    }

    // אירועים של דף התחזוקה: תזכורות
    function installReminderEvents() {
        const reminderForm = getElement("reminder-form");
        configureFutureDateInput(reminderForm.elements.namedItem("reminderDate"), true);

        // הוספת תזכורת (השרת בודק שהתאריך בעתיד)
        reminderForm.addEventListener("submit", (event) => {
            event.preventDefault();
            const body = {
                userId: user.id,
                type: valueFrom(reminderForm, "reminderType"),
                date: valueFrom(reminderForm, "reminderDate"),
                kilometer: valueFrom(reminderForm, "reminderKilometer")
            };
            sendChange("POST", "/reminders", body, "התזכורת נשמרה.", () => reminderForm.reset());
        });

        const remindersList = getElement("reminders-list");

        // עריכת תאריך וקילומטראז' של תזכורת
        remindersList.addEventListener("submit", (event) => {
            const form = event.target;
            if (!form.matches(".reminder-edit-form")) {
                return;
            }
            event.preventDefault();
            const body = {
                userId: user.id,
                date: valueFrom(form, "reminderDate"),
                kilometer: valueFrom(form, "reminderKilometer")
            };
            sendChange("PUT", "/reminders/" + recordIdOf(form), body, "התזכורת עודכנה.");
        });

        remindersList.addEventListener("click", (event) => {
            const button = event.target.closest('button[data-action="delete-reminder"]');
            if (button) {
                confirmDelete(reminders, recordIdOf(button), "התזכורת", "/reminders", "התזכורת נמחקה.");
            }
        });
    }

    // אירועים של דף התחזוקה: טיפולים מתוכננים וטיפולים שבוצעו
    function installTreatmentEvents() {
        const treatmentForm = getElement("treatment-form");
        configureFutureDateInput(treatmentForm.elements.namedItem("plannedDate"), true);

        // הוספת טיפול מתוכנן (השרת בודק שם ותאריך עתידי)
        treatmentForm.addEventListener("submit", (event) => {
            event.preventDefault();
            const body = {
                userId: user.id,
                name: valueFrom(treatmentForm, "treatmentName"),
                plannedDate: valueFrom(treatmentForm, "plannedDate"),
                plannedKilometer: valueFrom(treatmentForm, "plannedKilometer")
            };
            sendChange("POST", "/treatments", body, "הטיפול נוסף לרשימת הטיפולים המתוכננים.", () => treatmentForm.reset());
        });

        const plannedList = getElement("planned-treatments-list");

        plannedList.addEventListener("submit", (event) => {
            const form = event.target;
            const id = recordIdOf(form);

            // עריכת תאריך וקילומטראז' יעד
            if (form.matches(".treatment-edit-form")) {
                event.preventDefault();
                const body = {
                    userId: user.id,
                    plannedDate: valueFrom(form, "plannedDate"),
                    plannedKilometer: valueFrom(form, "plannedKilometer")
                };
                sendChange("PUT", "/treatments/" + id, body, "פרטי הטיפול עודכנו.");
                return;
            }

            // סימון הטיפול כבוצע: הוא עובר להיסטוריה. העלות נשלחת באגורות
            if (form.matches(".treatment-completion-form")) {
                event.preventDefault();
                const body = {
                    userId: user.id,
                    completionDate: valueFrom(form, "completionDate"),
                    completionKilometer: valueFrom(form, "completionKilometer"),
                    costCents: Math.round(Number(valueFrom(form, "treatmentCost")) * 100)
                };
                sendChange("PUT", "/treatments/" + id + "/complete", body, "הטיפול הועבר להיסטוריה.");
            }
        });

        plannedList.addEventListener("click", (event) => {
            const button = event.target.closest('button[data-action="delete-planned-treatment"]');
            if (button) {
                confirmDelete(plannedTreatments, recordIdOf(button), "הטיפול", "/treatments", "הטיפול המתוכנן נמחק.");
            }
        });

        // מחיקת טיפול מההיסטוריה
        getElement("completed-treatments-list").addEventListener("click", (event) => {
            const button = event.target.closest('button[data-action="delete-completed-treatment"]');
            if (button) {
                confirmDelete(completedTreatments, recordIdOf(button), "הטיפול", "/treatments", "הטיפול נמחק מההיסטוריה.");
            }
        });
    }

    installReminderEvents();
    installTreatmentEvents();
    loadData(() => {
        renderMaintenance();
        refreshIcons();
    });
})();
