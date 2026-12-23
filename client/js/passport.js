// passport.js - דף תיק הרכב: פרטי הרכב, הערות, מסמכים והיסטוריית טיפולים. הנתונים נשמרים בשרת

// מי שלא התחבר מועבר לדף ההתחברות
const user = requireLogin();

// הנתונים כפי שהגיעו מהשרת
let car = null;
let notes = [];
let documents = [];
let completedTreatments = [];

// קישורים זמניים לקבצים שהועלו בביקור הנוכחי (הקובץ עצמו לא נשמר בשרת, ולכן נעלם ברענון)
// המפתח הוא מזהה המסמך והערך הוא הקישור הזמני
let temporaryDocumentUrls = {};

const monthNames = ["ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני",
    "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר"];

const imageEndings = [".avif", ".bmp", ".gif", ".jpg", ".jpeg", ".png", ".svg", ".webp"];

// האם שם הקובץ נגמר בסיומת של תמונה
function isImageFileName(fileName) {
    const name = (fileName || "").toLowerCase();
    for (const ending of imageEndings) {
        if (name.endsWith(ending)) {
            return true;
        }
    }
    return false;
}

// שם סוג המסמך בעברית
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

// תיאור קצר של הקובץ, למשל "תמונה של ביטוח"
function documentDescription(type, isImage) {
    let descriptionType = "מסמך";
    if (isImage) {
        descriptionType = "תמונה";
    }
    return descriptionType + " של " + documentTypeLabel(type);
}

// תאריך מסמך בתצוגה ארוכה, למשל "5 במרץ 2026"
function formatDocumentDate(value) {
    if (!value) {
        return "לא צוין";
    }

    const parts = value.split("-");
    if (parts.length != 3) {
        return value;
    }
    return Number(parts[2]) + " ב" + monthNames[Number(parts[1]) - 1] + " " + parts[0];
}

