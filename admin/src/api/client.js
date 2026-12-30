const TOKEN_KEY = 'testata_admin_token';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

async function request(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(path, { cache: 'no-store', ...options, headers });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Errore ${res.status}`);
  return data;
}

const MAX_UPLOAD_BYTES = 150 * 1024 * 1024;
const UPLOAD_TIMEOUT_MS = 10 * 60 * 1000;

/**
 * Upload file con progresso e timeout (XHR: più affidabile di fetch per MP4 grandi).
 */
export function uploadFile(file, { onProgress } = {}) {
  if (!file) return Promise.reject(new Error('File mancante'));
  if (file.size > MAX_UPLOAD_BYTES) {
    const mb = Math.round(file.size / (1024 * 1024));
    return Promise.reject(
      new Error(`File troppo grande (${mb} MB). Massimo consentito: 150 MB.`)
    );
  }

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const fd = new FormData();
    fd.append('file', file);

    xhr.open('POST', '/api/media/upload');
    const token = getToken();
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.timeout = UPLOAD_TIMEOUT_MS;

    xhr.upload.onprogress = (ev) => {
      if (!ev.lengthComputable || typeof onProgress !== 'function') return;
      onProgress(Math.min(100, Math.round((ev.loaded / ev.total) * 100)));
    };

    xhr.onload = () => {
      if (typeof onProgress === 'function') onProgress(100);
      let data = {};
      const raw = String(xhr.responseText || '');
      try {
        data = JSON.parse(raw || '{}');
      } catch {
        data = {};
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        if (!data.url) {
          reject(new Error('Upload riuscito ma il server non ha restituito l’URL del file.'));
          return;
        }
        resolve(data);
        return;
      }
      if (xhr.status === 413) {
        reject(
          new Error(
            'File troppo grande per il server. Comprimi il video in MP4 H.264 sotto i 100–150 MB.'
          )
        );
        return;
      }
      if (xhr.status === 401) {
        reject(new Error('Sessione scaduta: esci e rientra nell’admin, poi riprova l’upload.'));
        return;
      }
      if (xhr.status === 403) {
        reject(
          new Error(
            'Upload rifiutato (403) verso il 90%: di solito Nginx/HTTP2 o ModSecurity bloccano i video grandi. Rilancia deploy/fix-https-villa.sh oppure riprova con MP4 più leggero; se continua, esci e rientra dall’admin.'
          )
        );
        return;
      }
      const hint =
        data.error ||
        (raw.includes('Request Entity Too Large')
          ? 'File troppo grande per Nginx'
          : raw.replace(/<[^>]+>/g, ' ').trim().slice(0, 160));
      reject(new Error(hint || `Errore upload ${xhr.status}`));
    };

    xhr.onerror = () =>
      reject(new Error('Connessione interrotta durante l’upload. Riprova (rete o timeout server).'));
    xhr.ontimeout = () =>
      reject(
        new Error(
          'Upload troppo lento (timeout 10 min). Usa un MP4 più leggero (H.264, sotto ~80–100 MB).'
        )
      );
    xhr.onabort = () => reject(new Error('Upload annullato'));

    xhr.send(fd);
  });
}

export function uploadLogoFile(file, { shape = 'circle', onProgress } = {}) {
  if (!file) return Promise.reject(new Error('File mancante'));

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const fd = new FormData();
    fd.append('file', file);
    if (shape) fd.append('shape', shape);

    xhr.open('POST', '/api/site-logo/upload');
    const token = getToken();
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.timeout = 2 * 60 * 1000;

    xhr.upload.onprogress = (ev) => {
      if (!ev.lengthComputable || typeof onProgress !== 'function') return;
      onProgress(Math.min(100, Math.round((ev.loaded / ev.total) * 100)));
    };

    xhr.onload = () => {
      if (typeof onProgress === 'function') onProgress(100);
      let data = {};
      try {
        data = JSON.parse(xhr.responseText || '{}');
      } catch {
        data = {};
      }
      if (xhr.status >= 200 && xhr.status < 300 && data.logoUrl) {
        resolve(data);
        return;
      }
      if (xhr.status === 401) {
        reject(new Error('Sessione scaduta: esci e rientra nell’admin, poi riprova.'));
        return;
      }
      reject(new Error(data.error || `Errore caricamento logo (${xhr.status})`));
    };

    xhr.onerror = () => reject(new Error('Connessione interrotta durante il caricamento del logo.'));
    xhr.ontimeout = () => reject(new Error('Timeout caricamento logo.'));
    xhr.send(fd);
  });
}

export const api = {
  get: (path) => request(path),
  post: (path, body) =>
    request(path, {
      method: 'POST',
      body: body instanceof FormData ? body : JSON.stringify(body),
    }),
  put: (path, body) =>
    request(path, { method: 'PUT', body: JSON.stringify(body) }),
  patch: (path, body) =>
    request(path, { method: 'PATCH', body: JSON.stringify(body) }),
  del: (path) => request(path, { method: 'DELETE' }),
  uploadFile,
  uploadLogoFile,
};
