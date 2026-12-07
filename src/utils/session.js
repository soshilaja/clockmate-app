// src/utils/session.js
// One place to read, write and clear the login session, and to call the API.
//
// Session shape (both employee and admin):
//   { user: { userId, name, role }, token }
// `token` is whatever the backend returns on login (e.g. a JWT). The backend
// must verify it on every protected endpoint; the frontend cannot enforce that.

const SESSION_KEY = "session";

// Set VITE_API_URL when the API lives on another origin; otherwise /api is used
// (proxied to the PHP backend by vite.config.js in dev).
const API_BASE = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");

export const getSession = () => {
  try {
    const saved = localStorage.getItem(SESSION_KEY);
    if (!saved) return null;
    const session = JSON.parse(saved);
    // Older builds saved admin sessions as { role, name } with no `user` object.
    if (!session.user && session.role) {
      return { user: { name: session.name, role: session.role }, token: session.token };
    }
    return session;
  } catch {
    localStorage.removeItem(SESSION_KEY);
    return null;
  }
};

export const getRole = (session) => session?.user?.role ?? null;

export const saveSession = ({ userId, name, role, token }) => {
  const session = { user: { userId, name, role }, token: token ?? null };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  // The storage event does not fire in the tab that made the change.
  window.dispatchEvent(new Event("storage"));
  return session;
};

export const clearSession = () => {
  localStorage.removeItem(SESSION_KEY);
  localStorage.removeItem("selectedEmployee");
  window.dispatchEvent(new Event("storage"));
};

/**
 * fetch() wrapper that sends the session token and JSON headers.
 * Paths are relative to API_BASE, e.g. apiFetch("auth/login").
 */
export const apiFetch = (path, options = {}) => {
  const session = getSession();
  const headers = { ...(options.headers || {}) };

  if (options.body && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }
  if (session?.token) {
    headers.Authorization = `Bearer ${session.token}`;
  }

  return fetch(`${API_BASE}/${path.replace(/^\//, "")}`, { ...options, headers });
};
