// passport.js - דף תיק הרכב: פרטי הרכב, הערות, מסמכים והיסטוריית טיפולים. הנתונים נשמרים בשרת
(() => {
    "use strict";

    // מי שלא התחבר מועבר לדף ההתחברות
    const user = requireLogin();
    if (user == null) {
        return;
    }

    // הנתונים כפי שהגיעו מהשרת
    let car = null;
    let notes = [];
    let documents = [];
    let completedTreatments = [];

    // קישורים זמניים לקבצים שהועלו בביקור הנוכחי (הקובץ עצמו לא נשמר בשרת, ולכן נעלם ברענון)
    const temporaryDocumentUrls = new Map();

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

    // טעינת פרטי הרכב, ההערות, המסמכים והיסטוריית הטיפולים. בסוף נקראת onLoaded
    function loadData(onLoaded) {
        callServer("GET", "/car?userId=" + user.id, null, (ok, data) => {
            if (!ok) {
                showMessage(data.error);
                return;
            }
            car = data;

            callServer("GET", "/notes?userId=" + user.id, null, (ok, data) => {
                if (!ok) {
                    showMessage(data.error);
                    return;
                }
                notes = data;

                callServer("GET", "/documents?userId=" + user.id, null, (ok, data) => {
                    if (!ok) {
                        showMessage(data.error);
                        return;
                    }
                    documents = data;

                    callServer("GET", "/treatments?userId=" + user.id, null, (ok, data) => {
                        if (!ok) {
                            showMessage(data.error);
                            return;
                        }
                        completedTreatments = data.completed;
                        onLoaded();
                    });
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
                renderPassport();
                showMessage(successMessage);
                if (onSaved) {
                    onSaved(data);
                }
            });
        });
    }

    // מחיקה אחרי אישור בחלונית
    function confirmDelete(title, kind, path, id, successMessage, onDeleted) {
        askToDelete(kind, title, () => {
            sendChange("DELETE", path + "/" + id + "?userId=" + user.id, null, successMessage, onDeleted);
        });
    }

    // מזהה הרשומה שהכפתור נמצא בתוכה
    function recordIdOf(element) {
        const item = element.closest("[data-record-id]");
        return item ? item.dataset.recordId : "";
    }

    // ממלאת את טופס עריכת הרכב בנתונים הקיימים
    function fillVehicleForm() {
        const form = getElement("vehicle-details-form");
        if (!form) {
            return;
        }
        form.elements.namedItem("make").value = car.make || "";
        form.elements.namedItem("model").value = car.model || "";
        form.elements.namedItem("year").value = car.year || "";
        form.elements.namedItem("color").value = car.color || "";
        form.elements.namedItem("licenseNumber").value = car.licenseNumber || "";
        form.elements.namedItem("currentMileage").value = car.currentMileage;
    }

    // פרטי הרכב כפי שהם עכשיו, כדי לשלוח לשרת עם שינוי של שדה אחד
    function currentVehicleBody() {
        return {
            userId: user.id,
            make: car.make,
            model: car.model,
            year: car.year,
            color: car.color,
            licenseNumber: car.licenseNumber,
            currentMileage: car.currentMileage
        };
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
            color.textContent = car.color || "לא הוזן עדיין";
        }
        if (owner) {
            owner.textContent = car.ownerName || "לא הוגדר";
        }
        if (makeModel) {
            makeModel.textContent = car.make || car.model
                ? `${car.make || ""} ${car.model || ""}`.trim()
                : "לא הוזן עדיין";
        }
        if (yearSelect) {
            populateVehicleYearOptions();
            yearSelect.value = car.year || "";
        }
        if (license) {
            license.textContent = car.licenseNumber || "לא הוזן עדיין";
        }
        if (mileage) {
            mileage.textContent = `${car.currentMileage} ק״מ`;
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
        if (notes.length === 0) {
            const emptyItem = document.createElement("li");
            emptyItem.id = "empty-notes-message";
            emptyItem.textContent = "עדיין לא נוספו הערות.";
            list.append(emptyItem);
            refreshIcons();
            return;
        }

        for (const note of notes) {
            const item = template.content.firstElementChild.cloneNode(true);
            item.dataset.recordId = note.id;
            item.querySelector("[data-note-content]").textContent = note.content;
            // השורה "קשורה ל" מוצגת רק להערה שיש לה פריט קשור
            const relatedItem = item.querySelector("[data-note-related-item]");
            if (note.relatedItem) {
                relatedItem.textContent = note.relatedItem;
            } else {
                relatedItem.parentElement.remove();
            }

            const date = item.querySelector("[data-note-date]");
            date.textContent = formatDate(note.date);
            date.dateTime = note.date || "";

            const editForm = item.querySelector(".note-edit-form");
            if (editForm) {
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
        if (completedTreatments.length === 0) {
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

        for (const treatment of completedTreatments) {
            const row = template.content.firstElementChild.cloneNode(true);
            const date = row.querySelector("[data-completion-date]");
            date.textContent = formatDate(treatment.completionDate);
            date.dateTime = treatment.completionDate || "";
            row.querySelector("[data-treatment-name]").textContent = treatment.name;
            row.querySelector("[data-treatment-type]").textContent = treatment.name;
            row.querySelector("[data-completion-mileage]").textContent =
                treatment.completionKilometer || "לא צוין";
            row.querySelector("[data-treatment-cost]").textContent =
                formatCurrency(treatment.costCents / 100);
            list.append(row);
        }

        refreshIcons();
    }

    // טבלת המסמכים. מסמך שהועלה עכשיו נפתח מהקישור הזמני, ומסמך הדגמה מהכתובת השמורה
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

        if (documents.length === 0) {
            const row = document.createElement("tr");
            row.id = "empty-documents-message";
            const cell = document.createElement("td");
            cell.colSpan = 5;
            cell.textContent = "עדיין לא הועלו מסמכים.";
            row.append(cell);
            list.append(row);
            refreshIcons();
            return;
        }

        for (const documentRecord of documents) {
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
            const description = documentDescription(documentRecord.type, documentRecord.isImage);
            const link = row.querySelector("[data-document-link]");
            link.setAttribute("aria-label", `פתיחת הקובץ: ${description}`);
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.textContent = "פתיחת הקובץ";

            if (preview) {
                link.href = preview;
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

    // רק בעל הרכב יכול לערוך את פרטי הרכב (השרת בודק את זה גם)
    function applyOwnerRules() {
        const isOwner = car.ownerId == user.id;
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
        applyOwnerRules();
    }

    // אירועים של תיק הרכב: פרטי הרכב
    function installVehicleEvents() {
        const editPanel = getElement("vehicle-edit-panel");
        editPanel.querySelector("summary").addEventListener("click", fillVehicleForm);

        // עריכת פרטי הרכב: שנת הייצור לא יכולה להיות בעתיד (השרת בודק את זה גם)
        const vehicleForm = getElement("vehicle-details-form");
        const yearInput = vehicleForm.elements.namedItem("year");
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

        vehicleForm.addEventListener("submit", (event) => {
            event.preventDefault();
            const body = {
                userId: user.id,
                make: valueFrom(vehicleForm, "make"),
                model: valueFrom(vehicleForm, "model"),
                year: valueFrom(vehicleForm, "year"),
                color: valueFrom(vehicleForm, "color"),
                licenseNumber: valueFrom(vehicleForm, "licenseNumber"),
                currentMileage: valueFrom(vehicleForm, "currentMileage")
            };
            sendChange("PUT", "/car", body, "פרטי הרכב נשמרו.", () => {
                editPanel.open = false;
            });
        });

        // שינוי שנה ישירות מהרשימה הנגללת
        const yearSelect = getElement("vehicle-year-input");
        yearSelect.addEventListener("change", () => {
            const body = currentVehicleBody();
            body.year = yearSelect.value;
            callServer("PUT", "/car", body, (ok, data) => {
                if (ok) {
                    car.year = yearSelect.value;
                    showMessage("שנת הייצור עודכנה.");
                } else {
                    showMessage(data.error);
                    renderVehicle();
                }
            });
        });
    }

    // אירועים של תיק הרכב: הערות
    function installNoteEvents() {
        const noteForm = getElement("vehicle-note-form");
        noteForm.addEventListener("submit", (event) => {
            event.preventDefault();
            const body = { userId: user.id, content: valueFrom(noteForm, "noteContent") };
            sendChange("POST", "/notes", body, "ההערה נשמרה.", () => noteForm.reset());
        });

        const notesList = getElement("vehicle-notes-list");
        notesList.addEventListener("submit", (event) => {
            const form = event.target;
            if (!form.matches(".note-edit-form")) {
                return;
            }
            event.preventDefault();
            const body = { userId: user.id, content: valueFrom(form, "noteContent") };
            sendChange("PUT", "/notes/" + recordIdOf(form), body, "ההערה עודכנה.");
        });

        notesList.addEventListener("click", (event) => {
            const button = event.target.closest('button[data-action="delete-note"]');
            if (button) {
                const id = recordIdOf(button);
                const note = notes.find((entry) => entry.id == id);
                confirmDelete(note ? note.content : "", "ההערה", "/notes", id, "ההערה נמחקה.");
            }
        });
    }

    // אירועים של תיק הרכב: מסמכים. נשמרים בשרת רק פרטי המסמך, והקובץ עצמו מוצג עד הרענון
    function installDocumentEvents() {
        const documentForm = getElement("document-upload-form");
        const documentType = getElement("document-type");
        const fileInput = getElement("document-file");

        // הודעה כשבוחרים קובץ
        fileInput.addEventListener("change", () => {
            const file = fileInput.files && fileInput.files[0];
            if (file) {
                const isImage = (file.type || "").startsWith("image/") || isImageFileName(file.name);
                showMessage(`${file.name} — ${documentDescription(documentType.value, isImage)}`);
            }
        });

        documentForm.addEventListener("submit", (event) => {
            event.preventDefault();
            const file = fileInput.files ? fileInput.files[0] : null;
            if (!file) {
                showMessage("יש לבחור קובץ לפני ההעלאה.");
                return;
            }

            const body = {
                userId: user.id,
                name: file.name,
                type: valueFrom(documentForm, "documentType"),
                date: valueFrom(documentForm, "documentDate"),
                note: valueFrom(documentForm, "documentNote")
            };
            // אחרי שהשרת שמר, מחברים למסמך החדש קישור זמני לקובץ שנבחר
            sendChange("POST", "/documents", body, `${file.name} נשמר.`, (saved) => {
                temporaryDocumentUrls.set(saved.id, window.URL.createObjectURL(file));
                documentForm.reset();
                renderDocuments();
            });
        });

        getElement("vehicle-documents-list").addEventListener("click", (event) => {
            const button = event.target.closest('button[data-action="delete-document"]');
            if (button) {
                const id = recordIdOf(button);
                const record = documents.find((entry) => entry.id == id);
                confirmDelete(record ? record.note || record.name : "", "המסמך", "/documents", id, "המסמך נמחק.", () => {
                    if (temporaryDocumentUrls.has(Number(id))) {
                        window.URL.revokeObjectURL(temporaryDocumentUrls.get(Number(id)));
                        temporaryDocumentUrls.delete(Number(id));
                    }
                });
            }
        });

        // משחררים את הקישורים הזמניים כשעוזבים את הדף
        window.addEventListener("pagehide", () => {
            for (const url of temporaryDocumentUrls.values()) {
                window.URL.revokeObjectURL(url);
            }
            temporaryDocumentUrls.clear();
        });
    }

    installVehicleEvents();
    installNoteEvents();
    installDocumentEvents();
    loadData(() => {
        renderPassport();
        refreshIcons();
    });
})();
