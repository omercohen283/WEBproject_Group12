// maintenance.js - דף התחזוקה: תזכורות וטיפולים. הנתונים נשמרים בשרת

// מי שלא התחבר מועבר לדף ההתחברות
const user = requireLogin();

// הנתונים כפי שהגיעו מהשרת
let reminders = [];
let plannedTreatments = [];
let completedTreatments = [];
let vehicleMileage = 0;

// טעינת התזכורות, הטיפולים והקילומטראז' הנוכחי של הרכב. בסוף נקראת onLoaded
function loadData(onLoaded) {
    callServer("GET", "/reminders?userId=" + user.id, null, function (ok, data) {
        if (!ok) {
            showMessage(data.error);
            return;
        }
        reminders = data;

        callServer("GET", "/treatments?userId=" + user.id, null, function (ok, data) {
            if (!ok) {
                showMessage(data.error);
                return;
            }
            plannedTreatments = data.planned;
            completedTreatments = data.completed;

            callServer("GET", "/car?userId=" + user.id, null, function (ok, data) {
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
    callServer(method, url, body, function (ok, data) {
        if (!ok) {
            showMessage(data.error);
            return;
        }
        loadData(function () {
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
        dateElement.parentNode.appendChild(document.createTextNode(" "));
        dateElement.parentNode.appendChild(tag);
    }
}

// מוחקת רשומה בשרת אחרי אישור בחלונית. בחלונית מוצג שם הרשומה
function confirmDelete(record, kind, path, successMessage) {
    const title = record.type || record.name || "";
    askToDelete(kind, title, function () {
        sendChange("DELETE", path + "/" + record.id + "?userId=" + user.id, null, successMessage);
    });
}

// מוסיפה שורה "אין פריטים" לרשימה ריקה
function showEmptyItem(list, text) {
    const emptyItem = document.createElement("li");
    emptyItem.textContent = text;
    list.appendChild(emptyItem);
}

// הצגת התזכורות. לכל תזכורת יש טופס עריכה וכפתור מחיקה
function renderReminders() {
    const list = getElement("reminders-list");
    const template = getElement("reminder-item-template");
    if (!list || !template) {
        return;
    }

    list.innerHTML = "";
    if (reminders.length == 0) {
        showEmptyItem(list, "אין כרגע תזכורות להצגה.");
        refreshIcons();
        return;
    }

    for (const reminder of reminders) {
        // העתק של התבנית (template) מה-HTML
        const item = template.content.firstElementChild.cloneNode(true);
        item.querySelector("[data-reminder-name]").textContent = reminder.type || "תזכורת";

        const date = item.querySelector("[data-reminder-date]");
        date.textContent = formatDate(reminder.date);
        date.dateTime = reminder.date || "";
        markIfPast(date, reminder.date);

        const kilometer = item.querySelector("[data-reminder-kilometer]");
        kilometer.textContent = reminder.kilometer || "לא צוין";

        // טופס עריכת תאריך וקילומטראז' של התזכורת
        const editForm = item.querySelector(".reminder-edit-form");
        const editDate = editForm.elements.namedItem("reminderDate");
        editDate.value = reminder.date || "";
        configureFutureDateInput(editDate, false);
        editForm.elements.namedItem("reminderKilometer").value = reminder.kilometer || "";

        editForm.addEventListener("submit", function (event) {
            event.preventDefault();
            const body = {
                userId: user.id,
                date: valueFrom(editForm, "reminderDate"),
                kilometer: valueFrom(editForm, "reminderKilometer")
            };
            sendChange("PUT", "/reminders/" + reminder.id, body, "התזכורת עודכנה.");
        });

        const deleteButton = addDeleteButton(item, "delete-reminder", "מחיקת תזכורת " + (reminder.type || ""));
        deleteButton.addEventListener("click", function () {
            confirmDelete(reminder, "התזכורת", "/reminders", "התזכורת נמחקה.");
        });

        installCloseButtons(item);
        list.appendChild(item);
    }

    refreshIcons();
}

// הצגת הטיפולים המתוכננים. לכל טיפול: עריכה, סימון כבוצע ומחיקה
function renderPlannedTreatments() {
    const list = getElement("planned-treatments-list");
    const template = getElement("planned-treatment-template");
    if (!list || !template) {
        return;
    }

    list.innerHTML = "";
    if (plannedTreatments.length == 0) {
        showEmptyItem(list, "אין כרגע טיפולים מתוכננים להצגה.");
        refreshIcons();
        return;
    }

    for (const treatment of plannedTreatments) {
        const item = template.content.firstElementChild.cloneNode(true);
        item.querySelector("[data-treatment-name]").textContent = treatment.name;

        const date = item.querySelector("[data-planned-date]");
        date.textContent = formatDate(treatment.plannedDate);
        date.dateTime = treatment.plannedDate || "";
        markIfPast(date, treatment.plannedDate);

        item.querySelector("[data-planned-kilometer]").textContent = treatment.plannedKilometer || "לא צוין";

        // עריכת תאריך וקילומטראז' יעד
        const editForm = item.querySelector(".treatment-edit-form");
        const editDate = editForm.elements.namedItem("plannedDate");
        editDate.value = treatment.plannedDate || "";
        configureFutureDateInput(editDate, false);
        editForm.elements.namedItem("plannedKilometer").value = treatment.plannedKilometer || "";

        editForm.addEventListener("submit", function (event) {
            event.preventDefault();
            const body = {
                userId: user.id,
                plannedDate: valueFrom(editForm, "plannedDate"),
                plannedKilometer: valueFrom(editForm, "plannedKilometer")
            };
            sendChange("PUT", "/treatments/" + treatment.id, body, "פרטי הטיפול עודכנו.");
        });

        // סימון הטיפול כבוצע: הוא עובר להיסטוריה. העלות נשלחת באגורות
        const completionForm = item.querySelector(".treatment-completion-form");
        completionForm.addEventListener("submit", function (event) {
            event.preventDefault();
            const body = {
                userId: user.id,
                completionDate: valueFrom(completionForm, "completionDate"),
                completionKilometer: valueFrom(completionForm, "completionKilometer"),
                costCents: Math.round(Number(valueFrom(completionForm, "treatmentCost")) * 100)
            };
            sendChange("PUT", "/treatments/" + treatment.id + "/complete", body, "הטיפול הועבר להיסטוריה.");
        });

        const deleteButton = addDeleteButton(item, "delete-planned-treatment", "מחיקת טיפול " + treatment.name);
        deleteButton.addEventListener("click", function () {
            confirmDelete(treatment, "הטיפול", "/treatments", "הטיפול המתוכנן נמחק.");
        });

        installCloseButtons(item);
        list.appendChild(item);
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

    // סיכום: עלות כל הטיפולים והטיפול הבא
    let summary = getElement("maintenance-treatment-summary");
    if (!summary) {
        summary = document.createElement("div");
        summary.id = "maintenance-treatment-summary";

        const costs = document.createElement("p");
        costs.appendChild(document.createTextNode("עלות טיפולים שהושלמו: "));
        const total = document.createElement("strong");
        total.id = "completed-treatment-cost-total";
        costs.appendChild(total);

        const next = document.createElement("p");
        next.appendChild(document.createTextNode("הטיפול הבא: "));
        const nextName = document.createElement("strong");
        nextName.id = "next-treatment-summary";
        next.appendChild(nextName);

        summary.appendChild(costs);
        summary.appendChild(next);
        section.insertBefore(summary, table);
    }

    // שדה חיפוש ורשימת סינון לפי סוג הטיפול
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
        typeFilter.appendChild(allTypes);

        filters.appendChild(searchLabel);
        filters.appendChild(search);
        filters.appendChild(typeLabel);
        filters.appendChild(typeFilter);
        section.insertBefore(filters, table);

        search.addEventListener("input", renderCompletedTreatments);
        typeFilter.addEventListener("change", renderCompletedTreatments);
    }

    // עמודת "פעולות" בכותרת הטבלה (בשביל כפתור המחיקה)
    const headerRow = table.querySelector("thead tr");
    if (headerRow && !headerRow.querySelector("[data-action-column]")) {
        const actionHeading = document.createElement("th");
        actionHeading.scope = "col";
        actionHeading.setAttribute("data-action-column", "true");
        actionHeading.textContent = "פעולות";
        headerRow.appendChild(actionHeading);
    }
}

// ממלאת את רשימת הסינון בשמות הטיפולים שבוצעו (כל שם פעם אחת)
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
    filter.appendChild(allTypes);

    // אובייקט שזוכר אילו שמות כבר הוספנו, כדי לא להוסיף שם פעמיים
    const added = {};
    for (const treatment of completedTreatments) {
        const type = treatment.name;
        if (!type || added[type] == true) {
            continue;
        }
        added[type] = true;

        const option = document.createElement("option");
        option.value = type;
        option.textContent = type;
        filter.appendChild(option);
    }

    // משאירים את הבחירה הקודמת אם הסוג עדיין קיים
    if (added[selected] == true) {
        filter.value = selected;
    } else {
        filter.value = "";
    }
}

// מוסיפה תא לשורה בטבלה
function appendCell(row, value) {
    const cell = document.createElement("td");
    cell.textContent = value;
    row.appendChild(cell);
    return cell;
}

// טבלת הטיפולים שהושלמו, לפי החיפוש והסינון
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
    let query = "";
    if (search) {
        query = search.value.trim().toLowerCase();
    }
    let selectedType = "";
    if (typeFilter) {
        selectedType = typeFilter.value;
    }

    // רק הטיפולים שמתאימים לחיפוש ולסוג שנבחר
    const filtered = [];
    for (const treatment of completedTreatments) {
        const name = treatment.name || "";
        const matchesSearch = query == "" || name.toLowerCase().includes(query);
        const matchesType = selectedType == "" || treatment.name == selectedType;
        if (matchesSearch && matchesType) {
            filtered.push(treatment);
        }
    }

    if (filtered.length == 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.colSpan = 5;
        if (completedTreatments.length == 0) {
            cell.textContent = "עדיין לא הושלמו טיפולים.";
        } else {
            cell.textContent = "לא נמצאו טיפולים התואמים לסינון.";
        }
        row.appendChild(cell);
        list.appendChild(row);
        updateTreatmentSummary();
        refreshIcons();
        return;
    }

    for (const treatment of filtered) {
        const row = document.createElement("tr");
        appendCell(row, treatment.name);
        appendCell(row, formatDate(treatment.completionDate));
        appendCell(row, treatment.completionKilometer || "לא צוין");
        // העלות שמורה באגורות, ומוצגת בשקלים
        appendCell(row, formatCurrency(treatment.costCents / 100));

        const actions = document.createElement("td");
        const deleteButton = addDeleteButton(actions, "delete-completed-treatment", "מחיקת טיפול " + treatment.name);
        deleteButton.addEventListener("click", function () {
            confirmDelete(treatment, "הטיפול", "/treatments", "הטיפול נמחק מההיסטוריה.");
        });
        row.appendChild(actions);
        list.appendChild(row);
    }

    updateTreatmentSummary();
    refreshIcons();
}

// תאריך של טיפול מתוכנן כמספר להשוואה. טיפול בלי תאריך נחשב הכי רחוק
function plannedDateNumber(treatment) {
    if (!treatment.plannedDate) {
        return Infinity;
    }
    return new Date(treatment.plannedDate + "T00:00:00").getTime();
}

// קילומטראז' יעד כמספר להשוואה. בלי קילומטראז' (טקסט ריק) נחשב הכי רחוק
function plannedKilometerNumber(treatment) {
    // String כדי ש-0 לא ייחשב כמו טקסט ריק
    if (String(treatment.plannedKilometer) == "") {
        return Infinity;
    }
    return Number(treatment.plannedKilometer);
}

// האם טיפול a מוקדם יותר מטיפול b: קודם לפי תאריך, ואם שווה לפי קילומטראז'
function isEarlier(a, b) {
    const dateA = plannedDateNumber(a);
    const dateB = plannedDateNumber(b);
    if (dateA != dateB) {
        return dateA < dateB;
    }
    return plannedKilometerNumber(a) < plannedKilometerNumber(b);
}

// הטיפול המתוכנן הקרוב ביותר
function findNextTreatment() {
    let next = plannedTreatments[0];
    for (const treatment of plannedTreatments) {
        if (isEarlier(treatment, next)) {
            next = treatment;
        }
    }
    return next;
}

// מצב הטיפול הבא: באיחור / מתקרב / מתוכנן
function treatmentStatus(next) {
    let status = "מתוכנן";
    if (next.plannedDate) {
        // כמה ימים נשארו עד התאריך (86400000 = מילישניות ביום)
        const dueDate = new Date(next.plannedDate + "T00:00:00");
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const daysRemaining = Math.ceil((dueDate - today) / 86400000);
        if (daysRemaining < 0) {
            status = "באיחור";
        } else if (daysRemaining <= 30) {
            status = "מתקרב";
        }
    } else if (next.plannedKilometer && vehicleMileage) {
        const kilometersRemaining = Number(next.plannedKilometer) - Number(vehicleMileage);
        if (kilometersRemaining < 0) {
            status = "עבר את הקילומטראז׳ היעד";
        } else if (kilometersRemaining <= 500) {
            status = "מתקרב";
        }
    }
    return status;
}

// מחשבת את סך העלויות ואת הטיפול הבא
function updateTreatmentSummary() {
    const total = getElement("completed-treatment-cost-total");
    if (total) {
        let sumCents = 0;
        for (const treatment of completedTreatments) {
            sumCents += treatment.costCents || 0;
        }
        total.textContent = formatCurrency(sumCents / 100);
    }

    const nextSummary = getElement("next-treatment-summary");
    if (!nextSummary) {
        return;
    }

    if (plannedTreatments.length == 0) {
        nextSummary.textContent = "לא נקבע טיפול נוסף.";
        return;
    }

    const next = findNextTreatment();
    const status = treatmentStatus(next);

    // הטקסט: שם הטיפול — תאריך או קילומטראז' (ומצב, אם הוא לא סתם "מתוכנן")
    let text = next.name;
    if (next.plannedDate) {
        text += " — " + formatDate(next.plannedDate);
    } else if (next.plannedKilometer) {
        text += " — " + next.plannedKilometer + " ק״מ";
    }
    if (status != "מתוכנן") {
        text += " (" + status + ")";
    }
    nextSummary.textContent = text;
}

// הצגת כל חלקי דף התחזוקה
function renderMaintenance() {
    ensureMaintenanceControls();
    renderReminders();
    renderPlannedTreatments();
    renderCompletedTreatments();
}

// טופס הוספת תזכורת (השרת בודק שהתאריך בעתיד)
function installReminderForm() {
    const reminderForm = getElement("reminder-form");
    configureFutureDateInput(reminderForm.elements.namedItem("reminderDate"), true);

    reminderForm.addEventListener("submit", function (event) {
        event.preventDefault();
        const body = {
            userId: user.id,
            type: valueFrom(reminderForm, "reminderType"),
            date: valueFrom(reminderForm, "reminderDate"),
            kilometer: valueFrom(reminderForm, "reminderKilometer")
        };
        sendChange("POST", "/reminders", body, "התזכורת נשמרה.", function () {
            reminderForm.reset();
        });
    });
}

// טופס הוספת טיפול מתוכנן (השרת בודק שם ותאריך עתידי)
function installTreatmentForm() {
    const treatmentForm = getElement("treatment-form");
    configureFutureDateInput(treatmentForm.elements.namedItem("plannedDate"), true);

    treatmentForm.addEventListener("submit", function (event) {
        event.preventDefault();
        const body = {
            userId: user.id,
            name: valueFrom(treatmentForm, "treatmentName"),
            plannedDate: valueFrom(treatmentForm, "plannedDate"),
            plannedKilometer: valueFrom(treatmentForm, "plannedKilometer")
        };
        sendChange("POST", "/treatments", body, "הטיפול נוסף לרשימת הטיפולים המתוכננים.", function () {
            treatmentForm.reset();
        });
    });
}

// טוענים נתונים רק אם יש משתמש מחובר (אחרת הדף כבר עובר לדף ההתחברות)
if (user != null) {
    installReminderForm();
    installTreatmentForm();
    loadData(function () {
        renderMaintenance();
        refreshIcons();
    });
}
