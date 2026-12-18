export const PROD_ORIGIN = 'https://www.villacomunalelecce.it';

function detectApiBaseUrl() {
  const envUrl = process.env.EXPO_PUBLIC_API_URL;
  if (envUrl && envUrl.trim()) {
    return envUrl.trim().replace(/\/+$/, '');
  }
  // Sincronizzazione diretta in tempo reale con il sito ufficiale in produzione
  return PROD_ORIGIN;
}

export const API_BASE_URL = detectApiBaseUrl();

export function resolveMediaUrl(pathOrUrl) {
  if (!pathOrUrl) return null;
  const clean = String(pathOrUrl).trim();
  if (!clean) return null;
  if (/^https?:\/\//i.test(clean)) return clean;
  const prefix = clean.startsWith('/') ? '' : '/';
  return `${API_BASE_URL}${prefix}${clean}`;
}

function withNoCacheParam(path) {
  const sep = path.includes('?') ? '&' : '?';
  return `${path}${sep}_t=${Date.now()}`;
}

async function fetchJsonWithFallback(urlPath, options = {}) {
  const primaryUrl = `${API_BASE_URL}${urlPath}`;
  try {
    const res = await fetch(primaryUrl, options);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Errore HTTP ${res.status}`);
    }
    return data;
  } catch (err) {
    // Se EXPO_PUBLIC_API_URL punta a un backend locale spento, usa automaticamente il sito live
    if (API_BASE_URL !== PROD_ORIGIN) {
      const fallbackRes = await fetch(`${PROD_ORIGIN}${urlPath}`, options);
      const fallbackData = await fallbackRes.json().catch(() => ({}));
      if (!fallbackRes.ok) {
        throw new Error(fallbackData.error || `Errore HTTP ${fallbackRes.status}`);
      }
      return fallbackData;
    }
    throw err;
  }
}

export async function apiGet(path, token = null) {
  const headers = {
    Accept: 'application/json',
    'Cache-Control': 'no-cache, no-store, must-revalidate',
    Pragma: 'no-cache',
    'ngrok-skip-browser-warning': '1',
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  return fetchJsonWithFallback(withNoCacheParam(path), {
    method: 'GET',
    headers,
    cache: 'no-store',
  });
}

export async function apiPost(path, body, token = null) {
  const headers = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    'ngrok-skip-browser-warning': '1',
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  return fetchJsonWithFallback(path, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
}

export async function apiDelete(path, token = null) {
  const headers = {
    Accept: 'application/json',
    'ngrok-skip-browser-warning': '1',
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  return fetchJsonWithFallback(path, {
    method: 'DELETE',
    headers,
  });
}

export function apiTrackAdEvent(creativeId, eventType) {
  if (!creativeId || !eventType) return Promise.resolve();
  return apiPost('/api/ads/events', {
    creative_id: creativeId,
    event_type: eventType,
  }).catch(() => {});
}

export async function fetchLecceWeather() {
  const url =
    'https://api.open-meteo.com/v1/forecast?latitude=40.352&longitude=18.172&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=Europe%2FRome&forecast_days=1';
  const res = await fetch(url);
  if (!res.ok) throw new Error('meteo');
  const data = await res.json();
  const code = data.current.weather_code;
  let label = 'Variabile';
  if (code === 0) label = 'Sereno';
  else if (code === 1) label = 'Poco nuvoloso';
  else if (code === 2) label = 'Parz. nuvoloso';
  else if (code === 3) label = 'Coperto';
  else if (code === 45 || code === 48) label = 'Nebbia';
  else if (code >= 51 && code <= 67) label = 'Pioggia';
  else if (code >= 80 && code <= 82) label = 'Rovesci';
  else if (code >= 95) label = 'Temporale';
  return {
    temp: Math.round(data.current.temperature_2m),
    min: Math.round(data.daily.temperature_2m_min[0]),
    max: Math.round(data.daily.temperature_2m_max[0]),
    label,
  };
}
