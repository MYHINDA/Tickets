/**
 * ממשק סטטי ב־public/index.html — אותן פעולות עיקריות כמו ב־React:
 * סיכום, יצירה (כותרת, תיאור, סטטוס, עדיפות, שיוך), רשימה, סגירת טיקט.
 * נתיבי API יחסיים (/api) — עובדים כשהדף נטען מאותו מקור כמו השרת (פורט 8000).
 */
const API = "/api";

const STATUS_HE = { open: "פתוח", in_progress: "בביצוע", closed: "סגור" };
const PRIORITY_HE = { low: "נמוכה", medium: "בינונית", high: "גבוהה" };

function showMsg(text, ok) {
    const el = document.getElementById("msg");
    if (!text) {
        el.style.display = "none";
        el.textContent = "";
        el.className = "";
        return;
    }
    el.textContent = text;
    el.className = ok ? "ok" : "err";
    el.style.display = "block";
}

/** תשובת index מ־Laravel: { data: [...], meta, links } או מערך ישיר */
function ticketsFromApiPayload(json) {
    if (!json) {
        return [];
    }
    if (Array.isArray(json.data)) {
        return json.data;
    }
    if (Array.isArray(json)) {
        return json;
    }
    return [];
}

function updateStats(tickets) {
    const total = tickets.length;
    const open = tickets.filter((t) => t.status === "open").length;
    const progress = tickets.filter((t) => t.status === "in_progress").length;
    const closed = tickets.filter((t) => t.status === "closed").length;
    document.getElementById("stTotal").textContent = total;
    document.getElementById("stOpen").textContent = open;
    document.getElementById("stProgress").textContent = progress;
    document.getElementById("stClosed").textContent = closed;
}

document.addEventListener("DOMContentLoaded", () => {
    fetchUsers();
    fetchTickets();

    document.getElementById("btnCreate").addEventListener("click", createTicket);
});

async function fetchUsers() {
    try {
        const resp = await fetch(`${API}/users`, {
            headers: { Accept: "application/json" },
        });
        const res = await resp.json();
        const selectEl = document.getElementById("assigned_user_id");
        while (selectEl.options.length > 1) {
            selectEl.remove(1);
        }
        const users = Array.isArray(res.data) ? res.data : Array.isArray(res) ? res : [];
        users.forEach((u) => {
            const opt = document.createElement("option");
            opt.value = u.id;
            opt.textContent = `${u.name} (${u.email})`;
            selectEl.appendChild(opt);
        });
    } catch (e) {
        console.error(e);
        showMsg("לא ניתן לטעון משתמשים. ודא שהשרת רץ באותו מקור.", false);
    }
}

async function fetchTickets() {
    try {
        const response = await fetch(`${API}/tickets`, {
            headers: { Accept: "application/json" },
        });
        const result = await response.json();
        const list = ticketsFromApiPayload(result);
        updateStats(list);
        const tbody = document.getElementById("ticketsBody");
        tbody.innerHTML = "";

        if (list.length === 0) {
            tbody.innerHTML =
                '<tr><td colspan="5" style="text-align:center;color:#6b7280">אין טיקטים</td></tr>';
            return;
        }

        list.forEach((t) => {
            const tr = document.createElement("tr");
            const canClose = t.status !== "closed";
            const closeCell = canClose
                ? `<button type="button" class="small" data-close="${t.id}">סגור</button>`
                : '<span class="muted">—</span>';
            tr.innerHTML = `
                <td>${t.id}</td>
                <td>${escapeHtml(t.title)}</td>
                <td>${STATUS_HE[t.status] || t.status}</td>
                <td>${PRIORITY_HE[t.priority] || t.priority}</td>
                <td>${closeCell}</td>
            `;
            tbody.appendChild(tr);
        });

        tbody.querySelectorAll("[data-close]").forEach((btn) => {
            btn.addEventListener("click", () =>
                updateStatus(Number(btn.getAttribute("data-close")), "closed"),
            );
        });
    } catch (e) {
        console.error(e);
        showMsg("שגיאה בטעינת טיקטים.", false);
    }
}

function escapeHtml(s) {
    if (!s) {
        return "";
    }
    const div = document.createElement("div");
    div.textContent = s;
    return div.innerHTML;
}

async function createTicket() {
    const title = document.getElementById("title").value.trim();
    const description = document.getElementById("description").value.trim();
    const status = document.getElementById("status").value;
    const priority = document.getElementById("priority").value;
    const assignRaw = document.getElementById("assigned_user_id").value;

    if (!title || !description) {
        showMsg("חובה למלא כותרת ותיאור (כפי שמוגדר ב־API).", false);
        return;
    }

    if (status === "closed" && !assignRaw) {
        showMsg('לסגור טיקט בשרת נדרש משתמש משוייך. בחר משתמש או שנה סטטוס.', false);
        return;
    }

    const body = {
        title,
        description,
        status,
        priority,
        assigned_user_id: assignRaw ? Number(assignRaw) : null,
    };

    try {
        const response = await fetch(`${API}/tickets`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Accept: "application/json",
            },
            body: JSON.stringify(body),
        });

        const errJson = await response.json().catch(() => ({}));

        if (response.ok) {
            showMsg("הטיקט נשמר.", true);
            document.getElementById("title").value = "";
            document.getElementById("description").value = "";
            document.getElementById("status").value = "open";
            document.getElementById("priority").value = "medium";
            document.getElementById("assigned_user_id").value = "";
            fetchTickets();
        } else {
            const msg =
                errJson.message ||
                (errJson.error && String(errJson.error)) ||
                `שגיאה ${response.status}`;
            showMsg(msg, false);
        }
    } catch (error) {
        console.error(error);
        showMsg("שגיאת רשת / CORS. פתח את הדף דרך אותו שרת כמו ה־API (למשל קישור מ־Laravel ל־/index.html).", false);
    }
}

async function updateStatus(ticketId, newStatus) {
    try {
        const response = await fetch(`${API}/tickets/${ticketId}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                Accept: "application/json",
            },
            body: JSON.stringify({ status: newStatus }),
        });

        const errJson = await response.json().catch(() => ({}));

        if (response.ok) {
            showMsg("הסטטוס עודכן.", true);
            fetchTickets();
        } else {
            const msg =
                errJson.message ||
                (errJson.error && String(errJson.error)) ||
                "עדכון נכשל (למשל: לא ניתן לסגור בלי משתמש משוייך).";
            showMsg(msg, false);
        }
    } catch (error) {
        console.error(error);
        showMsg("שגיאה בחיבור לשרת.", false);
    }
}
