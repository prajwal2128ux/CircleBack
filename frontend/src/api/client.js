
const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');
const BACKEND_ORIGIN = API_BASE.startsWith('http') ? API_BASE.replace(/\/api$/, '') : '';

export function resolveMediaUrl(url) {
  if (!url) return '';
  if (url.startsWith('/uploads/') && BACKEND_ORIGIN) {
    return `${BACKEND_ORIGIN}${url}`;
  }
  return url;
}

export async function apiRequest(
  endpoint,
  { method = 'GET', body, isFormData = false } = {}
) {
  const token = localStorage.getItem('circleback_token');
  const headers = {};

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  if (!isFormData && body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${API_BASE}${endpoint}`, {
    method,
    headers,
    body:
      body === undefined
        ? undefined
        : isFormData
          ? body
          : JSON.stringify(body),
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.message || `Request failed (${res.status})`);
  }

  return data;
}
