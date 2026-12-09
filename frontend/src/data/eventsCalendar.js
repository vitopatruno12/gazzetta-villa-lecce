export const EVENT_CATEGORIES = [
  { id: 'tutti', label: 'Tutte le categorie', shortLabel: 'Tutti gli eventi' },
  { id: 'villaggio', label: 'Il Villaggio di Babbo Natale', shortLabel: 'Villaggio di Babbo Natale' },
  { id: 'yoga', label: 'Yoga, Pilates & Benessere', shortLabel: 'Yoga & Benessere' },
  { id: 'mercatini', label: 'Mercatini di Natale', shortLabel: 'Mercatini' },
  { id: 'laboratori', label: 'Laboratori Creativi', shortLabel: 'Laboratori' },
  { id: 'musica', label: 'Musica Live & Concerti', shortLabel: 'Musica & Live' },
  { id: 'famiglie', label: 'Famiglie, Bambini & Natura', shortLabel: 'Famiglie & Natura' },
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
    label: 'Quarta Store & Casa Quarta · Stefania Quarta',
    when: 'Tradizione dal 1943',
  },
  {
    slug: 'cristiana-vergari-yoga-villa-comunale',
    label: 'Yoga, Pilates & Yoga Bambini · Cristiana Vergari',
    when: 'Tutti i venerdì',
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

export const EVENT_CALENDARS = [
  {
    id: 'dicembre-2026',
    period: 'Dicembre 2026',
    subtitle: 'Mercatini di Natale, musica dal vivo, laboratori, Holistic Yoga Walking e Villaggio di Babbo Natale',
    entries: [
      {
        isoDate: '2026-12-05',
        dates: '5 sabato',
        title: 'Mercatini di Natale & Musica dal vivo · NITECITY',
        detail:
          'Apertura dei Mercatini di Natale lungo i viali della Villa Comunale e partenza serale con la musica dal vivo dei NiteCity (ore 19:00).',
        category: 'musica',
        extraCategories: ['mercatini'],
        slug: 'nitecity',
      },
      {
        isoDate: '2026-12-06',
        dates: '6 domenica',
        title: 'Mercatini di Natale',
        detail:
          'Domenica tra le casette e gli stand dei Mercatini dell’Artigianato Salentino nei Giardini pubblici Giuseppe Garibaldi.',
        category: 'mercatini',
        extraCategories: ['famiglie'],
        slug: 'mercatini-di-natale-in-villa',
      },
      {
        isoDate: '2026-12-07',
        dates: '7 lunedì',
        title: 'Laboratorio del legno (10:00–12:00 e 15:00–17:00)',
        detail:
          'Villa Lab – Piccole mani, grandi meraviglie: laboratorio creativo e manuale del legno per bambini nei due turni 10:00–12:00 e 15:00–17:00 (info: Betty 328 617 8251).',
        category: 'laboratori',
        extraCategories: ['famiglie'],
        slug: 'laboratorio-cartapesta-e-argilla',
      },
      {
        isoDate: '2026-12-08',
        dates: '8 martedì',
        title: 'Mercatini di Natale · Holistic Yoga Walking · Yoga Bambini · Musica dal vivo FLAMINGO AND THE ROCKET',
        detail:
          'Festa dell’Immacolata in Villa: Mercatini di Natale per tutta la giornata, Holistic Yoga Walking (9:30–10:30 e 19:00–20:00), Yoga Bambini (17:00–18:00) e musica dal vivo con Flamingo and the Rocket.',
        category: 'famiglie',
        extraCategories: ['mercatini', 'yoga', 'musica'],
        slug: 'festa-immacolata-villa-comunale',
      },
      {
        isoDate: '2026-12-09',
        dates: '9 mercoledì',
        timeBadge: 'Ore 16:00',
        poster: '/eventi/laboratorio-palline-natale/locandina.jpg',
        title: 'Laboratorio di palline di Natale per bambini (ore 16:00) · L’Albero di Natale dei Bambini',
        detail:
          'Questo pomeriggio alle ore 16:00 in Villa Comunale, vicino alle casette di legno, vi aspetta il Laboratorio di palline di Natale per bambini: appenderemo tutte le creazioni a L’Albero di Natale dei Bambini, decorato proprio da voi! Per prenotazioni: 348 8577048.',
        category: 'laboratori',
        extraCategories: ['famiglie'],
        slug: 'laboratorio-palline-di-natale',
      },
      {
        isoDate: '2026-12-10',
        dates: '10 giovedì',
        title: 'Holistic Yoga Walking (9:30–10:30)',
        detail:
          'Camminata olistica all’aria aperta con musica in cuffia guidata da Cristiana Vergari (prenotazione cuffia: 348 8577048).',
        category: 'yoga',
        slug: 'cristiana-vergari-yoga-villa-comunale',
      },
      {
        isoDate: '2026-12-11',
        dates: '11 venerdì',
        title: 'Spettacolo con i falchi (17:00–20:00)',
        detail:
          'Educazione ambientale, falconeria UNESCO e incontro ravvicinato con i rapaci insieme a Federico Quarta e Yuna Lucky Owl dalle ore 17:00 alle 20:00.',
        category: 'famiglie',
        slug: 'spettacolo-con-i-falchi',
      },
      {
        isoDate: '2026-12-12',
        dates: '12 sabato',
        title: 'Mercatini di Natale · Visite guidate (10:00–12:30 e 15:00–17:30) · Musica dal vivo METROPOLITAN TRIO',
        detail:
          'Mercatini di Natale, visite guidate alla scoperta della Villa Comunale (10:00–12:30 e 15:00–17:30) e concerto serale Christmas Edition del Metropolitan Trio.',
        category: 'musica',
        extraCategories: ['mercatini', 'famiglie'],
        slug: 'metropolitan-trio-christmas',
      },
      {
        isoDate: '2026-12-13',
        dates: '13 domenica',
        title: 'Mercatini di Natale & Passeggiate con i pony',
        detail:
          'Domenica per le famiglie tra gli stand dei Mercatini di Natale e le passeggiate con i pony nel verde del parco.',
        category: 'famiglie',
        extraCategories: ['mercatini'],
        slug: 'passeggiata-con-i-pony',
      },
      {
        isoDate: '2026-12-15',
        dates: '15 martedì',
        title: 'Holistic Yoga Walking (9:30–10:30 e 19:00–20:00) & Yoga Bambini (17:00–18:00)',
        detail:
          'Doppio turno di Holistic Yoga Walking (mattina 9:30–10:30, sera 19:00–20:00) e lezione pomeridiana di Yoga Bambini (17:00–18:00) con Cristiana Vergari.',
        category: 'yoga',
        extraCategories: ['famiglie'],
        slug: 'cristiana-vergari-yoga-villa-comunale',
      },
      {
        isoDate: '2026-12-17',
        dates: '17 giovedì',
        title: 'Holistic Yoga Walking (9:30–10:30)',
        detail:
          'Appuntamento mattutino con la camminata olistica, il movimento e la respirazione consapevole nella Villa Comunale.',
        category: 'yoga',
        slug: 'cristiana-vergari-yoga-villa-comunale',
      },
      {
        isoDate: '2026-12-19',
        dates: '19 sabato',
        title: 'Mercatini di Natale · Visite guidate · Laboratorio Yoga Bambini · Musica dal vivo LE CIRCOSTANZE',
        detail:
          'Mercatini di Natale, visite guidate (10:00–12:30 e 15:00–17:30), Laboratorio Yoga Bambini e concerto dal vivo de Le Circostanze.',
        category: 'musica',
        extraCategories: ['mercatini', 'yoga', 'famiglie'],
        slug: 'le-circostanze',
      },
      {
        isoDate: '2026-12-20',
        dates: '20 domenica',
        title: 'Mercatini di Natale & Passeggiate con i pony (mattina: RUNCORE Christmas Run)',
        detail:
          'Ore 8:00 ritrovo per la corsa natalizia solidale RUNCORE Christmas Run (5 km gratuita); per tutta la giornata Mercatini di Natale e passeggiate con i pony.',
        category: 'famiglie',
        extraCategories: ['mercatini'],
        slug: 'runcore-christmas-run',
      },
      {
        isoDate: '2026-12-23',
        dates: '23 mercoledì',
        title: 'Mercatini di Natale & Villaggio di Babbo Natale',
        detail:
          'Apertura de Il Villaggio di Babbo Natale (23–27 dicembre) insieme ai Mercatini di Natale: incontro con Babbo Natale, spazi fotografici e letture animate per bambini.',
        category: 'villaggio',
        extraCategories: ['mercatini', 'famiglie'],
        slug: 'villaggio-di-babbo-natale',
      },
      {
        isoDate: '2026-12-24',
        dates: '24 giovedì',
        title: 'Mercatini di Natale · Villaggio di Babbo Natale · Spettacolo con i falchi (17:00–20:00)',
        detail:
          'Vigilia di Natale in Villa con i Mercatini, Il Villaggio di Babbo Natale e lo Spettacolo con i falchi dalle ore 17:00 alle 20:00.',
        category: 'villaggio',
        extraCategories: ['famiglie', 'mercatini'],
        slug: 'villaggio-di-babbo-natale',
      },
      {
        isoDate: '2026-12-25',
        dates: '25 venerdì',
        title: 'Mercatini di Natale & Villaggio di Babbo Natale',
        detail:
          'Giorno di Natale nei Giardini Giuseppe Garibaldi tra luminarie, Mercatini di Natale e la magia del Villaggio di Babbo Natale.',
        category: 'villaggio',
        extraCategories: ['mercatini', 'famiglie'],
        slug: 'villaggio-di-babbo-natale',
      },
      {
        isoDate: '2026-12-26',
        dates: '26 sabato',
        title: 'Mercatini di Natale · Villaggio di Babbo Natale · Musica dal vivo THE DYTT',
        detail:
          'Santo Stefano in Villa con i Mercatini di Natale, Il Villaggio di Babbo Natale e il concerto di musica dal vivo dei The Dytt.',
        category: 'musica',
        extraCategories: ['villaggio', 'mercatini', 'famiglie'],
        slug: 'the-dytt',
      },
      {
        isoDate: '2026-12-27',
        dates: '27 domenica',
        title: 'Mercatini di Natale · Villaggio di Babbo Natale · Passeggiate con i pony · Laboratorio Yoga Bambini',
        detail:
          'Giornata conclusiva del Villaggio di Babbo Natale con Mercatini di Natale, passeggiate domenicali con i pony e Laboratorio Yoga Bambini.',
        category: 'villaggio',
        extraCategories: ['famiglie', 'mercatini', 'yoga'],
        slug: 'villaggio-di-babbo-natale',
      },
      {
        isoDate: '2026-12-28',
        dates: '28 lunedì',
        title: 'Holistic Yoga Walking (9:30–10:30) · Laboratorio della cartapesta (10:00–12:00 e 15:00–17:00) · LUPIAE COMIX',
        detail:
          'Mattinata con Holistic Yoga Walking (9:30–10:30), doppio turno del Laboratorio della cartapesta (10:00–12:00 e 15:00–17:00) e presenza speciale di Lupiae Comix.',
        category: 'laboratori',
        extraCategories: ['yoga', 'famiglie'],
        slug: 'laboratorio-cartapesta-e-argilla',
      },
      {
        isoDate: '2026-12-29',
        dates: '29 martedì',
        title: 'Laboratorio della creta (10:00–12:00 e 15:00–17:00) · Holistic Yoga Walking (10:00–11:00 e 19:00–20:00) · COLLETTIVO MONOGATARI COMICS',
        detail:
          'Doppio turno del Laboratorio della creta (10:00–12:00 e 15:00–17:00), Holistic Yoga Walking (10:00–11:00 e 19:00–20:00) e incontro con il Collettivo Monogatari Comics.',
        category: 'laboratori',
        extraCategories: ['yoga', 'famiglie'],
        slug: 'laboratorio-cartapesta-e-argilla',
      },
      {
        isoDate: '2026-12-30',
        dates: '30 mercoledì',
        title: 'Holistic Yoga Walking (9:30–10:30) & Caccia al tesoro (10:00–12:00)',
        detail:
          'Mattinata all’aria aperta con Holistic Yoga Walking (9:30–10:30) seguita dalla Caccia al tesoro per bambini e famiglie (10:00–12:00).',
        category: 'famiglie',
        extraCategories: ['yoga', 'laboratori'],
        slug: 'un-natale-in-villa',
      },
      {
        isoDate: '2026-12-31',
        dates: '31 giovedì',
        title: 'Holistic Yoga Walking (9:30–18:30)',
        detail:
          'Giornata speciale di San Silvestro con Holistic Yoga Walking nella Villa Comunale di Lecce (9:30–18:30).',
        category: 'yoga',
        slug: 'cristiana-vergari-yoga-villa-comunale',
      },
    ],
  },
  {
    id: 'gennaio-2027',
    period: 'Gennaio 2027',
    subtitle: 'Capodanno, laboratori creativi, Epifania e musica dal vivo',
    entries: [
      {
        isoDate: '2027-01-01',
        dates: '1 venerdì',
        title: 'Mercatini di Natale & Spettacolo con i falchi (17:00–20:00)',
        detail:
          'Primo giorno dell’anno in Villa con i Mercatini di Natale e lo Spettacolo con i falchi dalle ore 17:00 alle 20:00.',
        category: 'famiglie',
        extraCategories: ['mercatini'],
        slug: 'spettacolo-con-i-falchi',
      },
      {
        isoDate: '2027-01-02',
        dates: '2 sabato',
        title: 'Mercatini di Natale · Laboratorio “La Calza Incalza” · Musica dal vivo GROOVEJET',
        detail:
          'Mercatini di Natale, Laboratorio creativo “La Calza Incalza” (realizzazione della calza della Befana) e concerto di musica dal vivo dei Groovejet.',
        category: 'laboratori',
        extraCategories: ['mercatini', 'musica', 'famiglie'],
        slug: 'musica-live-e-jam-session',
      },
      {
        isoDate: '2027-01-03',
        dates: '3 domenica',
        title: 'Mercatini di Natale · Passeggiate con i pony · Laboratorio Yoga Bambini (17:00–18:00)',
        detail:
          'Domenica in Villa con i Mercatini di Natale, le passeggiate con i pony e il Laboratorio Yoga Bambini dalle ore 17:00 alle 18:00.',
        category: 'famiglie',
        extraCategories: ['mercatini', 'yoga', 'laboratori'],
        slug: 'passeggiata-con-i-pony',
      },
      {
        isoDate: '2027-01-04',
        dates: '4 lunedì',
        title: 'Laboratorio del legno',
        detail:
          'Villa Lab: attività manuali e creative del legno dedicate a bambini e ragazzi nella Villa Comunale di Lecce.',
        category: 'laboratori',
        extraCategories: ['famiglie'],
        slug: 'laboratorio-cartapesta-e-argilla',
      },
      {
        isoDate: '2027-01-05',
        dates: '5 martedì',
        title: 'Laboratorio della creta',
        detail:
          'Villa Lab: laboratorio manuale di modellazione della creta aspettando la Festa dell’Epifania.',
        category: 'laboratori',
        extraCategories: ['famiglie'],
        slug: 'laboratorio-cartapesta-e-argilla',
      },
      {
        isoDate: '2027-01-06',
        dates: '6 mercoledì',
        title: 'Mercatini di Natale & Laboratorio Yoga Bambini (17:00–18:00)',
        detail:
          'Festa dell’Epifania in Villa Comunale con i Mercatini di Natale e il Laboratorio Yoga Bambini dalle ore 17:00 alle 18:00.',
        category: 'mercatini',
        extraCategories: ['yoga', 'famiglie', 'laboratori'],
        slug: 'mercatini-di-natale-in-villa',
      },
      {
        isoDate: '2027-01-09',
        dates: '9 sabato',
        title: 'Musica dal vivo',
        detail:
          'Serata conclusiva di musica dal vivo del programma invernale di Natale in Villa nei Giardini pubblici Giuseppe Garibaldi.',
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
  return EVENT_CATEGORIES.find((c) => c.id === id)?.shortLabel || 'Evento';
}
