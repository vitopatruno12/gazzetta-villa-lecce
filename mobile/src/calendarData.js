export const EVENT_CATEGORIES = [
  { id: 'tutti', label: 'Tutte', fullLabel: 'Tutte le categorie' },
  { id: 'villaggio', label: 'Villaggio Babbo Natale', fullLabel: 'Il Villaggio di Babbo Natale' },
  { id: 'yoga', label: 'Yoga & Benessere', fullLabel: 'Yoga, Pilates & Benessere' },
  { id: 'mercatini', label: 'Mercatini', fullLabel: 'Mercatini di Natale' },
  { id: 'laboratori', label: 'Laboratori', fullLabel: 'Laboratori Creativi (Villa Lab)' },
  { id: 'musica', label: 'Musica & Live', fullLabel: 'Musica Live & Concerti' },
  { id: 'famiglie', label: 'Famiglie & Natura', fullLabel: 'Famiglie, Bambini & Rapaci' },
];

export const SLUG_CATEGORIES = {
  'un-natale-in-villa': ['mercatini', 'laboratori', 'musica', 'famiglie', 'yoga', 'villaggio'],
  'stefania-quarta-casa-quarta': ['mercatini', 'famiglie'],
  'cristiana-vergari-yoga-villa-comunale': ['yoga', 'famiglie'],
  'mercatini-di-natale-in-villa': ['mercatini', 'famiglie'],
  'festa-immacolata-villa-comunale': ['mercatini', 'famiglie', 'musica'],
  'villaggio-di-babbo-natale': ['villaggio', 'famiglie', 'mercatini'],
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

export const EVENT_CALENDARS = [
  {
    id: 'dicembre-2026',
    period: 'Dicembre 2026',
    entries: [
      {
        dates: '5 sabato',
        title: 'Mercatini di Natale & Musica dal vivo · NITECITY',
        detail: 'Apertura dei Mercatini di Natale e serata live con i NiteCity (ore 19:00).',
        category: 'musica',
        extraCategories: ['mercatini'],
        slug: 'nitecity',
      },
      {
        dates: '6 domenica',
        title: 'Mercatini di Natale',
        detail: 'Mercatini dell’Artigianato Salentino nei Giardini Giuseppe Garibaldi.',
        category: 'mercatini',
        extraCategories: ['famiglie'],
        slug: 'mercatini-di-natale-in-villa',
      },
      {
        dates: '7 lunedì',
        title: 'Laboratorio del legno (10:00–12:00 e 15:00–17:00)',
        detail: 'Villa Lab: laboratorio creativo del legno per bambini (info Betty 328 617 8251).',
        category: 'laboratori',
        extraCategories: ['famiglie'],
        slug: 'laboratorio-cartapesta-e-argilla',
      },
      {
        dates: '8 martedì',
        title: 'Mercatini · Holistic Yoga Walking · Yoga Bambini · FLAMINGO AND THE ROCKET',
        detail: 'Holistic Yoga Walking (9:30–10:30 e 19:00–20:00), Yoga Bambini (17:00–18:00), Mercatini e musica live.',
        category: 'famiglie',
        extraCategories: ['mercatini', 'yoga', 'musica'],
        slug: 'festa-immacolata-villa-comunale',
      },
      {
        dates: '9 mercoledì',
        title: 'Laboratorio di palline di Natale per bambini (ore 16:00)',
        detail: 'Vicino alle casette di legno per decorare L’Albero di Natale dei Bambini (prenotazioni: 348 8577048).',
        category: 'laboratori',
        extraCategories: ['famiglie'],
        slug: 'laboratorio-palline-di-natale',
      },
      {
        dates: '10 giovedì',
        title: 'Holistic Yoga Walking (9:30–10:30)',
        detail: 'Camminata olistica con musica in cuffia guidata da Cristiana Vergari.',
        category: 'yoga',
        slug: 'cristiana-vergari-yoga-villa-comunale',
      },
      {
        dates: '11 venerdì',
        title: 'Spettacolo con i falchi (17:00–20:00)',
        detail: 'Educazione ambientale, falconeria UNESCO e rapaci dal vivo (17:00–20:00).',
        category: 'famiglie',
        slug: 'spettacolo-con-i-falchi',
      },
      {
        dates: '12 sabato',
        title: 'Mercatini · Visite guidate (10:00–12:30 e 15:00–17:30) · METROPOLITAN TRIO',
        detail: 'Mercatini di Natale, visite guidate e Christmas Edition live del Metropolitan Trio.',
        category: 'musica',
        extraCategories: ['mercatini', 'famiglie'],
        slug: 'metropolitan-trio-christmas',
      },
      {
        dates: '13 domenica',
        title: 'Mercatini di Natale & Passeggiate con i pony',
        detail: 'Mercatini natalizi e passeggiate con i pony nel parco.',
        category: 'famiglie',
        extraCategories: ['mercatini'],
        slug: 'passeggiata-con-i-pony',
      },
      {
        dates: '15 martedì',
        title: 'Holistic Yoga Walking (9:30–10:30 e 19:00–20:00) & Yoga Bambini (17:00–18:00)',
        detail: 'Doppio turno di Holistic Yoga Walking e lezione pomeridiana di Yoga Bambini.',
        category: 'yoga',
        extraCategories: ['famiglie'],
        slug: 'cristiana-vergari-yoga-villa-comunale',
      },
      {
        dates: '17 giovedì',
        title: 'Holistic Yoga Walking (9:30–10:30)',
        detail: 'Camminata olistica mattutina all’aria aperta nella Villa Comunale.',
        category: 'yoga',
        slug: 'cristiana-vergari-yoga-villa-comunale',
      },
      {
        dates: '19 sabato',
        title: 'Mercatini · Visite guidate · Laboratorio Yoga Bambini · LE CIRCOSTANZE',
        detail: 'Mercatini, visite guidate (10:00–12:30 e 15:00–17:30), Yoga Bambini e live Le Circostanze.',
        category: 'musica',
        extraCategories: ['mercatini', 'yoga', 'famiglie'],
        slug: 'le-circostanze',
      },
      {
        dates: '20 domenica',
        title: 'Mercatini di Natale & Passeggiate con i pony (mattina: RUNCORE Run)',
        detail: 'Ore 8:00 RUNCORE Christmas Run; per tutta la giornata Mercatini e passeggiate con i pony.',
        category: 'famiglie',
        extraCategories: ['mercatini'],
        slug: 'runcore-christmas-run',
      },
      {
        dates: '23 mercoledì',
        title: 'Mercatini di Natale & Villaggio di Babbo Natale',
        detail: 'Apertura de Il Villaggio di Babbo Natale insieme ai Mercatini di Natale.',
        category: 'villaggio',
        extraCategories: ['mercatini', 'famiglie'],
        slug: 'villaggio-di-babbo-natale',
      },
      {
        dates: '24 giovedì',
        title: 'Mercatini · Villaggio di Babbo Natale · Spettacolo con i falchi (17:00–20:00)',
        detail: 'Vigilia di Natale con Mercatini, Villaggio di Babbo Natale e falchi (17:00–20:00).',
        category: 'villaggio',
        extraCategories: ['famiglie', 'mercatini'],
        slug: 'villaggio-di-babbo-natale',
      },
      {
        dates: '25 venerdì',
        title: 'Mercatini di Natale & Villaggio di Babbo Natale',
        detail: 'Natale in Villa tra Mercatini e Villaggio di Babbo Natale.',
        category: 'villaggio',
        extraCategories: ['mercatini', 'famiglie'],
        slug: 'villaggio-di-babbo-natale',
      },
      {
        dates: '26 sabato',
        title: 'Mercatini · Villaggio di Babbo Natale · Musica dal vivo THE DYTT',
        detail: 'Santo Stefano con Mercatini, Villaggio di Babbo Natale e live dei The Dytt.',
        category: 'musica',
        extraCategories: ['villaggio', 'mercatini', 'famiglie'],
        slug: 'the-dytt',
      },
      {
        dates: '27 domenica',
        title: 'Mercatini · Villaggio di Babbo Natale · Pony · Laboratorio Yoga Bambini',
        detail: 'Mercatini, Villaggio di Babbo Natale, passeggiate con i pony e Yoga Bambini.',
        category: 'villaggio',
        extraCategories: ['famiglie', 'mercatini', 'yoga'],
        slug: 'villaggio-di-babbo-natale',
      },
      {
        dates: '28 lunedì',
        title: 'Holistic Yoga Walking (9:30–10:30) · Laboratorio cartapesta · LUPIAE COMIX',
        detail: 'Holistic Yoga Walking, Laboratorio della cartapesta (10–12 e 15–17) e Lupiae Comix.',
        category: 'laboratori',
        extraCategories: ['yoga', 'famiglie'],
        slug: 'laboratorio-cartapesta-e-argilla',
      },
      {
        dates: '29 martedì',
        title: 'Laboratorio creta · Holistic Yoga Walking · COLLETTIVO MONOGATARI COMICS',
        detail: 'Laboratorio della creta (10–12 e 15–17), Holistic Yoga Walking (10–11 e 19–20) e Monogatari Comics.',
        category: 'laboratori',
        extraCategories: ['yoga', 'famiglie'],
        slug: 'laboratorio-cartapesta-e-argilla',
      },
      {
        dates: '30 mercoledì',
        title: 'Holistic Yoga Walking (9:30–10:30) & Caccia al tesoro (10:00–12:00)',
        detail: 'Camminata olistica mattutina e Caccia al tesoro per bambini e famiglie.',
        category: 'famiglie',
        extraCategories: ['yoga', 'laboratori'],
        slug: 'un-natale-in-villa',
      },
      {
        dates: '31 giovedì',
        title: 'Holistic Yoga Walking (9:30–18:30)',
        detail: 'San Silvestro all’aria aperta con Holistic Yoga Walking.',
        category: 'yoga',
        slug: 'cristiana-vergari-yoga-villa-comunale',
      },
    ],
  },
  {
    id: 'gennaio-2027',
    period: 'Gennaio 2027',
    entries: [
      {
        dates: '1 venerdì',
        title: 'Mercatini di Natale & Spettacolo con i falchi (17:00–20:00)',
        detail: 'Capodanno in Villa con Mercatini di Natale e Spettacolo con i falchi (17:00–20:00).',
        category: 'famiglie',
        extraCategories: ['mercatini'],
        slug: 'spettacolo-con-i-falchi',
      },
      {
        dates: '2 sabato',
        title: 'Mercatini · Laboratorio “La Calza Incalza” · Musica dal vivo GROOVEJET',
        detail: 'Mercatini, realizzazione della calza della Befana e concerto live dei Groovejet.',
        category: 'laboratori',
        extraCategories: ['mercatini', 'musica', 'famiglie'],
        slug: 'musica-live-e-jam-session',
      },
      {
        dates: '3 domenica',
        title: 'Mercatini · Passeggiate con i pony · Laboratorio Yoga Bambini (17:00–18:00)',
        detail: 'Domenica con Mercatini, passeggiate con i pony e Yoga Bambini (17:00–18:00).',
        category: 'famiglie',
        extraCategories: ['mercatini', 'yoga', 'laboratori'],
        slug: 'passeggiata-con-i-pony',
      },
      {
        dates: '4 lunedì',
        title: 'Laboratorio del legno',
        detail: 'Villa Lab: laboratorio creativo del legno per bambini e ragazzi.',
        category: 'laboratori',
        extraCategories: ['famiglie'],
        slug: 'laboratorio-cartapesta-e-argilla',
      },
      {
        dates: '5 martedì',
        title: 'Laboratorio della creta',
        detail: 'Villa Lab: laboratorio di modellazione della creta aspettando l’Epifania.',
        category: 'laboratori',
        extraCategories: ['famiglie'],
        slug: 'laboratorio-cartapesta-e-argilla',
      },
      {
        dates: '6 mercoledì',
        title: 'Mercatini di Natale & Laboratorio Yoga Bambini (17:00–18:00)',
        detail: 'Epifania in Villa con Mercatini di Natale e Yoga Bambini (17:00–18:00).',
        category: 'mercatini',
        extraCategories: ['yoga', 'famiglie', 'laboratori'],
        slug: 'mercatini-di-natale-in-villa',
      },
      {
        dates: '9 sabato',
        title: 'Musica dal vivo',
        detail: 'Serata conclusiva di musica dal vivo di Natale in Villa.',
        category: 'musica',
        slug: 'musica-live-e-jam-session',
      },
    ],
  },
];

export function matchesEventCategory(slug, category) {
  if (!category || category === 'tutti') return true;
  const cats = SLUG_CATEGORIES[slug] || ['musica'];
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
