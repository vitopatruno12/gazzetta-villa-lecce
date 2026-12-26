export function toIsoDate(value) {
  if (!value) return '';
  return String(value).slice(0, 10);
}

export function todayIsoLocal() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function statusLabel(status) {
  if (status === 'annullato') return 'Annullato';
  if (status === 'sospeso') return 'Sospeso';
  return '';
}

export function mapDayStatusRows(rows) {
  const map = {};
  for (const row of Array.isArray(rows) ? rows : []) {
    const iso = toIsoDate(row.isoDate || row.iso_date);
    if (iso && row.status) map[iso] = row.status;
  }
  return map;
}

export function statusForDate(map, isoDate) {
  return (map && map[toIsoDate(isoDate)]) || '';
}

export function statusForArticle(article, map, todayIso = todayIsoLocal()) {
  if (!article || article.type !== 'evento' || !map) return '';
  const start = toIsoDate(article.event_start);
  const end = toIsoDate(article.event_end) || start;
  if (!start) return '';
  if (start === end) return map[start] || '';
  if (todayIso && todayIso >= start && todayIso <= end && map[todayIso]) {
    return map[todayIso];
  }
  return '';
}
