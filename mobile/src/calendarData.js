export const EVENT_CATEGORIES = [
  { id: 'tutti', label: 'Tutte', fullLabel: 'Tutte le categorie' },
  { id: 'presepe-contemporaneo', label: 'Presepe Contemporaneo', fullLabel: 'Presepe Contemporaneo · Stefania Quarta' },
  { id: 'villaggio', label: 'Villaggio Babbo Natale', fullLabel: 'Il Villaggio di Babbo Natale' },
  { id: 'yoga', label: 'Yoga & Benessere', fullLabel: 'Yoga, Pilates & Benessere' },
  { id: 'mercatini', label: 'Mercatini', fullLabel: 'Mercatini di Natale' },
  { id: 'laboratori', label: 'Laboratori', fullLabel: 'Laboratori Creativi (Villa Lab)' },
  { id: 'musica', label: 'Musica & Live', fullLabel: 'Musica Live & Concerti' },
  { id: 'famiglie', label: 'Famiglie & Natura', fullLabel: 'Famiglie, Bambini & Rapaci' },
];

export const SLUG_CATEGORIES = {
  'un-natale-in-villa': ['mercatini', 'laboratori', 'musica', 'famiglie', 'yoga', 'villaggio'],
  'stefania-quarta-casa-quarta': ['presepe-contemporaneo'],
  'cristiana-vergari-yoga-villa-comunale': ['yoga', 'famiglie'],
  'mercatini-di-natale-in-villa': ['mercatini', 'famiglie'],
  'festa-immacolata-villa-comunale': ['mercatini', 'famiglie', 'musica'],
  'villaggio-di-babbo-natale': ['villaggio', 'famiglie'],
  'laboratorio-palline-di-natale': ['laboratori', 'famiglie'],
  'laboratorio-cartapesta-e-argilla': ['laboratori', 'famiglie'],
  'passeggiata-con-i-pony': ['famiglie'],
  'spettacolo-con-i-falchi': ['famiglie'],
  'runcore-christmas-run': ['famiglie'],
  'musica-live-e-jam-session': ['musica'],
  'the-dytt': ['musica'],
  'nitecity': ['musica'],
  'metropolitan-trio-christmas': ['musica'],
  'le-circostanze': ['musica'],
  'jem-section-giardini-garibaldi': ['musica'],
};

/** @deprecated Date calendario gestite da /api/calendar (pannello admin). */
export const EVENT_CALENDARS = [];

export function inferCategoriesForArticle(articleOrSlug) {
  const slug = typeof articleOrSlug === 'string' ? articleOrSlug : articleOrSlug?.slug;
  if (slug && SLUG_CATEGORIES[slug]) return SLUG_CATEGORIES[slug];

  const hay =
    typeof articleOrSlug === 'object' && articleOrSlug
      ? `${articleOrSlug.title || ''} ${articleOrSlug.subtitle || ''} ${articleOrSlug.body || ''}`.toLowerCase()
      : String(slug || '').toLowerCase();

  const inferred = [];
  if (/presepe|quarta/.test(hay)) inferred.push('presepe-contemporaneo');
  if (/babbo natale|villaggio/.test(hay)) inferred.push('villaggio');
  if (/yoga|pilates|benessere|olist/.test(hay)) inferred.push('yoga');
  if (/mercatin|artigianat/.test(hay)) inferred.push('mercatini');
  if (/laborator|villa lab|cartapesta|argilla|bambini/.test(hay)) inferred.push('laboratori');
  if (/pony|falch|rapac|famigli|corsa|run/.test(hay)) inferred.push('famiglie');
  if (/music|concert|band|live|jam|violin|trio|dj/.test(hay)) inferred.push('musica');

  return inferred.length > 0 ? inferred : ['musica'];
}

export function matchesEventCategory(articleOrSlug, category) {
  if (!category || category === 'tutti') return true;
  const cats = inferCategoriesForArticle(articleOrSlug);
  return cats.includes(category);
}

export function entryMatchesCategory(entry, category) {
  if (!category || category === 'tutti') return true;
  if (entry.category === category) return true;
  return Array.isArray(entry.extraCategories) && entry.extraCategories.includes(category);
}

export function categoryLabelOf(id) {
  return EVENT_CATEGORIES.find((c) => c.id === id)?.label || 'Evento';
}
