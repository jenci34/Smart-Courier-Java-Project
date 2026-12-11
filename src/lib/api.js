
const configuredApiBase =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

const normalizedApiBase = configuredApiBase
  .trim()
  .replace(/\/+$/, '')
  .replace(/\/api$/i, '');

export const API = `${normalizedApiBase}/api`;

const SESSION_KEY = 'jenxAccount';

export function getSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
  } catch {
    return null;
  }
}

export function setSession(session) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

export async function api(
  path,
  { method = 'GET', body, form, raw = false } = {}
) {
  const headers = {};
  const session = getSession();

  if (session?.token) {
    headers.Authorization = `Bearer ${session.token}`;
  }

  let payload;

  if (form) {
    payload = form;
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  const endpoint = `${API}/${String(path).replace(/^\/+/, '')}`;

  let response;

  try {
    response = await fetch(endpoint, {
      method,
      headers,
      body: payload,
    });
  } catch (error) {
    console.error('JENX API error:', endpoint, error);

    throw new Error(
      `Cannot connect to JENX backend (${endpoint}). Check backend status and CORS settings.`
    );
  }

  if (raw) {
    if (!response.ok) {
      throw new Error(`File request failed (${response.status}).`);
    }

    return response;
  }

  const responseText = await response.text();

  let data = null;

  try {
    data = responseText ? JSON.parse(responseText) : null;
  } catch {
    data = responseText;
  }

  if (!response.ok) {
    const message =
      typeof data === 'object' && data !== null
        ? data.message || data.error
        : data;

    throw new Error(
      message || `Request failed (${response.status}).`
    );
  }

  return data;
}

export async function fileUrl(path) {
  const response = await api(path, { raw: true });
  const blob = await response.blob();

  return URL.createObjectURL(blob);
}
