const API_BASE = '/api';

const jsonHeaders = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
};

async function parseBody(response) {
    if (response.status === 204) {
        return null;
    }
    const text = await response.text();
    if (!text) {
        return null;
    }
    return JSON.parse(text);
}

function errorMessageFromPayload(payload, fallback) {
    if (!payload || typeof payload !== 'object') {
        return fallback;
    }
    if (payload.message) {
        return payload.message;
    }
    if (typeof payload.error === 'string') {
        return payload.error;
    }
    if (payload.errors && typeof payload.errors === 'object') {
        const firstKey = Object.keys(payload.errors)[0];
        const first = firstKey ? payload.errors[firstKey] : null;
        if (Array.isArray(first) && first.length) {
            return first[0];
        }
    }
    return fallback;
}

async function handleResponse(response) {
    const payload = await parseBody(response);
    if (!response.ok) {
        const msg = errorMessageFromPayload(payload, `שגיאת שרת (${response.status})`);
        throw new Error(msg);
    }
    return payload;
}

/** רשימה (עם pagination של Laravel) — מחזיר מערך טיקטים */
function listFromPayload(payload) {
    if (!payload) {
        return [];
    }
    if (Array.isArray(payload.data)) {
        return payload.data;
    }
    if (Array.isArray(payload)) {
        return payload;
    }
    return [];
}

/** משאב יחיד מ־JsonResource */
function resourceFromPayload(payload) {
    if (payload && typeof payload === 'object' && payload.data !== undefined && !Array.isArray(payload.data)) {
        return payload.data;
    }
    return payload;
}

async function getTickets(params = {}) {
    const search = new URLSearchParams();
    if (params.sort_by) {
        search.set('sort_by', params.sort_by);
    }
    if (params.sort_direction) {
        search.set('sort_direction', params.sort_direction);
    }
    if (params.per_page != null) {
        search.set('per_page', String(params.per_page));
    }
    const qs = search.toString();
    const url =
        qs === ''
            ? `${API_BASE}/tickets`
            : `${API_BASE}/tickets?${qs}`;
    const response = await fetch(url, { headers: { Accept: 'application/json' } });
    const payload = await handleResponse(response);
    return listFromPayload(payload);
}

async function getTicket(id) {
    const response = await fetch(`${API_BASE}/tickets/${id}`, { headers: { Accept: 'application/json' } });
    const payload = await handleResponse(response);
    return resourceFromPayload(payload);
}

async function createTicket(data) {
    const response = await fetch(`${API_BASE}/tickets`, {
        method: 'POST',
        headers: jsonHeaders,
        body: JSON.stringify(data),
    });
    const payload = await handleResponse(response);
    return resourceFromPayload(payload);
}

async function updateTicket(id, data) {
    const response = await fetch(`${API_BASE}/tickets/${id}`, {
        method: 'PUT',
        headers: jsonHeaders,
        body: JSON.stringify(data),
    });
    const payload = await handleResponse(response);
    return resourceFromPayload(payload);
}

async function deleteTicket(id) {
    const response = await fetch(`${API_BASE}/tickets/${id}`, {
        method: 'DELETE',
        headers: { Accept: 'application/json' },
    });
    await handleResponse(response);
}

export { getTickets, getTicket, createTicket, updateTicket, deleteTicket };