// טעינת פרטי הרכב, ההערות, המסמכים והיסטוריית הטיפולים. בסוף נקראת onLoaded
function loadData(onLoaded) {
    callServer("GET", "/car?userId=" + user.id, null, function (ok, data) {
        if (!ok) {
            showMessage(data.error);
            return;
        }
        car = data;

        callServer("GET", "/notes?userId=" + user.id, null, function (ok, data) {
            if (!ok) {
                showMessage(data.error);
                return;
            }
            notes = data;

            callServer("GET", "/documents?userId=" + user.id, null, function (ok, data) {
                if (!ok) {
                    showMessage(data.error);
                    return;
                }
                documents = data;

                callServer("GET", "/treatments?userId=" + user.id, null, function (ok, data) {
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
    callServer(method, url, body, function (ok, data) {
        if (!ok) {
            showMessage(data.error);
            return;
        }
        loadData(function () {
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
    askToDelete(kind, title, function () {
        sendChange("DELETE", path + "/" + id + "?userId=" + user.id, null, successMessage, onDeleted);
    });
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
    // אם הרשימה כבר מלאה, לא מוסיפים שוב
    if (!yearSelect || yearSelect.options.length > 1) {
        return;
    }

    for (let year = currentYear; year >= 1900; year--) {
        const option = document.createElement("option");
        option.value = String(year);
        option.textContent = String(year);
        yearSelect.appendChild(option);
    }
}

// הצגת פרטי הרכב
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
        if (car.make || car.model) {
            makeModel.textContent = ((car.make || "") + " " + (car.model || "")).trim();
        } else {
            makeModel.textContent = "לא הוזן עדיין";
        }
    }
    if (yearSelect) {
        populateVehicleYearOptions();
        yearSelect.value = car.year || "";
    }
    if (license) {
        license.textContent = car.licenseNumber || "לא הוזן עדיין";
    }
    if (mileage) {
        mileage.textContent = car.currentMileage + " ק״מ";
    }
    refreshIcons();
}

// הצגת ההערות על הרכב. לכל הערה יש טופס עריכה וכפתור מחיקה
function renderNotes() {
    const list = getElement("vehicle-notes-list");
    const template = getElement("vehicle-note-template");
    if (!list || !template) {
        return;
    }

    list.innerHTML = "";
    if (notes.length == 0) {
        const emptyItem = document.createElement("li");
        emptyItem.id = "empty-notes-message";
        emptyItem.textContent = "עדיין לא נוספו הערות.";
        list.appendChild(emptyItem);
        refreshIcons();
        return;
    }

    for (const note of notes) {
        // העתק של התבנית (template) מה-HTML
        const item = template.content.firstElementChild.cloneNode(true);
        item.querySelector("[data-note-content]").textContent = note.content;

        // השורה "קשורה ל" מוצגת רק להערה שיש לה פריט קשור
        const relatedItem = item.querySelector("[data-note-related-item]");
        if (note.relatedItem) {
            relatedItem.textContent = note.relatedItem;
        } else {
            relatedItem.parentNode.remove();
        }

        const date = item.querySelector("[data-note-date]");
        date.textContent = formatDate(note.date);
        date.dateTime = note.date || "";

        // עריכת תוכן ההערה
        const editForm = item.querySelector(".note-edit-form");
        editForm.elements.namedItem("noteContent").value = note.content;
        editForm.addEventListener("submit", function (event) {
            event.preventDefault();
            const body = { userId: user.id, content: valueFrom(editForm, "noteContent") };
            sendChange("PUT", "/notes/" + note.id, body, "ההערה עודכנה.");
        });

        const deleteButton = addDeleteButton(item, "delete-note", "מחיקת הערה");
        deleteButton.addEventListener("click", function () {
            confirmDelete(note.content, "ההערה", "/notes", note.id, "ההערה נמחקה.");
        });

        list.appendChild(item);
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
    if (completedTreatments.length == 0) {
        const row = document.createElement("tr");
        row.id = "empty-treatment-history";
        const cell = document.createElement("td");
        cell.colSpan = 5;
        cell.textContent = "עדיין לא נוספו טיפולים שהושלמו.";
        row.appendChild(cell);
        list.appendChild(row);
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
        row.querySelector("[data-completion-mileage]").textContent = treatment.completionKilometer || "לא צוין";
        // העלות שמורה באגורות, ומוצגת בשקלים
        row.querySelector("[data-treatment-cost]").textContent = formatCurrency(treatment.costCents / 100);
        list.appendChild(row);
    }

    refreshIcons();
}

// קישור "פתיחת הקובץ" של מסמך. מסמך שהועלה עכשיו נפתח מהקישור הזמני, ומסמך הדגמה מהכתובת השמורה
function setupDocumentLink(link, documentRecord) {
    const preview = temporaryDocumentUrls[documentRecord.id];
    const description = documentDescription(documentRecord.type, documentRecord.isImage);
    link.setAttribute("aria-label", "פתיחת הקובץ: " + description);
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "פתיחת הקובץ";

    if (preview) {
        link.href = preview;
    } else if (documentRecord.url) {
        link.href = documentRecord.url;
    } else {
        // אין קובץ לפתוח: הקישור רק מציג הודעה
        link.href = "#";
        link.setAttribute("aria-disabled", "true");
        link.addEventListener("click", function (event) {
            event.preventDefault();
            showMessage("הקובץ אינו זמין לאחר רענון. יש לבחור אותו מחדש כדי לפתוח אותו.");
        });
    }
}

// מוחקת מסמך אחרי אישור, ומשחררת את הקישור הזמני שלו אם היה
function deleteDocument(documentRecord) {
    // בחלונית מוצגת ההערה של המסמך, ואם אין - שם הקובץ
    const title = documentRecord.note || documentRecord.name;
    confirmDelete(title, "המסמך", "/documents", documentRecord.id, "המסמך נמחק.", function () {
        const url = temporaryDocumentUrls[documentRecord.id];
        if (url != undefined) {
            window.URL.revokeObjectURL(url);
            delete temporaryDocumentUrls[documentRecord.id];
        }
    });
}

// טבלת המסמכים
function renderDocuments() {
    const list = getElement("vehicle-documents-list");
    const template = getElement("vehicle-document-row-template");
    if (!list || !template) {
        return;
    }

    list.innerHTML = "";

    // עמודת "פעולות" בכותרת הטבלה (בשביל כפתור המחיקה)
    const table = getElement("vehicle-documents-table");
    let headerRow = null;
    if (table) {
        headerRow = table.querySelector("thead tr");
    }
    if (headerRow && !headerRow.querySelector("[data-action-column]")) {
        const heading = document.createElement("th");
        heading.scope = "col";
        heading.setAttribute("data-action-column", "true");
        heading.textContent = "פעולות";
        headerRow.appendChild(heading);
    }

    if (documents.length == 0) {
        const row = document.createElement("tr");
        row.id = "empty-documents-message";
        const cell = document.createElement("td");
        cell.colSpan = 5;
        cell.textContent = "עדיין לא הועלו מסמכים.";
        row.appendChild(cell);
        list.appendChild(row);
        refreshIcons();
        return;
    }

    for (const documentRecord of documents) {
        const row = template.content.firstElementChild.cloneNode(true);
        row.querySelector("[data-document-type]").textContent = documentTypeLabel(documentRecord.type);
        const date = row.querySelector("[data-document-date]");
        date.textContent = formatDocumentDate(documentRecord.date);
        date.dateTime = documentRecord.date || "";
        row.querySelector("[data-document-note]").textContent = documentRecord.note || "—";
        setupDocumentLink(row.querySelector("[data-document-link]"), documentRecord);

        const actions = document.createElement("td");
        const deleteButton = addDeleteButton(actions, "delete-document", "מחיקת מסמך");
        deleteButton.addEventListener("click", function () {
            deleteDocument(documentRecord);
        });
        row.appendChild(actions);
        list.appendChild(row);
    }
    refreshIcons();
}

// רק בעל הרכב יכול לערוך את פרטי הרכב (השרת בודק את זה גם)
function applyOwnerRules() {
    const isOwner = car.ownerId == user.id;
    const editPanel = getElement("vehicle-edit-panel");
    const yearSelect = getElement("vehicle-year-input");
    if (editPanel) {
        if (isOwner) {
            editPanel.style.display = "block";
        } else {
            editPanel.style.display = "none";
        }
    }
    if (yearSelect) {
        yearSelect.disabled = !isOwner;
    }
}

// הצגת כל חלקי תיק הרכב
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

    // הודעת שגיאה של הדפדפן אם השנה מאוחרת מהשנה הנוכחית
    function validateYear() {
        if (Number(yearInput.value) <= currentYear) {
            yearInput.setCustomValidity("");
        } else {
            yearInput.setCustomValidity("שנת הייצור לא יכולה להיות מאוחרת מ-" + currentYear + ".");
        }
    }
    yearInput.addEventListener("input", validateYear);
    yearInput.addEventListener("change", validateYear);

    vehicleForm.addEventListener("submit", function (event) {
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
        sendChange("PUT", "/car", body, "פרטי הרכב נשמרו.", function () {
            editPanel.open = false;
        });
    });

    // שינוי שנה ישירות מהרשימה הנגללת
    const yearSelect = getElement("vehicle-year-input");
    yearSelect.addEventListener("change", function () {
        const body = currentVehicleBody();
        body.year = yearSelect.value;
        callServer("PUT", "/car", body, function (ok, data) {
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

// טופס הוספת הערה
function installNoteForm() {
    const noteForm = getElement("vehicle-note-form");
    noteForm.addEventListener("submit", function (event) {
        event.preventDefault();
        const body = { userId: user.id, content: valueFrom(noteForm, "noteContent") };
        sendChange("POST", "/notes", body, "ההערה נשמרה.", function () {
            noteForm.reset();
        });
    });
}

// אירועים של תיק הרכב: מסמכים. נשמרים בשרת רק פרטי המסמך, והקובץ עצמו מוצג עד הרענון
function installDocumentEvents() {
    const documentForm = getElement("document-upload-form");
    const documentType = getElement("document-type");
    const fileInput = getElement("document-file");

    // הודעה כשבוחרים קובץ
    fileInput.addEventListener("change", function () {
        const file = fileInput.files && fileInput.files[0];
        if (file) {
            const isImage = (file.type || "").startsWith("image/") || isImageFileName(file.name);
            showMessage(file.name + " — " + documentDescription(documentType.value, isImage));
        }
    });

    documentForm.addEventListener("submit", function (event) {
        event.preventDefault();
        let file = null;
        if (fileInput.files) {
            file = fileInput.files[0];
        }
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
        sendChange("POST", "/documents", body, file.name + " נשמר.", function (saved) {
            temporaryDocumentUrls[saved.id] = window.URL.createObjectURL(file);
            documentForm.reset();
            renderDocuments();
        });
    });

    // משחררים את הקישורים הזמניים כשעוזבים את הדף
    window.addEventListener("pagehide", function () {
        for (const id in temporaryDocumentUrls) {
            window.URL.revokeObjectURL(temporaryDocumentUrls[id]);
        }
        temporaryDocumentUrls = {};
    });
}

// טוענים נתונים רק אם יש משתמש מחובר (אחרת הדף כבר עובר לדף ההתחברות)
if (user != null) {
    installVehicleEvents();
    installNoteForm();
    installDocumentEvents();
    loadData(function () {
        renderPassport();
        refreshIcons();
    });
}
