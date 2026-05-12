import React, { useCallback, useEffect, useMemo, useState } from "react";
import * as api from "./utils/api";
import { STATUS_OPTIONS, PRIORITY_OPTIONS } from "./utils/constants";

/* ——— עוזרים ——— */

function Flash({ type, message, onClose }) {
    if (!message) {
        return null;
    }
    const styles =
        type === "success"
            ? "bg-green-100 text-green-900"
            : "bg-red-100 text-red-900";
    return (
        <div
            className={`${styles} p-3 rounded-md mb-4 flex justify-between items-center gap-2`}
        >
            <span>{message}</span>
            {onClose && (
                <button
                    type="button"
                    className="text-sm underline shrink-0"
                    onClick={onClose}
                >
                    סגור
                </button>
            )}
        </div>
    );
}

function Spinner({ label = "טוען..." }) {
    return (
        <div className="flex justify-center items-center min-h-[20vh] text-gray-600">
            {label}
        </div>
    );
}

function Nav() {
    return (
        <header className="bg-gray-800 text-white shadow mb-4">
            <div className="container mx-auto px-4 py-3">
                <strong className="ms-4">מערכת טיקטים</strong>
            </div>
        </header>
    );
}

function badgePill(label, colorClass) {
    return (
        <span
            className={`inline-block px-2 py-0.5 rounded text-sm text-white ${colorClass}`}
        >
            {label}
        </span>
    );
}

/** כותרת עמודה הניתנת למיון — שולחת לשרת sort_by / sort_direction */
function SortTh({ column, label, sortBy, sortDir, onSort }) {
    const active = sortBy === column;
    const arrow = active ? (sortDir === "asc" ? " ▲" : " ▼") : "";
    return (
        <th
            role="columnheader"
            className="text-start p-2 cursor-pointer select-none hover:bg-gray-200"
            onClick={() => onSort(column)}
            title="מיון לפי עמודה"
        >
            {label}
            <span className="text-gray-500 font-normal">{arrow}</span>
        </th>
    );
}

function useTickets(sortBy, sortDir) {
    const [tickets, setTickets] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await api.getTickets({
                sort_by: sortBy,
                sort_direction: sortDir,
                per_page: 200,
            });
            setTickets(data);
        } catch (e) {
            setError(e instanceof Error ? e.message : String(e));
        } finally {
            setLoading(false);
        }
    }, [sortBy, sortDir]);

    useEffect(() => {
        load();
    }, [load]);

    const remove = async (id) => {
        try {
            await api.deleteTicket(id);
            setTickets((prev) => prev.filter((t) => t.id !== id));
        } catch (e) {
            setError(e instanceof Error ? e.message : String(e));
            throw e;
        }
    };

    return { tickets, loading, error, reload: load, remove };
}

