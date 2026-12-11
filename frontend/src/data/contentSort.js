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
