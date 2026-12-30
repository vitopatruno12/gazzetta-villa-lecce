export const EVENT_CATEGORIES = [
  { id: 'tutti', label: 'Tutte le categorie', shortLabel: 'Tutti gli eventi' },
  { id: 'presepe-contemporaneo', label: 'Presepe Contemporaneo', shortLabel: 'Presepe Contemporaneo' },
  { id: 'sport-e-crescita', label: 'Sport e Crescita', shortLabel: 'Sport e Crescita' },
  { id: 'villaggio', label: 'Il Villaggio di Babbo Natale', shortLabel: 'Villaggio di Babbo Natale' },
  { id: 'yoga', label: 'Yoga, Pilates & Benessere', shortLabel: 'Yoga & Benessere' },
  { id: 'mercatini', label: 'Mercatini di Natale', shortLabel: 'Mercatini' },
  { id: 'laboratori', label: 'Laboratori Creativi', shortLabel: 'Laboratori' },
  { id: 'musica', label: 'Musica Live & Concerti', shortLabel: 'Musica & Live' },
  { id: 'famiglie', label: 'Famiglie, Bambini & Natura', shortLabel: 'Famiglie & Natura' },
];

export const SLUG_CATEGORIES = {
  'un-natale-in-villa': ['mercatini', 'laboratori', 'musica', 'famiglie', 'yoga', 'villaggio'],
  'stefania-quarta-casa-quarta': ['presepe-contemporaneo'],
  'cristiana-vergari-yoga-villa-comunale': ['yoga', 'famiglie'],
  'simona-quarta-elevation-coach': ['sport-e-crescita'],
  'elevation-coach-mxpyf80q': ['sport-e-crescita'],
  'la-prossima-mossa-e-tua-my5nayry': ['sport-e-crescita'],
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
  'disco-piazza-live-mxpxourg': ['musica'],
  'live-violin-speciale-natale-mxoj0bhj': ['musica'],
  'flamingo-and-rockets-band-mxk3zenr': ['musica'],
  'live-violino-speciale-natale-con-antonio-bellucci-mxiqp76g': ['musica'],
  'jem-section-giardini-garibaldi': ['musica'],
};

export const FEATURED_DROPDOWN_EVENTS = [
  {
    slug: 'laboratorio-palline-di-natale',
    label: 'Laboratorio di Palline di Natale per Bambini',
    when: '9 dicembre · ore 16:00',
  },
  {
    slug: 'villaggio-di-babbo-natale',
    label: 'Il Villaggio di Babbo Natale',
    when: '23–27 dicembre',
  },
  {
    slug: 'stefania-quarta-casa-quarta',
    label: 'Presepe Contemporaneo · Stefania Quarta (Casa Quarta)',
    when: 'Natale in Villa',
  },
  {
    slug: 'cristiana-vergari-yoga-villa-comunale',
    label: 'Yoga, Pilates & Yoga Bambini · Cristiana Vergari',
    when: 'Tutti i venerdì',
  },
  {
    slug: 'simona-quarta-elevation-coach',
    label: 'Simona Quarta · Elevation™ Coach (Sport & Leadership)',
    when: 'Sport & Crescita',
  },
  {
    slug: 'villa-lab-laboratori-bambini',
    toSlug: 'laboratorio-cartapesta-e-argilla',
    label: 'Villa Lab · Cartapesta, Terracotta e Creta',
    when: 'Dicembre – Gennaio',
  },
  {
    slug: 'mercatini-artigianato-salentino',
    toSlug: 'mercatini-di-natale-in-villa',
    label: 'Mercatini dell’Artigianato Salentino · Diciottesimomeridiano',
    when: 'Dicembre – 6 Gennaio',
  },
  {
    slug: 'un-natale-in-villa',
    label: 'Natale in Villa · Il programma generale',
    when: 'Dic 2026 – Gen 2027',
  },
  {
    slug: 'spettacolo-con-i-falchi',
    label: 'Rapaci in Villa · Yuna Lucky Owl',
    when: '11 e 24 dic · 1 gen',
  },
  {
    slug: 'runcore-christmas-run',
    label: 'RUNCORE Give More · Christmas Run',
    when: '20 dicembre',
  },
];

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
  if (/presepe|quarta store|casa quarta|stefania quarta/.test(hay)) inferred.push('presepe-contemporaneo');
  if (/simona quarta|elevation|leadership realizzativa|stabilit[aà] in campo|prossima mossa/.test(hay)) {
    inferred.push('sport-e-crescita');
  }
  if (/babbo natale|villaggio/.test(hay)) inferred.push('villaggio');
  if (/yoga|pilates|benessere|olist|cristiana vergari|meditaz|respir/.test(hay)) inferred.push('yoga');
  if (/mercatin|artigianat/.test(hay)) inferred.push('mercatini');
  if (/laborator|villa lab|cartapesta|argilla|palline di natale/.test(hay)) inferred.push('laboratori');
  if (/pony|falch|rapac|famigli|corsa|runcore/.test(hay)) inferred.push('famiglie');
  if (/music|concert|band|live|jam|violin|trio|dj|disco|rocket|show/.test(hay)) inferred.push('musica');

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
  if (Array.isArray(entry.extraCategories)) {
    if (entry.extraCategories.includes(category)) return true;
    if (category === 'sport-e-crescita' && entry.extraCategories.includes('sport')) return true;
  }
  if (
    category === 'sport-e-crescita' &&
    /simona quarta|elevation|prossima mossa/i.test(`${entry.title || ''} ${entry.detail || ''}`)
  ) {
    return true;
  }
  return false;
}

export function categoryLabelOf(id) {
  return EVENT_CATEGORIES.find((c) => c.id === id)?.shortLabel || 'Evento';
}