/** פרטי טיקט — נטען לפי מזהה */
function TicketDetailPanel({ id, onClose, onEdit, onDeleted }) {
    const [ticket, setTicket] = useState(null);
    const [loading, setLoading] = useState(true);
    const [flash, setFlash] = useState({ type: "", message: "" });

    useEffect(() => {
        let cancel = false;
        (async () => {
            setLoading(true);
            try {
                const data = await api.getTicket(id);
                if (!cancel) {
                    setTicket(data);
                }
            } catch {
                if (!cancel) {
                    setFlash({ type: "error", message: "לא ניתן לטעון טיקט." });
                    setTicket(null);
                }
            } finally {
                if (!cancel) {
                    setLoading(false);
                }
            }
        })();
        return () => {
            cancel = true;
        };
    }, [id]);

    const handleDelete = async () => {
        if (!confirm("למחוק את הטיקט?")) {
            return;
        }
        try {
            await api.deleteTicket(id);
            onDeleted();
        } catch {
            setFlash({ type: "error", message: "מחיקה נכשלה." });
        }
    };

    if (loading) {
        return <Spinner label="טוען פרטים…" />;
    }
    if (!ticket) {
        return (
            <div className="mb-6">
                <Flash
                    type="error"
                    message={flash.message || "טיקט לא נמצא"}
                    onClose={onClose}
                />
            </div>
        );
    }

    return (
        <div className="max-w-3xl mx-auto mb-6 bg-white rounded-lg shadow p-6 space-y-4">
            {flash.message && (
                <Flash
                    type={flash.type}
                    message={flash.message}
                    onClose={() => setFlash({ type: "", message: "" })}
                />
            )}
            <div className="flex justify-between items-start">
                <div>
                    <h2 className="text-xl font-bold">{ticket.title}</h2>
                    <p className="text-gray-500 text-sm">
                        #{ticket.id} ·{" "}
                        {new Date(ticket.created_at).toLocaleDateString("he-IL")}
                    </p>
                </div>
                <button
                    type="button"
                    className="text-blue-600"
                    onClick={onClose}
                >
                    סגור →
                </button>
            </div>
            <div className="flex flex-wrap gap-4">
                <div>
                    <div className="text-xs font-bold text-gray-500">סטטוס</div>
                    {STATUS_OPTIONS[ticket.status] &&
                        badgePill(
                            STATUS_OPTIONS[ticket.status].label,
                            STATUS_OPTIONS[ticket.status].color,
                        )}
                </div>
                <div>
                    <div className="text-xs font-bold text-gray-500">עדיפות</div>
                    {PRIORITY_OPTIONS[ticket.priority] &&
                        badgePill(
                            PRIORITY_OPTIONS[ticket.priority].label,
                            PRIORITY_OPTIONS[ticket.priority].color,
                        )}
                </div>
            </div>
            <div>
                <div className="text-xs font-bold text-gray-500 mb-1">תיאור</div>
                <p className="text-gray-800 whitespace-pre-wrap bg-gray-50 p-3 rounded text-sm">
                    {ticket.description}
                </p>
            </div>
            {ticket.assigned_user_name && (
                <div>
                    <div className="text-xs font-bold text-gray-500">משוייך ל</div>
                    <div>{ticket.assigned_user_name}</div>
                </div>
            )}
            <div className="flex gap-3 pt-4 border-t flex-wrap">
                <button
                    type="button"
                    className="bg-blue-600 text-white px-4 py-2 rounded text-sm"
                    onClick={() => onEdit(id)}
                >
                    עריכה
                </button>
                <button
                    type="button"
                    className="bg-red-600 text-white px-4 py-2 rounded text-sm"
                    onClick={handleDelete}
                >
                    מחיקה
                </button>
            </div>
        </div>
    );
}

/** עריכה — טוען טיקט ומציג טופס */
function TicketEditPanel({ id, onSaved, onCancel }) {
    const [ticket, setTicket] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let cancel = false;
        (async () => {
            try {
                const data = await api.getTicket(id);
                if (!cancel) {
                    setTicket(data);
                }
            } catch {
                if (!cancel) {
                    setTicket(null);
                }
            } finally {
                if (!cancel) {
                    setLoading(false);
                }
            }
        })();
        return () => {
            cancel = true;
        };
    }, [id]);

    if (loading) {
        return <Spinner label="טוען לעריכה…" />;
    }
    if (!ticket) {
        return (
            <Flash
                type="error"
                message="טיקט לא נמצא"
                onClose={onCancel}
            />
        );
    }

    return (
        <div className="mb-6">
            <h2 className="text-lg font-bold mb-3 text-center">עריכת טיקט #{id}</h2>
            <TicketForm
                key={id}
                ticket={ticket}
                onSubmit={async (data) => {
                    await api.updateTicket(id, data);
                    await onSaved();
                }}
                onCancel={onCancel}
            />
        </div>
    );
}

