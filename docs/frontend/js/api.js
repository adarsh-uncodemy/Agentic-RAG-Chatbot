/**
 * All backend calls live here. Pages never call fetch() directly.
 * If you open the frontend with VS Code Live Server (port 5500) the calls
 * are sent to the backend on http://localhost:3000 automatically.
 */
const API = (() => {
  const DEV_PORTS = ['5500', '5501', '5173', '8080'];
  const BASE =
    window.API_BASE ||
    (location.protocol === 'file:' || DEV_PORTS.includes(location.port) ? 'http://localhost:3000' : '');

  async function request(path, options = {}) {
    let res;
    try {
      res = await fetch(BASE + path, options);
    } catch (_) {
      throw new Error('Cannot reach the server. Make sure the backend is running (npm start).');
    }

    let data = null;
    try {
      data = await res.json();
    } catch (_) {
      /* non-JSON response */
    }
    if (!res.ok || !data || data.success === false) {
      throw new Error((data && data.error) || `Request failed (${res.status})`);
    }
    return data;
  }

  const json = (method, body) => ({
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  return {
    health: () => request('/api/health'),
    chat: (body) => request('/api/chat', json('POST', body)),
    search: (body) => request('/api/search', json('POST', body)),
    documents: () => request('/api/documents'),
    uploadDocuments: (files) => {
      const form = new FormData();
      for (const f of files) form.append('files', f);
      return request('/api/documents/upload', { method: 'POST', body: form });
    },
    deleteDocument: (id) => request(`/api/documents/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    analytics: () => request('/api/analytics'),
    resetAnalytics: () => request('/api/analytics', { method: 'DELETE' }),
  };
})();
