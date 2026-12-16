/** Ordinamento contenuti pubblici: nuovi / in programma in alto, passati sotto. */

function toTime(value) {
  if (!value) return 0;
  const t = new Date(value).getTime();
  return Number.isNaN(t) ? 0 : t;
}

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Timestamp "freschezza" pubblicazione (updated > published > created). */
export function recencyTime(article) {
  return Math.max(
    toTime(article?.updated_at),
    toTime(article?.published_at),
    toTime(article?.created_at)
  );
}

function eventEndTime(article) {
  const end = toTime(article?.event_end);
  if (end) return end;
  return toTime(article?.event_start);
}

/**
 * Eventi:
 * 1) in programma / oggi (non ancora conclusi) — prima i più appena pubblicati, poi per data evento
 * 2) passati — i più recenti prima
 * 3) senza data — per freschezza pubblicazione
 */
export function compareEventsForListing(a, b, todayMs = startOfToday()) {
  const aEnd = eventEndTime(a);
  const bEnd = eventEndTime(b);
  const aUpcoming = aEnd ? aEnd >= todayMs : false;
  const bUpcoming = bEnd ? bEnd >= todayMs : false;

  if (aUpcoming !== bUpcoming) return aUpcoming ? -1 : 1;

  if (aUpcoming && bUpcoming) {
    const byRecency = recencyTime(b) - recencyTime(a);
    if (byRecency) return byRecency;
    return toTime(a.event_start) - toTime(b.event_start);
  }

  if (aEnd || bEnd) {
    if (aEnd && bEnd) {
      const byDate = bEnd - aEnd;
      if (byDate) return byDate;
    } else if (aEnd) return -1;
    else if (bEnd) return 1;
  }

  return recencyTime(b) - recencyTime(a);
}

/** Notizie / avvisi: sempre i più nuovi in cima. */
export function compareArticlesByRecency(a, b) {
  return recencyTime(b) - recencyTime(a);
}

export function sortEventsForListing(articles) {
  return [...articles].sort((a, b) => compareEventsForListing(a, b));
}

export function sortArticlesByRecency(articles) {
  return [...articles].sort(compareArticlesByRecency);
}

const KNOWN_STATIC_VIDEO_DATES = {
  '/eventi/natale-in-villa/video-natale-in-villa.mp4': Date.parse('2026-12-05T18:00:00Z'),
  '/video/sabati-in-villa.mp4': Date.parse('2026-12-05T17:00:00Z'),
  '/video/villa-27-novembre.mp4': Date.parse('2026-11-27T18:00:00Z'),
};

function parseArr(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.filter(Boolean);
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
  } catch {
    return [];
  }
}

export function parseSidebarVideoMeta(bodyRaw) {
  const fallback = { sortMode: 'newest', titles: {}, dates: {} };
  if (!bodyRaw) return fallback;
  try {
    const parsed = typeof bodyRaw === 'string' ? JSON.parse(bodyRaw) : bodyRaw;
    if (parsed && typeof parsed === 'object') {
      return {
        sortMode:
          parsed.sortMode === 'oldest' || parsed.sortMode === 'manual' || parsed.sortMode === 'newest'
            ? parsed.sortMode
            : 'newest',
        titles:
          parsed.titles && typeof parsed.titles === 'object' && !Array.isArray(parsed.titles)
            ? parsed.titles
            : {},
        dates:
          parsed.dates && typeof parsed.dates === 'object' && !Array.isArray(parsed.dates)
            ? parsed.dates
            : {},
      };
    }
  } catch {
    /* legacy plain text */
  }
  return fallback;
}

