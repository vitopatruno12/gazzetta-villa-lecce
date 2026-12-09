/** Seed iniziale calendario Appuntamenti (solo se le tabelle sono vuote). */
export const CALENDAR_SEED = [
  {
    id: 'dicembre-2026',
    period: 'Dicembre 2026',
    subtitle:
      'Mercatini di Natale, musica dal vivo, laboratori, Holistic Yoga Walking e Villaggio di Babbo Natale',
    sort_order: 1,
    entries: [
      {
        iso_date: '2026-12-05',
        dates_label: '5 sabato',
        title: 'Mercatini di Natale & Musica dal vivo · NITECITY',
        detail:
          'Apertura dei Mercatini di Natale lungo i viali della Villa Comunale e partenza serale con la musica dal vivo dei NiteCity (ore 19:00).',
        category: 'musica',
        extra_categories: ['mercatini'],
        article_slug: 'nitecity',
      },
      {
        iso_date: '2026-12-06',
        dates_label: '6 domenica',
        title: 'Mercatini di Natale',
        detail:
          'Domenica tra le casette e gli stand dei Mercatini dell’Artigianato Salentino nei Giardini pubblici Giuseppe Garibaldi.',
        category: 'mercatini',
        extra_categories: ['famiglie'],
        article_slug: 'mercatini-di-natale-in-villa',
      },
      {
        iso_date: '2026-12-07',
        dates_label: '7 lunedì',
        title: 'Laboratorio del legno (10:00–12:00 e 15:00–17:00)',
        detail:
          'Villa Lab – Piccole mani, grandi meraviglie: laboratorio creativo e manuale del legno per bambini nei due turni 10:00–12:00 e 15:00–17:00 (info: Betty 328 617 8251).',
        category: 'laboratori',
        extra_categories: ['famiglie'],
        article_slug: 'laboratorio-cartapesta-e-argilla',
      },
      {
        iso_date: '2026-12-08',
        dates_label: '8 martedì',
        title:
          'Mercatini di Natale · Holistic Yoga Walking · Yoga Bambini · Musica dal vivo FLAMINGO AND THE ROCKET',
        detail:
          'Festa dell’Immacolata in Villa: Mercatini di Natale per tutta la giornata, Holistic Yoga Walking (9:30–10:30 e 19:00–20:00), Yoga Bambini (17:00–18:00) e musica dal vivo con Flamingo and the Rocket.',
        category: 'famiglie',
        extra_categories: ['mercatini', 'yoga', 'musica'],
        article_slug: 'festa-immacolata-villa-comunale',
      },
      {
        iso_date: '2026-12-09',
        dates_label: '9 mercoledì',
        time_badge: 'Ore 16:00',
        poster: '/eventi/laboratorio-palline-natale/locandina.jpg',
        title:
          'Laboratorio di palline di Natale per bambini (ore 16:00) · L’Albero di Natale dei Bambini',
        detail:
          'Questo pomeriggio alle ore 16:00 in Villa Comunale, vicino alle casette di legno, vi aspetta il Laboratorio di palline di Natale per bambini: appenderemo tutte le creazioni a L’Albero di Natale dei Bambini, decorato proprio da voi! Per prenotazioni: 348 8577048.',
        category: 'laboratori',
        extra_categories: ['famiglie'],
        article_slug: 'laboratorio-palline-di-natale',
      },
      {
        iso_date: '2026-12-10',
        dates_label: '10 giovedì',
        title: 'Holistic Yoga Walking (9:30–10:30)',
        detail:
          'Camminata olistica all’aria aperta con musica in cuffia guidata da Cristiana Vergari (prenotazione cuffia: 348 8577048).',
        category: 'yoga',
        article_slug: 'cristiana-vergari-yoga-villa-comunale',
      },
      {
        iso_date: '2026-12-11',
        dates_label: '11 venerdì',
        title: 'Spettacolo con i falchi (17:00–20:00)',
        detail:
          'Educazione ambientale, falconeria UNESCO e incontro ravvicinato con i rapaci insieme a Federico Quarta e Yuna Lucky Owl dalle ore 17:00 alle 20:00.',
        category: 'famiglie',
        article_slug: 'spettacolo-con-i-falchi',
      },
      {
        iso_date: '2026-12-12',
        dates_label: '12 sabato',
        title:
          'Mercatini di Natale · Visite guidate (10:00–12:30 e 15:00–17:30) · Musica dal vivo METROPOLITAN TRIO',
        detail:
          'Mercatini di Natale, visite guidate alla scoperta della Villa Comunale (10:00–12:30 e 15:00–17:30) e concerto serale Christmas Edition del Metropolitan Trio.',
        category: 'musica',
        extra_categories: ['mercatini', 'famiglie'],
        article_slug: 'metropolitan-trio-christmas',
      },
      {
        iso_date: '2026-12-13',
        dates_label: '13 domenica',
        title: 'Mercatini di Natale & Passeggiate con i pony',
        detail:
          'Domenica per le famiglie tra gli stand dei Mercatini di Natale e le passeggiate con i pony nel verde del parco.',
        category: 'famiglie',
        extra_categories: ['mercatini'],
        article_slug: 'passeggiata-con-i-pony',
      },
      {
        iso_date: '2026-12-15',
        dates_label: '15 martedì',
        title: 'Holistic Yoga Walking (9:30–10:30 e 19:00–20:00) & Yoga Bambini (17:00–18:00)',
        detail:
          'Doppio turno di Holistic Yoga Walking (mattina 9:30–10:30, sera 19:00–20:00) e lezione pomeridiana di Yoga Bambini (17:00–18:00) con Cristiana Vergari.',
        category: 'yoga',
        extra_categories: ['famiglie'],
        article_slug: 'cristiana-vergari-yoga-villa-comunale',
      },
      {
        iso_date: '2026-12-17',
        dates_label: '17 giovedì',
        title: 'Holistic Yoga Walking (9:30–10:30)',
        detail:
          'Appuntamento mattutino con la camminata olistica, il movimento e la respirazione consapevole nella Villa Comunale.',
        category: 'yoga',
        article_slug: 'cristiana-vergari-yoga-villa-comunale',
      },
      {
        iso_date: '2026-12-19',
        dates_label: '19 sabato',
        title:
          'Mercatini di Natale · Visite guidate · Laboratorio Yoga Bambini · Musica dal vivo LE CIRCOSTANZE',
        detail:
          'Mercatini di Natale, visite guidate (10:00–12:30 e 15:00–17:30), Laboratorio Yoga Bambini e concerto dal vivo de Le Circostanze.',
        category: 'musica',
        extra_categories: ['mercatini', 'yoga', 'famiglie'],
        article_slug: 'le-circostanze',
      },
      {
        iso_date: '2026-12-20',
        dates_label: '20 domenica',
        title: 'Mercatini di Natale & Passeggiate con i pony (mattina: RUNCORE Christmas Run)',
        detail:
          'Ore 8:00 ritrovo per la corsa natalizia solidale RUNCORE Christmas Run (5 km gratuita); per tutta la giornata Mercatini di Natale e passeggiate con i pony.',
        category: 'famiglie',
        extra_categories: ['mercatini'],
        article_slug: 'runcore-christmas-run',
      },
      {
        iso_date: '2026-12-23',
        dates_label: '23 mercoledì',
        title: 'Mercatini di Natale & Villaggio di Babbo Natale',
        detail:
          'Apertura de Il Villaggio di Babbo Natale (23–27 dicembre) insieme ai Mercatini di Natale: incontro con Babbo Natale, spazi fotografici e letture animate per bambini.',
        category: 'villaggio',
        extra_categories: ['mercatini', 'famiglie'],
        article_slug: 'villaggio-di-babbo-natale',
      },
      {
        iso_date: '2026-12-24',
        dates_label: '24 giovedì',
        title:
          'Mercatini di Natale · Villaggio di Babbo Natale · Spettacolo con i falchi (17:00–20:00)',
        detail:
          'Vigilia di Natale in Villa con i Mercatini, Il Villaggio di Babbo Natale e lo Spettacolo con i falchi dalle ore 17:00 alle 20:00.',
        category: 'villaggio',
        extra_categories: ['famiglie', 'mercatini'],
        article_slug: 'villaggio-di-babbo-natale',
      },
      {
        iso_date: '2026-12-25',
        dates_label: '25 venerdì',
        title: 'Mercatini di Natale & Villaggio di Babbo Natale',
        detail:
          'Giorno di Natale nei Giardini Giuseppe Garibaldi tra luminarie, Mercatini di Natale e la magia del Villaggio di Babbo Natale.',
        category: 'villaggio',
        extra_categories: ['mercatini', 'famiglie'],
        article_slug: 'villaggio-di-babbo-natale',
      },
      {
        iso_date: '2026-12-26',
        dates_label: '26 sabato',
        title: 'Mercatini di Natale · Villaggio di Babbo Natale · Musica dal vivo THE DYTT',
        detail:
          'Santo Stefano in Villa con i Mercatini di Natale, Il Villaggio di Babbo Natale e il concerto di musica dal vivo dei The Dytt.',
        category: 'musica',
        extra_categories: ['villaggio', 'mercatini', 'famiglie'],
        article_slug: 'the-dytt',
      },
      {
        iso_date: '2026-12-27',
        dates_label: '27 domenica',
        title:
          'Mercatini di Natale · Villaggio di Babbo Natale · Passeggiate con i pony · Laboratorio Yoga Bambini',
        detail:
          'Giornata conclusiva del Villaggio di Babbo Natale con Mercatini di Natale, passeggiate domenicali con i pony e Laboratorio Yoga Bambini.',
        category: 'villaggio',
        extra_categories: ['famiglie', 'mercatini', 'yoga'],
        article_slug: 'villaggio-di-babbo-natale',
      },
      {
        iso_date: '2026-12-28',
        dates_label: '28 lunedì',
        title:
          'Holistic Yoga Walking (9:30–10:30) · Laboratorio della cartapesta (10:00–12:00 e 15:00–17:00) · LUPIAE COMIX',
        detail:
          'Mattinata con Holistic Yoga Walking (9:30–10:30), doppio turno del Laboratorio della cartapesta (10:00–12:00 e 15:00–17:00) e presenza speciale di Lupiae Comix.',
        category: 'laboratori',
        extra_categories: ['yoga', 'famiglie'],
        article_slug: 'laboratorio-cartapesta-e-argilla',
      },
      {
        iso_date: '2026-12-29',
        dates_label: '29 martedì',
        title:
          'Laboratorio della creta (10:00–12:00 e 15:00–17:00) · Holistic Yoga Walking (10:00–11:00 e 19:00–20:00) · COLLETTIVO MONOGATARI COMICS',
        detail:
          'Doppio turno del Laboratorio della creta (10:00–12:00 e 15:00–17:00), Holistic Yoga Walking (10:00–11:00 e 19:00–20:00) e incontro con il Collettivo Monogatari Comics.',
        category: 'laboratori',
        extra_categories: ['yoga', 'famiglie'],
        article_slug: 'laboratorio-cartapesta-e-argilla',
      },
      {
        iso_date: '2026-12-30',
        dates_label: '30 mercoledì',
        title: 'Holistic Yoga Walking (9:30–10:30) & Caccia al tesoro (10:00–12:00)',
        detail:
          'Mattinata all’aria aperta con Holistic Yoga Walking (9:30–10:30) seguita dalla Caccia al tesoro per bambini e famiglie (10:00–12:00).',
        category: 'famiglie',
        extra_categories: ['yoga', 'laboratori'],
        article_slug: 'un-natale-in-villa',
      },
      {
        iso_date: '2026-12-31',
        dates_label: '31 giovedì',
        title: 'Holistic Yoga Walking (9:30–18:30)',
        detail:
          'Giornata speciale di San Silvestro con Holistic Yoga Walking nella Villa Comunale di Lecce (9:30–18:30).',
        category: 'yoga',
        article_slug: 'cristiana-vergari-yoga-villa-comunale',
      },
    ],
  },
  {
    id: 'gennaio-2027',
    period: 'Gennaio 2027',
    subtitle: 'Capodanno, laboratori creativi, Epifania e musica dal vivo',
    sort_order: 2,
    entries: [
      {
        iso_date: '2027-01-01',
        dates_label: '1 venerdì',
        title: 'Mercatini di Natale & Spettacolo con i falchi (17:00–20:00)',
        detail:
          'Primo giorno dell’anno in Villa con i Mercatini di Natale e lo Spettacolo con i falchi dalle ore 17:00 alle 20:00.',
        category: 'famiglie',
        extra_categories: ['mercatini'],
        article_slug: 'spettacolo-con-i-falchi',
      },
      {
        iso_date: '2027-01-02',
        dates_label: '2 sabato',
        title: 'Mercatini di Natale · Laboratorio “La Calza Incalza” · Musica dal vivo GROOVEJET',
        detail:
          'Mercatini di Natale, Laboratorio creativo “La Calza Incalza” (realizzazione della calza della Befana) e concerto di musica dal vivo dei Groovejet.',
        category: 'laboratori',
        extra_categories: ['mercatini', 'musica', 'famiglie'],
        article_slug: 'musica-live-e-jam-session',
      },
      {
        iso_date: '2027-01-03',
        dates_label: '3 domenica',
        title: 'Mercatini di Natale · Passeggiate con i pony · Laboratorio Yoga Bambini (17:00–18:00)',
        detail:
          'Domenica in Villa con i Mercatini di Natale, le passeggiate con i pony e il Laboratorio Yoga Bambini dalle ore 17:00 alle 18:00.',
        category: 'famiglie',
        extra_categories: ['mercatini', 'yoga', 'laboratori'],
        article_slug: 'passeggiata-con-i-pony',
      },
      {
        iso_date: '2027-01-04',
        dates_label: '4 lunedì',
        title: 'Laboratorio del legno',
        detail:
          'Villa Lab: attività manuali e creative del legno dedicate a bambini e ragazzi nella Villa Comunale di Lecce.',
        category: 'laboratori',
        extra_categories: ['famiglie'],
        article_slug: 'laboratorio-cartapesta-e-argilla',
      },
      {
        iso_date: '2027-01-05',
        dates_label: '5 martedì',
        title: 'Laboratorio della creta',
        detail:
          'Villa Lab: laboratorio manuale di modellazione della creta aspettando la Festa dell’Epifania.',
        category: 'laboratori',
        extra_categories: ['famiglie'],
        article_slug: 'laboratorio-cartapesta-e-argilla',
      },
      {
        iso_date: '2027-01-06',
        dates_label: '6 mercoledì',
        title: 'Mercatini di Natale & Laboratorio Yoga Bambini (17:00–18:00)',
        detail:
          'Festa dell’Epifania in Villa Comunale con i Mercatini di Natale e il Laboratorio Yoga Bambini dalle ore 17:00 alle 18:00.',
        category: 'mercatini',
        extra_categories: ['yoga', 'famiglie', 'laboratori'],
        article_slug: 'mercatini-di-natale-in-villa',
      },
      {
        iso_date: '2027-01-09',
        dates_label: '9 sabato',
        title: 'Musica dal vivo',
        detail:
          'Serata conclusiva di musica dal vivo del programma invernale di Natale in Villa nei Giardini pubblici Giuseppe Garibaldi.',
        category: 'musica',
        article_slug: 'musica-live-e-jam-session',
      },
    ],
  },
];
