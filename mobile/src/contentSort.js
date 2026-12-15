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
