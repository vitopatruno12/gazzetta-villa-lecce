export function toIsoDate(value) {
  if (!value) return '';
  return String(value).slice(0, 10);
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

export function statusForArticle(article, map) {
  if (!article || article.type !== 'evento' || !map) return '';
  const start = toIsoDate(article.event_start);
  const end = toIsoDate(article.event_end) || start;
  if (!start) return '';
  // Solo eventi di un solo giorno: le locandine di più giorni restano invariate (come sul sito).
  if (start !== end) return '';
  return map[start] || '';
}

export function cleanEditorialText(value) {
  if (!value) return '';
  return String(value).replace(/\*\*/g, '').trim();
}
