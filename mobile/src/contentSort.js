/**
 * Costanti condivise, ordinamento editoriale (identico al sito web) e utility contenuti.
 */

export const NATALE_SLUG = 'un-natale-in-villa';
export const SIDEBAR_VIDEOS_SLUG = 'video-sidebar-home';
export const PROJECT_ARTICLE_SLUG = 'nuovo-volto-villa-comunale-lecce';

export const CONTACT_EMAIL = 'info@villacomunalelecce.it';
export const PRIVACY_POLICY_URL = 'https://www.iubenda.com/privacy-policy/97911711';
export const COOKIE_POLICY_URL = 'https://www.iubenda.com/privacy-policy/97911711/cookie-policy';

export const STAFF_CONTACTS = [
  {
    id: 'cristiana',
    area: 'Yoga',
    name: 'Cristiana',
    phone: '3488577048',
    display: '348 8577048',
  },
  {
    id: 'corrado',
    area: 'Per i Pony',
    name: 'Corrado',
    phone: '3271759561',
    display: '327 1759561',
  },
  {
    id: 'betty',
    area: 'Lab. Creativi',
    name: 'Betty',
    phone: '3286178251',
    display: '328 6178251',
  },
  {
    id: 'marianna',
    area: 'Mercatini',
    name: 'Marianna',
    phone: '3334132582',
    display: '333 4132582',
  },
];

export const SOCIALS = [
  {
    id: 'instagram',
    name: 'Instagram',
    href: 'https://www.instagram.com/villacomunalelecce/',
  },
  {
    id: 'facebook',
    name: 'Facebook',
    href: 'https://www.facebook.com/profile.php?id=61597149980236',
  },
  {
    id: 'tiktok',
    name: 'TikTok',
    href: 'https://www.tiktok.com/@villacomunalelecce',
  },
  {
    id: 'youtube',
    name: 'YouTube',
    href: 'https://www.youtube.com/@villacomunalelecce',
  },
  {
    id: 'x',
    name: 'X',
    href: 'https://x.com/',
  },
];

const HIDDEN_TECHNICAL_SLUGS = new Set([SIDEBAR_VIDEOS_SLUG, 'trh-this']);

export function isPublicArticle(article) {
  if (!article || !article.slug) return false;
  return !HIDDEN_TECHNICAL_SLUGS.has(article.slug);
}

export function parseJsonArray(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.filter(Boolean);
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
  } catch {
    return [];
  }
}

export function firstArticleImage(article) {
  if (!article) return null;
  if (article.cover_url) return article.cover_url;
  const gallery = parseJsonArray(article.gallery_urls);
  return gallery[0] || null;
}

export function allArticleVideos(article) {
  if (!article) return [];
  return [...new Set([article.video_url, ...parseJsonArray(article.video_urls)].filter(Boolean))];
}

export function articleTypeLabel(type) {
  if (type === 'notizia') return 'Comunicato';
  if (type === 'avviso') return 'Avviso';
  if (type === 'evento') return 'Evento';
  return type || 'Articolo';
}

export function todayIsoRome() {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Europe/Rome',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date());
    const y = parts.find((p) => p.type === 'year')?.value;
    const m = parts.find((p) => p.type === 'month')?.value;
    const d = parts.find((p) => p.type === 'day')?.value;
    if (y && m && d) return `${y}-${m}-${d}`;
  } catch {
    // fallback locale
  }
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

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

export function sortEventsForListing(articles) {
  return [...articles].sort((a, b) => compareEventsForListing(a, b));
}

export function sortArticlesByRecency(articles) {
  return [...articles].sort((a, b) => recencyTime(b) - recencyTime(a));
}

const KNOWN_STATIC_VIDEO_DATES = {
  '/eventi/natale-in-villa/video-natale-in-villa.mp4': Date.parse('2026-12-05T18:00:00Z'),
  '/video/sabati-in-villa.mp4': Date.parse('2026-12-05T17:00:00Z'),
  '/video/villa-27-novembre.mp4': Date.parse('2026-11-27T18:00:00Z'),
};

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
      a?.slug !== SIDEBAR_VIDEOS_SLUG &&
      (a?.video_url === clean || parseJsonArray(a?.video_urls).includes(clean))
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
  const arrUrls = parseJsonArray(sidebarArt.video_urls);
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
          a?.slug !== SIDEBAR_VIDEOS_SLUG &&
          (a?.video_url === url || parseJsonArray(a?.video_urls).includes(url))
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
            ? `Video dalla Villa ${idx + 1}`
            : `Video ${idx + 1}`;
      }
    }
    return { url, title };
  });
}
