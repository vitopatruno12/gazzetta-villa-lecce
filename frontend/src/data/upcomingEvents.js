/**
 * Banner e striscia "I Prossimi Eventi a Breve" nella Villa Comunale di Lecce.
 * Tutti gli appuntamenti vengono letti in tempo reale dal Calendario Admin (`/api/calendar`),
 * dagli Eventi pubblicati (`/api/articles`) e dalle impostazioni Banner (`/api/calendar/upcoming-banner`).
 */

function parseLocalDay(isoDate) {
  const [y, m, d] = String(isoDate).slice(0, 10).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function toIsoLocal(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatRelativeWhen(targetIso, today = new Date()) {
  const startToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const target = parseLocalDay(targetIso);
  const diffDays = Math.round((target - startToday) / 86400000);

  if (diffDays <= 0) return { label: 'Oggi in Villa', isToday: true, diffDays: 0 };
  if (diffDays === 1) return { label: 'Domani', isToday: false, diffDays: 1 };
  if (diffDays <= 14) return { label: `Tra ${diffDays} giorni`, isToday: false, diffDays };
  return {
    label: target.toLocaleDateString('it-IT', { day: 'numeric', month: 'short' }),
    isToday: false,
    diffDays,
  };
}

export function formatFullItalianDate(isoDate) {
  const d = parseLocalDay(isoDate);
  const formatted = d.toLocaleDateString('it-IT', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function formatShortItalianDate(isoDate) {
  const d = parseLocalDay(isoDate);
  return d.toLocaleDateString('it-IT', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
  });
}

const CATEGORY_LABELS = {
  'presepe-contemporaneo': 'Presepe Contemporaneo',
  villaggio: 'Villaggio di Babbo Natale',
  yoga: 'Yoga & Benessere',
  mercatini: 'Mercatini di Natale',
  laboratori: 'Laboratori Bambini',
  musica: 'Musica Live & Concerti',
  famiglie: 'Famiglie & Natura',
};

function normTitle(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function firstArticleImage(art) {
  if (!art) return '';
  if (art.cover_url) return art.cover_url;
  if (Array.isArray(art.gallery_urls)) return art.gallery_urls[0] || '';
  try {
    const parsed = JSON.parse(art.gallery_urls || '[]');
    return Array.isArray(parsed) ? parsed[0] || '' : '';
  } catch {
    return '';
  }
}

function fallbackImageForEntry(entry) {
  const hay = `${entry?.title || ''} ${entry?.detail || ''} ${entry?.category || ''}`.toLowerCase();
  if (/villaggio|babbo natale/.test(hay)) return '/eventi/villaggio-babbo-natale/locandina.jpg';
  if (/falch|rapac/.test(hay)) return '/eventi/spettacolo-falchi/falco-pellegrino.jpg';
  if (/runcore|christmas run/.test(hay)) return '/eventi/runcore-christmas-run/locandina.png';
  if (/pony/.test(hay)) return '/eventi/passeggiata-pony/locandina-pony.png';
  if (/yoga|olist|pilates/.test(hay)) {
    return '/eventi/yoga-cristiana-vergari/locandina-holistic-yoga-walking.jpg';
  }
  if (/cartapesta|creta|legno|calza|villa lab|laborator/.test(hay)) {
    return '/eventi/villa-lab/locandina.jpg';
  }
  if (/mercatin/.test(hay)) return '/eventi/mercatini-artigianato/logo-mercatini.jpg';
  if (/the dytt/.test(hay)) return '/eventi/the-dytt/locandina.jpg';
  return '/eventi/natale-in-villa/locandina-natale-ufficiale.jpg';
}

function fallbackSlugForEntry(entry, publishedBySlug) {
  const hay = `${entry?.title || ''} ${entry?.detail || ''}`.toLowerCase();
  const candidates = [
    [/villaggio|babbo natale/, 'villaggio-di-babbo-natale'],
    [/runcore|christmas run/, 'runcore-christmas-run'],
    [/falch|rapac/, 'spettacolo-con-i-falchi'],
    [/the dytt/, 'the-dytt'],
    [/cartapesta|creta|legno|calza|villa lab/, 'laboratorio-cartapesta-e-argilla'],
    [/holistic yoga|cristiana vergari/, 'cristiana-vergari-yoga-villa-comunale'],
    [/passeggiate con i pony|^pony/, 'passeggiata-con-i-pony'],
    [/^mercatini di natale/, 'mercatini-di-natale-in-villa'],
  ];
  for (const [rx, slug] of candidates) {
    if (rx.test(hay) && publishedBySlug.has(slug)) return slug;
  }
  return '';
}

/**
 * Costruisce in tempo reale l'elenco dei prossimi eventi leggendo DIRETTAMENTE da:
 * 1) `/api/calendar` (le date attive nel Calendario Admin: se elimini una data sparisce subito anche qui)
 * 2) `/api/articles` (gli eventi pubblicati: se elimini o metti in bozza un evento sparisce subito)
 * 3) `/api/calendar/upcoming-banner` (eventuali eventi nascosti/annullati dal banner tramite Admin)
 */
export function getUpcomingVillaEvents(
  apiArticles = [],
  apiCalendars = null,
  bannerConfig = null,
  now = new Date()
) {
  if (bannerConfig && bannerConfig.enabled === false) {
    return [];
  }

  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayIso = toIsoLocal(startToday);
  const hiddenSet = new Set(Array.isArray(bannerConfig?.hiddenKeys) ? bannerConfig.hiddenKeys : []);

  const publishedEvents = (Array.isArray(apiArticles) ? apiArticles : []).filter(
    (a) =>
      a &&
      a.type === 'evento' &&
      (!a.status || a.status === 'published') &&
      a.slug !== 'video-sidebar-home' &&
      a.slug !== 'trh-this'
  );

  const publishedBySlug = new Map(publishedEvents.map((a) => [a.slug, a]));

  const matchArticleForEntry = (entry) => {
    if (entry.slug && publishedBySlug.has(entry.slug)) {
      return publishedBySlug.get(entry.slug);
    }
    const entryNorm = normTitle(entry.title);
    if (!entryNorm) return null;
    for (const art of publishedEvents) {
      if (art.slug === 'un-natale-in-villa') continue;
      const artNorm = normTitle(art.title);
      if (!artNorm) continue;
      if (
        artNorm === entryNorm ||
        (entryNorm.length >= 8 && artNorm.includes(entryNorm)) ||
        (artNorm.length >= 8 && entryNorm.includes(artNorm))
      ) {
        return art;
      }
    }
    return null;
  };

  const items = [];
  const coveredSlugs = new Set(['un-natale-in-villa']);
  const coveredNormTitlesByDate = new Set();

  const flatCalendarEntries = Array.isArray(apiCalendars)
    ? apiCalendars.flatMap((block) => (Array.isArray(block?.entries) ? block.entries : []))
    : [];

  if (flatCalendarEntries.length > 0) {
    for (const entry of flatCalendarEntries) {
      const iso = String(entry.isoDate || '').slice(0, 10);
      if (!iso || iso < todayIso) continue;

      const calKey = `cal-${entry.id}`;
      const matchedArt = matchArticleForEntry(entry);

      // Se la riga calendario puntava esplicitamente a uno slug evento che è stato ELIMINATO in Admin, salta
      if (entry.slug && !publishedBySlug.has(entry.slug)) {
        continue;
      }

      const resolvedSlug =
        matchedArt?.slug || fallbackSlugForEntry(entry, publishedBySlug) || '';

      if (
        hiddenSet.has(calKey) ||
        (resolvedSlug && hiddenSet.has(`slug:${resolvedSlug}`)) ||
        (matchedArt?.id && hiddenSet.has(`ev-${matchedArt.id}`))
      ) {
        if (matchedArt?.slug) coveredSlugs.add(matchedArt.slug);
        coveredNormTitlesByDate.add(`${iso}::${normTitle(entry.title)}`);
        continue;
      }

      if (matchedArt?.slug) coveredSlugs.add(matchedArt.slug);
      coveredNormTitlesByDate.add(`${iso}::${normTitle(entry.title)}`);

      const catLabel = CATEGORY_LABELS[entry.category] || 'Evento in Villa';
      const tag = entry.timeBadge ? `${catLabel} · ${entry.timeBadge}` : catLabel;
      const image =
        entry.poster ||
        firstArticleImage(matchedArt) ||
        fallbackImageForEntry(entry);

      items.push({
        id: calKey,
        hideKey: calKey,
        calendarEntryId: entry.id,
        articleId: matchedArt?.id || null,
        date: iso,
        originalDate: iso,
        timeBadge: entry.timeBadge || '',
        hasDedicatedEvent: Boolean(matchedArt || entry.poster || entry.timeBadge),
        title: entry.title,
        summary:
          entry.detail ||
          matchedArt?.subtitle ||
          'Appuntamento in programma nella Villa Comunale di Lecce.',
        tag,
        image,
        slug: resolvedSlug,
        to: resolvedSlug ? `/articolo/${resolvedSlug}` : '/sezione/evento#calendario',
        secondarySlug: null,
        secondaryLabel: null,
      });
    }
  }

  // Integra anche eventuali nuovi eventi pubblicati in Admin (Articoli & Eventi) con data >= oggi non ancora a calendario
  for (const art of publishedEvents) {
    if (!art.event_start || coveredSlugs.has(art.slug)) continue;
    const startIso = String(art.event_start).slice(0, 10);
    const endIso = art.event_end ? String(art.event_end).slice(0, 10) : startIso;
    if (parseLocalDay(endIso) < startToday) continue;
    const displayDate = parseLocalDay(startIso) < startToday ? todayIso : startIso;

    if (coveredNormTitlesByDate.has(`${displayDate}::${normTitle(art.title)}`)) continue;

    const evKey = `ev-${art.id}`;
    if (hiddenSet.has(evKey) || hiddenSet.has(`slug:${art.slug}`)) continue;

    items.push({
      id: evKey,
      hideKey: `slug:${art.slug}`,
      calendarEntryId: null,
      articleId: art.id,
      date: displayDate,
      originalDate: startIso,
      timeBadge: '',
      hasDedicatedEvent: true,
      title: art.title,
      summary: art.subtitle || 'Appuntamento in programma nella Villa Comunale di Lecce.',
      tag: 'Evento in Villa',
      image:
        firstArticleImage(art) || '/eventi/natale-in-villa/locandina-natale-ufficiale.jpg',
      slug: art.slug,
      to: `/articolo/${art.slug}`,
      secondarySlug: null,
      secondaryLabel: null,
    });
  }

  // Ordina per data; a parità di giorno mette in primo piano gli eventi specifici con orario/locandina
  items.sort((a, b) => {
    const byDate = a.date.localeCompare(b.date);
    if (byDate !== 0) return byDate;
    if (a.hasDedicatedEvent !== b.hasDedicatedEvent) {
      return a.hasDedicatedEvent ? -1 : 1;
    }
    return 0;
  });

  return items;
}
