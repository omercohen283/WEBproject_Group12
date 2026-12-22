(() => {
    "use strict";

    const page = document.body.dataset.page;
    // קישורים זמניים לקבצים שהועלו (נעלמים ברענון)
    const temporaryDocumentUrls = new Map();
    // אם הקריאה נכשלה לא נשמור, כדי לא לדרוס נתונים
    let storageWritable = true;

    // מבנה ריק של נתוני התחזוקה
    function emptyData() {
        return {
            reminders: [],
            plannedTreatments: [],
            completedTreatments: [],
            vehicle: {
                make: "",
                model: "",
                year: "",
                licenseNumber: "",
                currentMileage: ""
            },
            notes: [],
            documents: []
        };
    }

    function isImageFileName(fileName) {
        return /\.(avif|bmp|gif|jpe?g|png|svg|webp)$/i.test(fileName || "");
    }

    function documentTypeLabel(type) {
        const labels = {
            license: "רישיון רכב",
            insurance: "ביטוח",
            test: "טסט",
            treatment: "מסמך טיפול",
            repair: "מסמך תיקון",
            other: "מסמך אחר"
        };
        return labels[type] || type || "מסמך";
    }

    function documentDescription(type, isImage) {
        const descriptionType = isImage ? "תמונה" : "מסמך";
        return `${descriptionType} של ${documentTypeLabel(type)}`;
    }

    function getElement(id) {
        return document.getElementById(id);
    }

    function showMessage(message) {
        const status = page === "maintenance"
            ? getElement("maintenance-message")
            : getElement("passport-message");

        if (status) {
            status.textContent = message;
        }
    }

    // קריאה ושמירה של הנתונים
    // מוודאת שכל השדות קיימים ובסוג הנכון גם אם הנתונים השמורים חסרים
    function normalizeData(parsed) {
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
            throw new TypeError("נתוני התחזוקה השמורים אינם בפורמט תקין.");
        }

        const defaults = emptyData();
        return {
            reminders: Array.isArray(parsed.reminders) ? parsed.reminders : [],
            plannedTreatments: Array.isArray(parsed.plannedTreatments)
                ? parsed.plannedTreatments
                : [],
            completedTreatments: Array.isArray(parsed.completedTreatments)
                ? parsed.completedTreatments
                : [],
            vehicle: parsed.vehicle && typeof parsed.vehicle === "object"
                ? { ...defaults.vehicle, ...parsed.vehicle }
                : defaults.vehicle,
            notes: Array.isArray(parsed.notes) ? parsed.notes : [],
            documents: Array.isArray(parsed.documents)
                ? parsed.documents
                    .filter((documentRecord) =>
                        documentRecord && typeof documentRecord === "object"
                    )
                    .map((documentRecord) => {
                        const name = documentRecord.name ||
                            documentRecord.fileName ||
                            "מסמך";
                        return {
                            id: documentRecord.id || createId(),
                            name,
                            type: documentRecord.type || "other",
                            date: documentRecord.date || "",
                            note: documentRecord.note || "",
                            url: documentRecord.url || "",
                            isImage: typeof documentRecord.isImage === "boolean"
                                ? documentRecord.isImage
                                : isImageFileName(name)
                        };
                    })
                : []
        };
    }

    function loadData() {
        try {
            return normalizeData(myCarData.readMaintenance());
        } catch (error) {
            storageWritable = false;
            console.error("לא ניתן לקרוא את הנתונים השמורים.", error);
            showMessage("לא ניתן לקרוא את הנתונים השמורים. הנתונים לא יוחלפו.");
            return emptyData();
        }
    }

    let data = loadData();

    // העתק של הנתונים, כדי לא לשנות את המקור לפני שהשמירה הצליחה
    function cloneData() {
        return {
            ...data,
            reminders: data.reminders.map((item) => ({ ...item })),
            plannedTreatments: data.plannedTreatments.map((item) => ({ ...item })),
            completedTreatments: data.completedTreatments.map((item) => ({ ...item })),
            vehicle: { ...data.vehicle },
            notes: data.notes.map((item) => ({ ...item })),
            documents: data.documents.map((item) => ({ ...item }))
        };
    }

    // מעדכנת עותק, שומרת, ורק אם הצליח מחליפה את הנתונים
    function commitData(update) {
        if (!storageWritable) {
            showMessage("השמירה חסומה כי לא ניתן לקרוא את הנתונים הקיימים.");
            return false;
        }

        const nextData = cloneData();
        update(nextData);

        if (myCarData.writeMaintenance(nextData)) {
            data = nextData;
            return true;
        }

        console.error("לא ניתן לשמור את נתוני התחזוקה.", myCarData.lastError);
        if (myCarData.lastError === "quota") {
            showMessage("האחסון המקומי מלא. נסו להסיר מסמכים או לבחור קובץ קטן יותר.");
        } else {
            showMessage("שמירת הנתונים נכשלה. אפשר לנסות שוב.");
        }
        return false;
    }

    // מזהה ייחודי לכל רשומה
    function createId() {
        if (window.crypto && typeof window.crypto.randomUUID === "function") {
            return window.crypto.randomUUID();
        }
        return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
    }

    // ערך של שדה בטופס בלי רווחים בקצוות
    function valueFrom(form, name) {
        const field = form.elements.namedItem(name);
        return field ? field.value.trim() : "";
    }

    // פונקציות עזר לתאריכים ולסכומים
    function formatDate(value) {
        if (!value) {
            return "לא צוין";
        }

        const date = new Date(`${value}T00:00:00`);
        return Number.isNaN(date.getTime())
            ? value
            : new Intl.DateTimeFormat("he-IL").format(date);
    }

    function formatDocumentDate(value) {
        if (!value) {
            return "לא צוין";
        }

        const date = new Date(`${value}T00:00:00`);
        return Number.isNaN(date.getTime())
            ? value
            : new Intl.DateTimeFormat("he-IL", {
                day: "numeric",
                month: "long",
                year: "numeric"
            }).format(date);
    }

    function formatCurrency(value) {
        return new Intl.NumberFormat("he-IL", {
            style: "currency",
            currency: "ILS"
        }).format(Number(value) || 0);
    }

    function localDateValue(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");
        return `${year}-${month}-${day}`;
    }

    function isFutureDate(value) {
        return Boolean(value) && value > localDateValue(new Date());
    }

    // מגבילה שדה תאריך לתאריכים עתידיים בלבד
    function configureFutureDateInput(input, required) {
        if (!input) {
            return;
        }

        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        input.min = localDateValue(tomorrow);
        input.required = required;

        const validate = () => {
            if (!input.value && !required) {
                input.setCustomValidity("");
                return;
            }
            input.setCustomValidity(
                isFutureDate(input.value)
                    ? ""
                    : "יש לבחור תאריך עתידי."
            );
        };

        input.addEventListener("input", validate);
        input.addEventListener("change", validate);
        validate();
    }

    function refreshIcons() {
        if (window.lucide && typeof window.lucide.createIcons === "function") {
            window.lucide.createIcons();
        }
    }

    // מוסיפה כפתור מחיקה לשורה
    function addDeleteButton(parent, action, label) {
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.action = action;
        button.setAttribute("aria-label", label);
        const icon = document.createElement("i");
        icon.dataset.lucide = "trash-2";
        button.append(icon, document.createTextNode(" מחיקה"));
        parent.append(button);
    }

    // מחיקה עם חלונית אישור
    function recordTitle(collectionName, id) {
        const record = data[collectionName].find((entry) => entry.id === id);
        if (!record) {
            return "";
        }
        if (collectionName === "reminders") {
            return record.type || "תזכורת";
        }
        if (collectionName === "notes") {
            return record.content || "הערה";
        }
        if (collectionName === "documents") {
            return record.note || record.name || "מסמך";
        }
        return record.name || record.type || "טיפול";
    }

    function confirmDelete(collectionName, id, kind, onConfirm) {
        askToDelete(kind, recordTitle(collectionName, id), onConfirm);
    }

    // מוחקת רשומה לפי מזהה, מחזירה אם הצליחה
    function removeById(collectionName, id) {
        if (!id) {
            return false;
        }

        const collection = data[collectionName];
        if (!Array.isArray(collection)) {
            return false;
        }

        const exists = collection.some((item) => item.id === id);
        if (!exists) {
            return false;
        }

        return commitData((nextData) => {
            nextData[collectionName] = nextData[collectionName]
                .filter((item) => item.id !== id);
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
        if (data.reminders.length === 0) {
            const emptyItem = document.createElement("li");
            emptyItem.textContent = "אין כרגע תזכורות להצגה.";
            list.append(emptyItem);
            refreshIcons();
            return;
        }

        for (const reminder of data.reminders) {
            const item = template.content.firstElementChild.cloneNode(true);
            item.dataset.recordId = reminder.id;
            item.querySelector("[data-reminder-name]").textContent =
                reminder.type || "תזכורת";

            const date = item.querySelector("[data-reminder-date]");
            date.textContent = formatDate(reminder.date);
            date.dateTime = reminder.date || "";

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
        if (data.plannedTreatments.length === 0) {
            const emptyItem = document.createElement("li");
            emptyItem.textContent = "אין כרגע טיפולים מתוכננים להצגה.";
            list.append(emptyItem);
            refreshIcons();
            return;
        }

        for (const treatment of data.plannedTreatments) {
            const item = template.content.firstElementChild.cloneNode(true);
            item.dataset.recordId = treatment.id;
            item.querySelector("[data-treatment-name]").textContent = treatment.name;

            const date = item.querySelector("[data-planned-date]");
            date.textContent = formatDate(treatment.plannedDate);
            date.dateTime = treatment.plannedDate || "";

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
            data.completedTreatments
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
        const filtered = data.completedTreatments.filter((treatment) => {
            const matchesSearch = !query ||
                (treatment.name || "").toLocaleLowerCase("he").includes(query);
            const matchesType = !selectedType || treatment.name === selectedType;
            return matchesSearch && matchesType;
        });

        if (filtered.length === 0) {
            const row = document.createElement("tr");
            const cell = document.createElement("td");
            cell.colSpan = 5;
            cell.textContent = data.completedTreatments.length === 0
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
            appendCell(row, formatCurrency(treatment.cost));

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
            const sum = data.completedTreatments.reduce(
                (amount, treatment) => amount + (Number(treatment.cost) || 0),
                0
            );
            total.textContent = formatCurrency(sum);
        }

        const nextSummary = getElement("next-treatment-summary");
        if (!nextSummary) {
            return;
        }

        if (data.plannedTreatments.length === 0) {
            nextSummary.textContent = "לא נקבע טיפול נוסף.";
            return;
        }

        // ממיינים לפי תאריך, ואם שווה לפי קילומטראז׳; בלי ערך זה בסוף
        const candidates = [...data.plannedTreatments].sort((left, right) => {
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
        } else if (next.plannedKilometer && data.vehicle.currentMileage) {
            const kilometersRemaining =
                Number(next.plannedKilometer) - Number(data.vehicle.currentMileage);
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

    // אירועים של דף התחזוקה
    function installMaintenanceEvents() {
        // הוספת תזכורת: חייבת תאריך עתידי
        const reminderForm = getElement("reminder-form");
        if (reminderForm) {
            configureFutureDateInput(
                reminderForm.elements.namedItem("reminderDate"),
                true
            );
            reminderForm.addEventListener("submit", (event) => {
                event.preventDefault();
                const date = valueFrom(reminderForm, "reminderDate");
                if (!isFutureDate(date)) {
                    showMessage("תאריך התזכורת חייב להיות בעתיד.");
                    return;
                }
                const reminder = {
                    id: createId(),
                    type: valueFrom(reminderForm, "reminderType"),
                    date,
                    kilometer: valueFrom(reminderForm, "reminderKilometer")
                };

                if (!commitData((nextData) => nextData.reminders.push(reminder))) {
                    return;
                }
                reminderForm.reset();
                renderReminders();
                showMessage("התזכורת נשמרה.");
            });
        }

        // עריכה ומחיקה של תזכורות (אירוע אחד על הרשימה כולה)
        const remindersList = getElement("reminders-list");
        if (remindersList) {
            remindersList.addEventListener("submit", (event) => {
                const form = event.target;
                if (!(form instanceof HTMLFormElement) ||
                    !form.matches(".reminder-edit-form")) {
                    return;
                }
                event.preventDefault();

                const item = form.closest("[data-record-id]");
                const id = item ? item.dataset.recordId : "";
                const date = valueFrom(form, "reminderDate");
                const kilometer = valueFrom(form, "reminderKilometer");
                const saved = commitData((nextData) => {
                    const reminder = nextData.reminders.find((entry) => entry.id === id);
                    if (reminder) {
                        reminder.date = date || reminder.date;
                        reminder.kilometer = kilometer || reminder.kilometer;
                    }
                });
                if (saved) {
                    renderReminders();
                    showMessage("התזכורת עודכנה.");
                }
            });

            remindersList.addEventListener("click", (event) => {
                const button = event.target.closest('button[data-action="delete-reminder"]');
                if (!button) {
                    return;
                }
                const item = button.closest("[data-record-id]");
                if (!item) {
                    return;
                }
                const id = item.dataset.recordId;
                confirmDelete("reminders", id, "התזכורת", () => {
                    if (removeById("reminders", id)) {
                        renderReminders();
                        showMessage("התזכורת נמחקה.");
                    }
                });
            });
        }

        const treatmentForm = getElement("treatment-form");
        if (treatmentForm) {
            configureFutureDateInput(
                treatmentForm.elements.namedItem("plannedDate"),
                true
            );
            treatmentForm.addEventListener("submit", (event) => {
                event.preventDefault();
                // valueFrom חותכת רווחים, לכן שם שמורכב רק מרווחים מגיע לכאן ריק
                const treatmentName = valueFrom(treatmentForm, "treatmentName");
                if (treatmentName === "") {
                    showMessage("יש להזין סוג טיפול.");
                    treatmentForm.elements.namedItem("treatmentName").focus();
                    return;
                }
                const plannedDate = valueFrom(treatmentForm, "plannedDate");
                if (!isFutureDate(plannedDate)) {
                    showMessage("תאריך היעד של הטיפול חייב להיות בעתיד.");
                    return;
                }
                const treatment = {
                    id: createId(),
                    name: treatmentName,
                    plannedDate,
                    plannedKilometer: valueFrom(treatmentForm, "plannedKilometer")
                };

                if (!commitData((nextData) => nextData.plannedTreatments.push(treatment))) {
                    return;
                }
                treatmentForm.reset();
                renderPlannedTreatments();
                updateTreatmentSummary();
                showMessage("הטיפול נוסף לרשימת הטיפולים המתוכננים.");
            });
        }

        // עריכת טיפול מתוכנן, או סימון שלו כבוצע (עובר להיסטוריה)
        const plannedList = getElement("planned-treatments-list");
        if (plannedList) {
            plannedList.addEventListener("submit", (event) => {
                const form = event.target;
                if (!(form instanceof HTMLFormElement)) {
                    return;
                }

                const item = form.closest("[data-record-id]");
                const id = item ? item.dataset.recordId : "";

                if (form.matches(".treatment-edit-form")) {
                    event.preventDefault();
                    const date = valueFrom(form, "plannedDate");
                    const kilometer = valueFrom(form, "plannedKilometer");
                    const saved = commitData((nextData) => {
                        const treatment = nextData.plannedTreatments
                            .find((entry) => entry.id === id);
                        if (treatment) {
                            treatment.plannedDate = date;
                            treatment.plannedKilometer = kilometer;
                        }
                    });
                    if (saved) {
                        renderPlannedTreatments();
                        updateTreatmentSummary();
                        showMessage("פרטי הטיפול עודכנו.");
                    }
                    return;
                }

                if (form.matches(".treatment-completion-form")) {
                    event.preventDefault();
                    const completion = {
                        completionDate: valueFrom(form, "completionDate"),
                        completionKilometer: valueFrom(form, "completionKilometer"),
                        cost: valueFrom(form, "treatmentCost")
                    };
                    const saved = commitData((nextData) => {
                        const index = nextData.plannedTreatments
                            .findIndex((entry) => entry.id === id);
                        if (index === -1) {
                            return;
                        }
                        const [planned] = nextData.plannedTreatments.splice(index, 1);
                        nextData.completedTreatments.push({
                            ...planned,
                            ...completion,
                            type: planned.name
                        });
                    });
                    if (saved) {
                        renderPlannedTreatments();
                        renderCompletedTreatments();
                        showMessage("הטיפול הועבר להיסטוריה.");
                    }
                }
            });

            plannedList.addEventListener("click", (event) => {
                const button = event.target.closest(
                    'button[data-action="delete-planned-treatment"]'
                );
                if (!button) {
                    return;
                }
                const item = button.closest("[data-record-id]");
                if (!item) {
                    return;
                }
                const id = item.dataset.recordId;
                confirmDelete("plannedTreatments", id, "הטיפול", () => {
                    if (removeById("plannedTreatments", id)) {
                        renderPlannedTreatments();
                        renderCompletedTreatments();
                        showMessage("הטיפול המתוכנן נמחק.");
                    }
                });
            });
        }

        // מחיקת טיפול מההיסטוריה
        const completedList = getElement("completed-treatments-list");
        if (completedList) {
            completedList.addEventListener("click", (event) => {
                const button = event.target.closest(
                    'button[data-action="delete-completed-treatment"]'
                );
                if (!button) {
                    return;
                }
                const row = button.closest("[data-record-id]");
                if (!row) {
                    return;
                }
                const id = row.dataset.recordId;
                confirmDelete("completedTreatments", id, "הטיפול", () => {
                    if (removeById("completedTreatments", id)) {
                        renderCompletedTreatments();
                        showMessage("הטיפול נמחק מההיסטוריה.");
                    }
                });
            });
        }
    }

    // ממלאת את טופס עריכת הרכב בנתונים הקיימים
    function fillVehicleForm() {
        const form = getElement("vehicle-details-form");
        if (!form) {
            return;
        }
        form.elements.namedItem("make").value = data.vehicle.make || "";
        form.elements.namedItem("model").value = data.vehicle.model || "";
        form.elements.namedItem("year").value = data.vehicle.year || "";
        form.elements.namedItem("color").value = data.vehicle.color || "";
        form.elements.namedItem("licenseNumber").value =
            data.vehicle.licenseNumber || "";
        form.elements.namedItem("currentMileage").value =
            data.vehicle.currentMileage || "";
    }

    // מוסיפה שנים לרשימה הנגללת, מהשנה הנוכחית אחורה
    function populateVehicleYearOptions() {
        const yearSelect = getElement("vehicle-year-input");
        const currentYear = new Date().getFullYear();
        const yearInput = getElement("vehicle-year-edit-input");
        if (yearInput) {
            yearInput.max = String(currentYear);
        }
        if (!yearSelect || yearSelect.options.length > 1) {
            return;
        }

        for (let year = currentYear; year >= 1900; year -= 1) {
            const option = document.createElement("option");
            option.value = String(year);
            option.textContent = String(year);
            yearSelect.append(option);
        }
    }

    // הצגת תיק הרכב
    function renderVehicle() {
        const makeModel = getElement("vehicle-make-model");
        const yearSelect = getElement("vehicle-year-input");
        const license = getElement("vehicle-license-number");
        const mileage = getElement("vehicle-current-mileage");
        const color = getElement("vehicle-color");
        const owner = getElement("vehicle-owner");

        if (color) {
            color.textContent = data.vehicle.color || "לא הוזן עדיין";
        }
        if (owner) {
            const ownerDriver = myCarData.getOwner();
            owner.textContent = ownerDriver ? ownerDriver.name : "לא הוגדר";
        }
        if (makeModel) {
            makeModel.textContent = data.vehicle.make || data.vehicle.model
                ? `${data.vehicle.make || ""} ${data.vehicle.model || ""}`.trim()
                : "לא הוזן עדיין";
        }
        if (yearSelect) {
            populateVehicleYearOptions();
            yearSelect.value = data.vehicle.year || "";
        }
        if (license) {
            license.textContent = data.vehicle.licenseNumber || "לא הוזן עדיין";
        }
        if (mileage) {
            mileage.textContent = data.vehicle.currentMileage
                ? `${data.vehicle.currentMileage} ק״מ`
                : "לא הוזן עדיין";
        }
        refreshIcons();
    }

    // הצגת ההערות על הרכב
    function renderNotes() {
        const list = getElement("vehicle-notes-list");
        const template = getElement("vehicle-note-template");
        if (!list || !template) {
            return;
        }

        list.innerHTML = "";
        if (data.notes.length === 0) {
            const emptyItem = document.createElement("li");
            emptyItem.id = "empty-notes-message";
            emptyItem.textContent = "עדיין לא נוספו הערות.";
            list.append(emptyItem);
            refreshIcons();
            return;
        }

        for (const note of data.notes) {
            const item = template.content.firstElementChild.cloneNode(true);
            item.dataset.recordId = note.id;
            item.querySelector("[data-note-content]").textContent = note.content;
            item.querySelector("[data-note-related-item]").textContent =
                note.relatedItem || "—";

            const date = item.querySelector("[data-note-date]");
            date.textContent = formatDate(note.date);
            date.dateTime = note.date || "";

            const editForm = item.querySelector(".note-edit-form");
            if (editForm) {
                editForm.dataset.noteId = note.id;
                editForm.elements.namedItem("noteContent").value = note.content;
            }

            addDeleteButton(item, "delete-note", "מחיקת הערה");
            list.append(item);
        }

        refreshIcons();
    }

    // טבלת הטיפולים שהושלמו בתיק הרכב
    function renderTreatmentHistory() {
        const list = getElement("passport-treatment-history");
        const template = getElement("passport-treatment-row-template");
        if (!list || !template) {
            return;
        }

        list.innerHTML = "";
        if (data.completedTreatments.length === 0) {
            const row = document.createElement("tr");
            row.id = "empty-treatment-history";
            const cell = document.createElement("td");
            cell.colSpan = 5;
            cell.textContent = "עדיין לא נוספו טיפולים שהושלמו.";
            row.append(cell);
            list.append(row);
            refreshIcons();
            return;
        }

        for (const treatment of data.completedTreatments) {
            const row = template.content.firstElementChild.cloneNode(true);
            const date = row.querySelector("[data-completion-date]");
            date.textContent = formatDate(treatment.completionDate);
            date.dateTime = treatment.completionDate || "";
            row.querySelector("[data-treatment-name]").textContent = treatment.name;
            row.querySelector("[data-treatment-type]").textContent =
                treatment.type || treatment.name;
            row.querySelector("[data-completion-mileage]").textContent =
                treatment.completionKilometer || "לא צוין";
            row.querySelector("[data-treatment-cost]").textContent =
                formatCurrency(treatment.cost);
            list.append(row);
        }

        refreshIcons();
    }

    // טבלת המסמכים; אחרי רענון הקובץ עצמו לא זמין
    function renderDocuments() {
        const list = getElement("vehicle-documents-list");
        const template = getElement("vehicle-document-row-template");
        if (!list || !template) {
            return;
        }

        list.innerHTML = "";
        const table = getElement("vehicle-documents-table");
        const headerRow = table ? table.querySelector("thead tr") : null;
        if (headerRow && !headerRow.querySelector("[data-action-column]")) {
            const heading = document.createElement("th");
            heading.scope = "col";
            heading.dataset.actionColumn = "true";
            heading.textContent = "פעולות";
            headerRow.append(heading);
        }

        if (data.documents.length === 0) {
            const row = document.createElement("tr");
            row.id = "empty-documents-message";
            const cell = document.createElement("td");
            cell.colSpan = headerRow && headerRow.querySelector("[data-action-column]")
                ? 5
                : 4;
            cell.textContent = "עדיין לא הועלו מסמכים.";
            row.append(cell);
            list.append(row);
            refreshIcons();
            return;
        }

        for (const documentRecord of data.documents) {
            const row = template.content.firstElementChild.cloneNode(true);
            row.dataset.recordId = documentRecord.id;
            row.querySelector("[data-document-type]").textContent =
                documentTypeLabel(documentRecord.type);
            const date = row.querySelector("[data-document-date]");
            date.textContent = formatDocumentDate(documentRecord.date);
            date.dateTime = documentRecord.date || "";
            row.querySelector("[data-document-note]").textContent =
                documentRecord.note || "—";
            const preview = temporaryDocumentUrls.get(documentRecord.id);
            const description = documentDescription(
                documentRecord.type,
                documentRecord.isImage || isImageFileName(documentRecord.name)
            );
            const link = row.querySelector("[data-document-link]");
            link.setAttribute("aria-label", `פתיחת הקובץ: ${description}`);
            // הקישור נקבע למטה: זמני אם הקובץ הועלה עכשיו, אחרת הקישור השמור
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.textContent = "פתיחת הקובץ";

            if (preview) {
                link.href = preview.url;
            } else if (documentRecord.url) {
                link.href = documentRecord.url;
            } else {
                link.href = "#";
                link.setAttribute("aria-disabled", "true");
                link.addEventListener("click", (event) => {
                    event.preventDefault();
                    showMessage(
                        "הקובץ אינו זמין לאחר רענון. יש לבחור אותו מחדש כדי לפתוח אותו."
                    );
                });
            }

            const actions = document.createElement("td");
            addDeleteButton(actions, "delete-document", "מחיקת מסמך");
            row.append(actions);
            list.append(row);
        }
        refreshIcons();
    }

    // הרשאות - עריכת פרטי הרכב רק לבעל הרכב
    function applyOwnerRules() {
        const isOwner = myCarData.isCurrentDriverOwner();
        const editPanel = getElement("vehicle-edit-panel");
        const yearSelect = getElement("vehicle-year-input");
        if (editPanel) {
            editPanel.style.display = isOwner ? "block" : "none";
        }
        if (yearSelect) {
            yearSelect.disabled = !isOwner;
        }
    }

    function renderPassport() {
        renderVehicle();
        renderNotes();
        renderTreatmentHistory();
        renderDocuments();
    }

    // אירועים של דף תיק הרכב
    function installPassportEvents() {
        const editPanel = getElement("vehicle-edit-panel");
        if (editPanel) {
            const summary = editPanel.querySelector("summary");
            if (summary) {
                summary.addEventListener("click", fillVehicleForm);
            }
        }

        // עריכת פרטי הרכב: שנת הייצור לא יכולה להיות בעתיד
        const vehicleForm = getElement("vehicle-details-form");
        if (vehicleForm) {
            const yearInput = vehicleForm.elements.namedItem("year");
            if (yearInput) {
                const currentYear = new Date().getFullYear();
                yearInput.max = String(currentYear);
                const validateYear = () => {
                    yearInput.setCustomValidity(
                        Number(yearInput.value) <= currentYear
                            ? ""
                            : `שנת הייצור לא יכולה להיות מאוחרת מ-${currentYear}.`
                    );
                };
                yearInput.addEventListener("input", validateYear);
                yearInput.addEventListener("change", validateYear);
            }

            vehicleForm.addEventListener("submit", (event) => {
                event.preventDefault();
                const vehicle = {
                    make: valueFrom(vehicleForm, "make"),
                    model: valueFrom(vehicleForm, "model"),
                    year: valueFrom(vehicleForm, "year"),
                    color: valueFrom(vehicleForm, "color"),
                    licenseNumber: valueFrom(vehicleForm, "licenseNumber"),
                    currentMileage: valueFrom(vehicleForm, "currentMileage")
                };
                const currentYear = new Date().getFullYear();
                if (!vehicle.year || Number(vehicle.year) > currentYear) {
                    showMessage(`שנת הייצור חייבת להיות עד ${currentYear}.`);
                    return;
                }
                if (commitData((nextData) => {
                    nextData.vehicle = vehicle;
                })) {
                    renderVehicle();
                    showMessage("פרטי הרכב נשמרו.");
                    if (editPanel) {
                        editPanel.open = false;
                    }
                }
            });
        }

        const yearSelect = getElement("vehicle-year-input");
        if (yearSelect) {
            // שינוי שנה ישירות מהרשימה הנגללת
            yearSelect.addEventListener("change", () => {
                const year = yearSelect.value;
                if (commitData((nextData) => {
                    nextData.vehicle.year = year;
                })) {
                    const form = getElement("vehicle-details-form");
                    if (form) {
                        form.elements.namedItem("year").value = year;
                    }
                    showMessage("שנת הייצור עודכנה.");
                } else {
                    renderVehicle();
                }
            });
        }

        // הוספה, עריכה ומחיקה של הערות
        const noteForm = getElement("vehicle-note-form");
        if (noteForm) {
            noteForm.addEventListener("submit", (event) => {
                event.preventDefault();
                const note = {
                    id: createId(),
                    content: valueFrom(noteForm, "noteContent"),
                    relatedItem: "",
                    date: new Date().toISOString().slice(0, 10)
                };
                if (commitData((nextData) => nextData.notes.push(note))) {
                    noteForm.reset();
                    renderNotes();
                    showMessage("ההערה נשמרה.");
                }
            });
        }

        const notesList = getElement("vehicle-notes-list");
        if (notesList) {
            notesList.addEventListener("submit", (event) => {
                const form = event.target;
                if (!(form instanceof HTMLFormElement) ||
                    !form.matches(".note-edit-form")) {
                    return;
                }
                event.preventDefault();
                const id = form.dataset.noteId;
                const content = valueFrom(form, "noteContent");
                const saved = commitData((nextData) => {
                    const note = nextData.notes.find((entry) => entry.id === id);
                    if (note) {
                        note.content = content;
                    }
                });
                if (saved) {
                    renderNotes();
                    showMessage("ההערה עודכנה.");
                }
            });

            notesList.addEventListener("click", (event) => {
                const button = event.target.closest('button[data-action="delete-note"]');
                if (!button) {
                    return;
                }
                const item = button.closest("[data-record-id]");
                if (!item) {
                    return;
                }
                const id = item.dataset.recordId;
                confirmDelete("notes", id, "ההערה", () => {
                    if (removeById("notes", id)) {
                        renderNotes();
                        showMessage("ההערה נמחקה.");
                    }
                });
            });
        }

        // העלאת מסמך: רק תמונה או PDF
        const documentForm = getElement("document-upload-form");
        const documentType = getElement("document-type");
        const fileInput = getElement("document-file");
        if (fileInput) {
            fileInput.addEventListener("change", () => {
                const file = fileInput.files && fileInput.files[0];
                if (file) {
                    const type = documentType ? documentType.value : "";
                    showMessage(
                        `${file.name} — ${documentDescription(
                            type,
                            (file.type || "").startsWith("image/") ||
                                isImageFileName(file.name)
                        )}`
                    );
                }
            });
        }

        if (documentForm) {
            documentForm.addEventListener("submit", (event) => {
                event.preventDefault();
                const file = fileInput && fileInput.files
                    ? fileInput.files[0]
                    : null;
                if (!file) {
                    showMessage("יש לבחור קובץ לפני ההעלאה.");
                    return;
                }

                const documentRecord = {
                    id: createId(),
                    name: file.name,
                    type: valueFrom(documentForm, "documentType"),
                    date: valueFrom(documentForm, "documentDate"),
                    note: valueFrom(documentForm, "documentNote"),
                    isImage: (file.type || "").startsWith("image/") ||
                        isImageFileName(file.name)
                };
                // בדיקת סוג הקובץ
                const isPdf = file.type === "application/pdf" ||
                    /\.pdf$/i.test(file.name);
                if (!documentRecord.isImage && !isPdf) {
                    showMessage("אפשר להציג רק קובצי תמונה או PDF.");
                    return;
                }

                if (!window.URL || typeof window.URL.createObjectURL !== "function") {
                    showMessage("הדפדפן אינו תומך בתצוגה זמנית של הקובץ.");
                    return;
                }

                try {
                    temporaryDocumentUrls.set(documentRecord.id, {
                        url: window.URL.createObjectURL(file),
                        isImage: documentRecord.isImage,
                        isPdf
                    });
                } catch (error) {
                    console.error("לא ניתן ליצור תצוגה זמנית לקובץ.", error);
                    showMessage("לא ניתן להציג את הקובץ שנבחר.");
                    return;
                }

                if (commitData((nextData) => {
                    nextData.documents.push(documentRecord);
                })) {
                    documentForm.reset();
                    renderDocuments();
                    showMessage(
                        `${documentRecord.name} — ${documentDescription(
                            documentRecord.type,
                            documentRecord.isImage
                        )} נשמר.`
                    );
                } else {
                    const preview = temporaryDocumentUrls.get(documentRecord.id);
                    if (preview) {
                        window.URL.revokeObjectURL(preview.url);
                        temporaryDocumentUrls.delete(documentRecord.id);
                    }
                }
            });
        }

        const documentList = getElement("vehicle-documents-list");
        if (documentList) {
            documentList.addEventListener("click", (event) => {
                const button = event.target.closest(
                    'button[data-action="delete-document"]'
                );
                if (!button) {
                    return;
                }
                const row = button.closest("[data-record-id]");
                if (!row) {
                    return;
                }
                const id = row.dataset.recordId;
                confirmDelete("documents", id, "המסמך", () => {
                    if (removeById("documents", id)) {
                        const preview = temporaryDocumentUrls.get(id);
                        if (preview) {
                            window.URL.revokeObjectURL(preview.url);
                            temporaryDocumentUrls.delete(id);
                        }
                        renderDocuments();
                        showMessage("המסמך נמחק.");
                    }
                });
            });
        }

        // משחררים את הקישורים הזמניים כשעוזבים את הדף
        window.addEventListener("pagehide", () => {
            for (const preview of temporaryDocumentUrls.values()) {
                window.URL.revokeObjectURL(preview.url);
            }
            temporaryDocumentUrls.clear();
        });
    }

    document.addEventListener("click", (event) => {
        const closeButton = event.target.closest("[data-action='close-details']");
        if (!closeButton) {
            return;
        }
        const details = closeButton.closest("details");
        if (details) {
            details.open = false;
        }
    });

    // הפעלה לפי הדף שנטען
    if (page === "maintenance") {
        installMaintenanceEvents();
        renderMaintenance();
    } else if (page === "passport") {
        installPassportEvents();
        renderPassport();
        applyOwnerRules();
    }

    refreshIcons();
})();