export function sidebarVideoTimestamp(url, customDates = {}, articles = []) {
  const clean = String(url || '').trim();
  if (!clean) return 0;
  if (customDates && customDates[clean]) {
    const raw = String(customDates[clean]).trim();
    const parsed = Date.parse(/^\d{4}-\d{2}-\d{2}$/.test(raw) ? `${raw}T12:00:00Z` : raw);
    if (!Number.isNaN(parsed) && parsed > 0) return parsed;
  }
  const upMatch = clean.match(/\/uploads\/(\d{10,15})-/);
  if (upMatch) {
    const ts = Number(upMatch[1]);
    if (ts > 0) return ts;
  }
  if (KNOWN_STATIC_VIDEO_DATES[clean]) return KNOWN_STATIC_VIDEO_DATES[clean];

  const matchedEv = (articles || []).find(
    (a) =>
      a?.slug !== 'video-sidebar-home' &&
      (a?.video_url === clean || parseArr(a?.video_urls).includes(clean))
  );
  if (matchedEv) {
    const evTs = toTime(matchedEv.event_start || matchedEv.published_at || matchedEv.created_at);
    if (evTs > 0) return evTs;
  }
  return 0;
}

export function getOrderedSidebarVideoEntries(sidebarArt, articles = [], { galleryStyle = false } = {}) {
  if (!sidebarArt) return [];
  const meta = parseSidebarVideoMeta(sidebarArt.body);
  const arrUrls = parseArr(sidebarArt.video_urls);
  const mainUrl = sidebarArt.video_url ? String(sidebarArt.video_url).trim() : '';
  const unique = [
    ...new Set((mainUrl && !arrUrls.includes(mainUrl) ? [mainUrl, ...arrUrls] : arrUrls).filter(Boolean)),
  ];
  if (!unique.length) return [];

  const orderedUrls =
    meta.sortMode === 'manual' || unique.length <= 1
      ? unique
      : unique
          .map((u, idx) => ({ u, idx, ts: sidebarVideoTimestamp(u, meta.dates, articles) }))
          .sort((a, b) => {
            if (meta.sortMode === 'oldest') {
              const ta = a.ts > 0 ? a.ts : Number.MAX_SAFE_INTEGER;
              const tb = b.ts > 0 ? b.ts : Number.MAX_SAFE_INTEGER;
              if (ta !== tb) return ta - tb;
              return a.idx - b.idx;
            }
            if (b.ts !== a.ts) return b.ts - a.ts;
            return a.idx - b.idx;
          })
          .map((item) => item.u);

  return orderedUrls.map((url, idx) => {
    let title = meta.titles[url] || '';
    if (!title) {
      const matchedEv = (articles || []).find(
        (a) =>
          a?.slug !== 'video-sidebar-home' &&
          (a?.video_url === url || parseArr(a?.video_urls).includes(url))
      );
      if (matchedEv?.title) {
        title = galleryStyle
          ? String(matchedEv.title).trim()
          : String(matchedEv.title).split(/[·|—]/)[0].trim();
      }
    }
    if (!title) {
      const hasCustomOrUploadDate = Boolean(meta.dates[url] || /\/uploads\/\d{10,15}-/.test(url));
      const ts = sidebarVideoTimestamp(url, meta.dates, articles);
      if (hasCustomOrUploadDate && ts > 0) {
        const d = new Date(ts);
        if (!Number.isNaN(d.getTime())) {
          title = galleryStyle
            ? `Servizio dalla Villa · ${d.toLocaleDateString('it-IT', { day: 'numeric', month: 'long' })}`
            : `In Villa · ${d.toLocaleDateString('it-IT', { day: 'numeric', month: 'short' })}`;
        }
      }
    }
    if (!title) {
      const parts = String(url).split('/').filter(Boolean);
      const eventiIdx = parts.indexOf('eventi');
      if (eventiIdx >= 0 && parts[eventiIdx + 1]) {
        title = parts[eventiIdx + 1]
          .replace(/-/g, ' ')
          .replace(/\b\w/g, (c) => c.toUpperCase());
      } else {
        const file = (parts[parts.length - 1] || '')
          .replace(/\.[^.]+$/, '')
          .replace(/[-_]+/g, ' ')
          .trim();
        title = file
          ? file.replace(/\b\w/g, (c) => c.toUpperCase())
          : galleryStyle
            ? `Video dalla Villa Comunale · ${idx + 1}`
            : `Video ${idx + 1}`;
      }
    }
    return { url, title };
  });
}