function TicketForm({ ticket = null, onSubmit, onCancel }) {
    const [formData, setFormData] = useState({
        title: "",
        description: "",
        status: "open",
        priority: "medium",
        assigned_user_id: null,
    });
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);
    const [formFlash, setFormFlash] = useState({ type: "", message: "" });
    const [users, setUsers] = useState([]);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const r = await fetch("/api/users", {
                    headers: { Accept: "application/json" },
                });
                if (!r.ok) {
                    return;
                }
                const data = await r.json();
                const list = Array.isArray(data) ? data : data?.data ?? [];
                if (!cancelled) {
                    setUsers(list);
                }
            } catch {
                /* */
            }
        })();
        return () => {
            cancelled = true;
        };
    }, []);

    useEffect(() => {
        if (ticket) {
            setFormData({
                title: ticket.title ?? "",
                description: ticket.description ?? "",
                status: ticket.status ?? "open",
                priority: ticket.priority ?? "medium",
                assigned_user_id: ticket.assigned_user_id ?? null,
            });
        }
    }, [ticket]);

    const validate = () => {
        const e = {};
        if (!formData.title.trim()) {
            e.title = "חובה כותרת";
        }
        if (!formData.description.trim()) {
            e.description = "חובה תיאור";
        }
        if (
            formData.status === "closed" &&
            (formData.assigned_user_id == null || formData.assigned_user_id === "")
        ) {
            e.assigned_user_id = "לסגירה חובה לשייך משתמש.";
        }
        return e;
    };

    const handleChange = (ev) => {
        const { name, value } = ev.target;
        if (name === "assigned_user_id") {
            setFormData((p) => ({
                ...p,
                assigned_user_id: value === "" ? null : Number(value),
            }));
        } else {
            setFormData((p) => ({ ...p, [name]: value }));
        }
        if (errors[name]) {
            setErrors((prev) => ({ ...prev, [name]: null }));
        }
    };

    const handleSubmit = async (ev) => {
        ev.preventDefault();
        const v = validate();
        if (Object.keys(v).length) {
            setErrors(v);
            return;
        }
        setLoading(true);
        setFormFlash({ type: "", message: "" });
        const payload = {
            title: formData.title.trim(),
            description: formData.description.trim(),
            status: formData.status,
            priority: formData.priority,
            assigned_user_id: formData.assigned_user_id,
        };
        try {
            await onSubmit(payload);
        } catch (err) {
            setFormFlash({
                type: "error",
                message:
                    err instanceof Error ? err.message : "שגיאה בשמירת הטיקט.",
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <form
            onSubmit={handleSubmit}
            className="bg-white p-6 rounded-lg shadow max-w-xl mx-auto space-y-4 mb-6"
        >
            {formFlash.message && (
                <Flash
                    type={formFlash.type}
                    message={formFlash.message}
                    onClose={() => setFormFlash({ type: "", message: "" })}
                />
            )}
            <div>
                <label className="block font-medium mb-1">כותרת</label>
                <input
                    name="title"
                    value={formData.title}
                    onChange={handleChange}
                    className={`w-full border rounded px-3 py-2 ${errors.title ? "border-red-500" : ""}`}
                />
                {errors.title && (
                    <p className="text-red-600 text-sm mt-1">{errors.title}</p>
                )}
            </div>
            <div>
                <label className="block font-medium mb-1">תיאור</label>
                <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    rows={5}
                    className={`w-full border rounded px-3 py-2 ${errors.description ? "border-red-500" : ""}`}
                />
                {errors.description && (
                    <p className="text-red-600 text-sm mt-1">
                        {errors.description}
                    </p>
                )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                    <label className="block font-medium mb-1">סטטוס</label>
                    <select
                        name="status"
                        value={formData.status}
                        onChange={handleChange}
                        className="w-full border rounded px-3 py-2"
                    >
                        {Object.entries(STATUS_OPTIONS).map(([k, o]) => (
                            <option key={k} value={k}>
                                {o.label}
                            </option>
                        ))}
                    </select>
                </div>
                <div>
                    <label className="block font-medium mb-1">עדיפות</label>
                    <select
                        name="priority"
                        value={formData.priority}
                        onChange={handleChange}
                        className="w-full border rounded px-3 py-2"
                    >
                        {Object.entries(PRIORITY_OPTIONS).map(([k, o]) => (
                            <option key={k} value={k}>
                                {o.label}
                            </option>
                        ))}
                    </select>
                </div>
            </div>
            <div>
                <label className="block font-medium mb-1">משתמש משוייך</label>
                <select
                    name="assigned_user_id"
                    value={formData.assigned_user_id ?? ""}
                    onChange={handleChange}
                    className={`w-full border rounded px-3 py-2 ${errors.assigned_user_id ? "border-red-500" : ""}`}
                >
                    <option value="">לא משויך</option>
                    {users.map((u) => (
                        <option key={u.id} value={u.id}>
                            {u.name}
                        </option>
                    ))}
                </select>
                {errors.assigned_user_id && (
                    <p className="text-red-600 text-sm mt-1">
                        {errors.assigned_user_id}
                    </p>
                )}
            </div>
            <div className="flex gap-2 pt-2">
                <button
                    type="submit"
                    disabled={loading}
                    className="bg-blue-600 text-white px-4 py-2 rounded disabled:opacity-50"
                >
                    {loading ? "שומר…" : "שמור"}
                </button>
                <button
                    type="button"
                    onClick={onCancel}
                    className="bg-gray-200 px-4 py-2 rounded"
                >
                    ביטול
                </button>
            </div>
        </form>
    );
}

/** דף יחיד: כרטיסים → יצירה → (פאנל) → טבלה */
function TicketsHub() {
    const [sortBy, setSortBy] = useState("created_at");
    const [sortDir, setSortDir] = useState("desc");
    const { tickets, loading, error, reload, remove } = useTickets(
        sortBy,
        sortDir,
    );
    const [q, setQ] = useState("");
    /** panel: null | 'create' | { t:'detail', id } | { t:'edit', id } */
    const [panel, setPanel] = useState(null);

    const toggleSort = (column) => {
        if (sortBy === column) {
            setSortDir((d) => (d === "asc" ? "desc" : "asc"));
        } else {
            setSortBy(column);
            setSortDir("asc");
        }
    };

    const stats = useMemo(() => {
        return {
            total: tickets.length,
            open: tickets.filter((t) => t.status === "open").length,
            in_progress: tickets.filter((t) => t.status === "in_progress").length,
            closed: tickets.filter((t) => t.status === "closed").length,
        };
    }, [tickets]);

    const rows = useMemo(() => {
        const needle = q.trim().toLowerCase();
        if (!needle) {
            return tickets;
        }
        return tickets.filter((t) =>
            (t.title || "").toLowerCase().includes(needle),
        );
    }, [tickets, q]);

    const closePanel = () => setPanel(null);

    const openDetail = (id) => setPanel({ t: "detail", id });

    const openEdit = (id) => setPanel({ t: "edit", id });

    const afterMutation = async () => {
        await reload();
        closePanel();
    };

    const onDeleteRow = async (id) => {
        if (!confirm("למחוק טיקט זה?")) {
            return;
        }
        try {
            await remove(id);
            if (panel?.t === "detail" && panel.id === id) {
                closePanel();
            }
            if (panel?.t === "edit" && panel.id === id) {
                closePanel();
            }
        } catch {
            /* remove כבר קבע error ב־hook */
        }
    };

    const showCreate = panel === "create";

    return (
        <div>
            {loading && tickets.length === 0 ? (
                <Spinner />
            ) : (
                <>
                    {error && <Flash type="error" message={error} />}

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                        {[
                            ["סה״כ", stats.total, "bg-slate-600"],
                            ["פתוחים", stats.open, "bg-green-600"],
                            ["בביצוע", stats.in_progress, "bg-amber-600"],
                            ["סגורים", stats.closed, "bg-gray-500"],
                        ].map(([title, n, bg]) => (
                            <div key={title} className={`${bg} text-white p-4 rounded-lg`}>
                                <div className="text-sm opacity-90">{title}</div>
                                <div className="text-2xl font-bold">{n}</div>
                            </div>
                        ))}
                    </div>

                    <div className="flex flex-wrap gap-2 items-center mb-4">
                        <button
                            type="button"
                            onClick={() =>
                                setPanel((p) => (p === "create" ? null : "create"))
                            }
                            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded font-medium"
                        >
                            {showCreate ? "בטל יצירה" : "טיקט חדש +"}
                        </button>
                    </div>

                    {showCreate && (
                        <div className="mb-6">
                            <h2 className="text-lg font-bold mb-2 text-center">
                                יצירת טיקט
                            </h2>
                            <TicketForm
                                key="create"
                                onSubmit={async (data) => {
                                    await api.createTicket(data);
                                    await reload();
                                    closePanel();
                                }}
                                onCancel={closePanel}
                            />
                        </div>
                    )}

                    {panel?.t === "detail" && (
                        <TicketDetailPanel
                            id={panel.id}
                            onClose={closePanel}
                            onEdit={(ticketId) => openEdit(ticketId)}
                            onDeleted={afterMutation}
                        />
                    )}

                    {panel?.t === "edit" && (
                        <TicketEditPanel
                            id={panel.id}
                            onSaved={afterMutation}
                            onCancel={closePanel}
                        />
                    )}

                    <div className="mb-4 flex flex-wrap gap-2 items-center">
                        <input
                            type="search"
                            placeholder="חיפוש בכותרת…"
                            value={q}
                            onChange={(e) => setQ(e.target.value)}
                            className="border rounded px-3 py-2 max-w-md flex-1 min-w-[12rem] bg-white"
                        />
                        <span className="text-sm text-gray-500">
                            {rows.length} תוצאות
                        </span>
                    </div>

                    <div className="bg-white rounded-lg shadow overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-gray-100 border-b">
                                <tr>
                                    <SortTh
                                        column="id"
                                        label="#"
                                        sortBy={sortBy}
                                        sortDir={sortDir}
                                        onSort={toggleSort}
                                    />
                                    <SortTh
                                        column="title"
                                        label="כותרת"
                                        sortBy={sortBy}
                                        sortDir={sortDir}
                                        onSort={toggleSort}
                                    />
                                    <SortTh
                                        column="status"
                                        label="סטטוס"
                                        sortBy={sortBy}
                                        sortDir={sortDir}
                                        onSort={toggleSort}
                                    />
                                    <SortTh
                                        column="priority"
                                        label="עדיפות"
                                        sortBy={sortBy}
                                        sortDir={sortDir}
                                        onSort={toggleSort}
                                    />
                                    <th className="text-start p-2">פעולות</th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((ticket) => (
                                    <tr
                                        key={ticket.id}
                                        className="border-b hover:bg-gray-50"
                                    >
                                        <td className="p-2">{ticket.id}</td>
                                        <td className="p-2">{ticket.title}</td>
                                        <td className="p-2">
                                            {STATUS_OPTIONS[ticket.status] &&
                                                badgePill(
                                                    STATUS_OPTIONS[ticket.status]
                                                        .label,
                                                    STATUS_OPTIONS[ticket.status]
                                                        .color,
                                                )}
                                        </td>
                                        <td className="p-2">
                                            {PRIORITY_OPTIONS[ticket.priority] &&
                                                badgePill(
                                                    PRIORITY_OPTIONS[
                                                        ticket.priority
                                                    ].label,
                                                    PRIORITY_OPTIONS[
                                                        ticket.priority
                                                    ].color,
                                                )}
                                        </td>
                                        <td className="p-2 flex flex-wrap gap-1">
                                            <button
                                                type="button"
                                                className="text-blue-600 underline"
                                                onClick={() => openDetail(ticket.id)}
                                            >
                                                צפייה
                                            </button>
                                            <button
                                                type="button"
                                                className="text-amber-700 underline"
                                                onClick={() => openEdit(ticket.id)}
                                            >
                                                עריכה
                                            </button>
                                            <button
                                                type="button"
                                                className="text-red-600 underline"
                                                onClick={() =>
                                                    onDeleteRow(ticket.id)
                                                }
                                            >
                                                מחק
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {rows.length === 0 && (
                            <p className="p-6 text-gray-500 text-center">
                                אין טיקטים להצגה.
                            </p>
                        )}
                    </div>
                </>
            )}
        </div>
    );
}

export default function App() {
    return (
        <div className="min-h-screen bg-gray-100">
            <Nav />
            <main className="container mx-auto px-4 pb-10">
                <TicketsHub />
            </main>
        </div>
    );
}
