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

const CALENDAR_ARTICLE_SLUGS = new Set(['un-natale-in-villa']);

const UMBRELLA_CATEGORY_BY_SLUG = {
  'mercatini-di-natale-in-villa': 'mercatini',
  'villaggio-di-babbo-natale': 'villaggio',
};

function eachIsoDateInclusive(start, end) {
  const dates = [];
  const cursor = new Date(`${start}T12:00:00`);
  const last = new Date(`${end}T12:00:00`);
  if (Number.isNaN(cursor.getTime()) || Number.isNaN(last.getTime())) return dates;
  while (cursor <= last) {
    const y = cursor.getFullYear();
    const m = String(cursor.getMonth() + 1).padStart(2, '0');
    const d = String(cursor.getDate()).padStart(2, '0');
    dates.push(`${y}-${m}-${d}`);
    cursor.setDate(cursor.getDate() + 1);
  }
  return dates;
}

export function flattenCalendarEntries(periodsOrEntries) {
  const rows = Array.isArray(periodsOrEntries) ? periodsOrEntries : [];
  if (rows.some((row) => Array.isArray(row?.entries))) {
    return rows.flatMap((period) => (Array.isArray(period.entries) ? period.entries : []));
  }
  return rows;
}

function entryHasCategory(entry, category) {
  if (!entry || !category) return false;
  if (entry.category === category) return true;
  return Array.isArray(entry.extraCategories) && entry.extraCategories.includes(category);
}

export function occurrenceDatesForArticle(article, calendarEntries) {
  const dates = new Set();
  if (!article) return dates;

  const start = toIsoDate(article.event_start);
  const end = toIsoDate(article.event_end) || start;
  const entries = flattenCalendarEntries(calendarEntries);
  const umbrellaCategory = UMBRELLA_CATEGORY_BY_SLUG[article.slug] || '';
  let matchedCalendar = false;

  for (const entry of entries) {
    const iso = toIsoDate(entry.isoDate || entry.iso_date);
    if (!iso) continue;
    if (entry.slug && entry.slug === article.slug) {
      dates.add(iso);
      matchedCalendar = true;
      continue;
    }
    if (umbrellaCategory && entryHasCategory(entry, umbrellaCategory)) {
      dates.add(iso);
      matchedCalendar = true;
    }
  }

  if (start && (!end || start === end)) dates.add(start);

  if (!matchedCalendar && start && end && start !== end) {
    for (const iso of eachIsoDateInclusive(start, end)) dates.add(iso);
  }

  return dates;
}

export function statusDatesForArticle(article, map, calendarEntries) {
  if (!article || article.type !== 'evento' || !map) return [];
  if (CALENDAR_ARTICLE_SLUGS.has(article.slug)) return [];
  const dates = occurrenceDatesForArticle(article, calendarEntries);
  return [...dates]
    .filter((iso) => map[iso])
    .sort()
    .map((iso) => ({ isoDate: iso, status: map[iso] }));
}

export function statusForArticle(article, map, calendarEntries) {
  const rows = statusDatesForArticle(article, map, calendarEntries);
  if (rows.some((row) => row.status === 'annullato')) return 'annullato';
  if (rows.some((row) => row.status === 'sospeso')) return 'sospeso';
  return '';
}
