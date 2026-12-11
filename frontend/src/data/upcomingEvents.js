/**
 * Calendario giornaliero strutturato dei prossimi appuntamenti nella Villa Comunale di Lecce.
 * Si aggiorna automaticamente in base alla data odierna + eventuali nuovi eventi creati in Admin.
 */

export const SCHEDULED_VILLA_DATES = [
  {
    date: '2026-12-05',
    title: 'Inaugurazione Natale in Villa · Mercatini di Natale & NiteCity Live (ore 19:00)',
    summary:
      'Apertura dei Mercatini dell’Artigianato Salentino lungo i viali del parco e, dalle ore 19:00, partenza live music con i NiteCity (Funk · Disco anni ’70 e ’80 · Pop) e Jam Session.',
    tag: 'Mercatini & Live Music ore 19:00',
    image: '/eventi/nitecity/locandina-nitecity.jpg',
    slug: 'nitecity',
    secondarySlug: 'mercatini-di-natale-in-villa',
    secondaryLabel: 'Vedi anche Mercatini →',
  },
  {
    date: '2026-12-06',
    title: 'Mercatini di Natale in Villa Comunale',
    summary:
      'Domenica nei Giardini Giuseppe Garibaldi tra gli stand dell’artigianato salentino, idee regalo fatte a mano e atmosfera natalizia.',
    tag: 'Mercatini di Natale',
    image: '/eventi/mercatini-artigianato/logo-mercatini.jpg',
    slug: 'mercatini-di-natale-in-villa',
  },
  {
    date: '2026-12-07',
    title: 'Villa Lab · Laboratorio del Legno (10:00–12:00 e 15:00–17:00)',
    summary:
      'Laboratori creativi e manuali del legno dedicati ai bambini (turni ore 10:00–12:00 e 15:00–17:00) nella Villa Comunale di Lecce.',
    tag: 'Laboratori Bambini',
    image: '/eventi/villa-lab/locandina.jpg',
    slug: 'laboratorio-cartapesta-e-argilla',
  },
  {
    date: '2026-12-08',
    title: 'Festa dell’Immacolata · Mercatini, Yoga & Musica Live (Flamingo and the Rocket)',
    summary:
      'Mercatini di Natale, Holistic Yoga Walking (9:30–10:30 e 19:00–20:00), Yoga Bambini (17:00–18:00) e musica dal vivo con Flamingo and the Rocket.',
    tag: 'Festa dell’Immacolata',
    image: '/eventi/jam-session-in-villa/locandina.jpg',
    slug: 'festa-immacolata-villa-comunale',
  },
  {
    date: '2026-12-09',
    title: 'Laboratorio di Palline di Natale per Bambini (ore 16:00)',
    summary:
      'Questo pomeriggio alle ore 16:00 in Villa Comunale, vicino alle casette di legno: creiamo insieme le palline di Natale per decorare L’Albero di Natale dei Bambini! Prenotazioni: 348 8577048.',
    tag: 'Oggi ore 16:00 · Laboratorio Bambini',
    image: '/eventi/laboratorio-palline-natale/locandina.jpg',
    slug: 'laboratorio-palline-di-natale',
  },
  {
    date: '2026-12-10',
    title: 'Holistic Yoga Walking (9:30–10:30) · Cristiana Vergari',
    summary:
      'Camminata olistica all’aria aperta con musica in cuffia (ore 9:30–10:30) insieme a Cristiana Vergari nel verde della Villa Comunale.',
    tag: 'Yoga & Benessere',
    image: '/eventi/yoga-cristiana-vergari/locandina-holistic-yoga-walking.jpg',
    slug: 'cristiana-vergari-yoga-villa-comunale',
  },
  {
    date: '2026-12-11',
    title: 'Spettacolo con i Falchi (17:00–20:00) · Yuna Lucky Owl',
    summary:
      'Dalle ore 17:00 alle 20:00 educazione ambientale, falconeria UNESCO e incontro ravvicinato con i rapaci insieme a Federico Quarta.',
    tag: 'Natura & Rapaci · 17:00–20:00',
    image: '/eventi/spettacolo-falchi/falco-pellegrino.jpg',
    slug: 'spettacolo-con-i-falchi',
  },
  {
    date: '2026-12-12',
    title: 'Mercatini, Visite Guidate & Musica dal Vivo · Metropolitan Trio',
    summary:
      'Mercatini di Natale, visite guidate nel parco (10:00–12:30 e 15:00–17:30) e concerto serale Christmas Edition del Metropolitan Trio.',
    tag: 'Musica Live & Mercatini',
    image: '/eventi/metropolitan-trio/locandina.jpg',
    slug: 'metropolitan-trio-christmas',
  },
  {
    date: '2026-12-13',
    title: 'Mercatini di Natale & Passeggiate con i Pony',
    summary:
      'Domenica in famiglia nella Villa Comunale tra le botteghe dei Mercatini dell’Artigianato Salentino e le passeggiate con i pony.',
    tag: 'Mercatini & Famiglie',
    image: '/eventi/passeggiata-pony/locandina-pony.png',
    slug: 'passeggiata-con-i-pony',
  },
  {
    date: '2026-12-15',
    title: 'Holistic Yoga Walking (9:30 e 19:00) & Yoga Bambini (17:00–18:00)',
    summary:
      'Appuntamenti benessere in Villa con Cristiana Vergari: Holistic Yoga Walking (9:30–10:30 e 19:00–20:00) e Yoga Bambini (17:00–18:00).',
    tag: 'Yoga & Benessere',
    image: '/eventi/yoga-cristiana-vergari/locandina-holistic-yoga-walking.jpg',
    slug: 'cristiana-vergari-yoga-villa-comunale',
  },
  {
    date: '2026-12-17',
    title: 'Holistic Yoga Walking (9:30–10:30) · Cristiana Vergari',
    summary:
      'Sessione mattutina (ore 9:30–10:30) di camminata olistica, respirazione consapevole e postura nei viali della Villa Comunale.',
    tag: 'Yoga & Benessere',
    image: '/eventi/yoga-cristiana-vergari/locandina-holistic-yoga-walking.jpg',
    slug: 'cristiana-vergari-yoga-villa-comunale',
  },
  {
    date: '2026-12-19',
    title: 'Mercatini, Visite Guidate, Yoga Bambini & Le Circostanze Live',
    summary:
      'Mercatini di Natale, visite guidate (10:00–12:30 e 15:00–17:30), laboratorio Yoga Bambini e musica dal vivo con Le Circostanze.',
    tag: 'Musica Live & Mercatini',
    image: '/eventi/le-circostanze/locandina.jpg',
    slug: 'le-circostanze',
  },
  {
    date: '2026-12-20',
    title: 'RUNCORE Christmas Run, Mercatini di Natale & Passeggiate con i Pony',
    summary:
      'Mattina con la corsa natalizia solidale di 5 km e, per tutta la giornata, Mercatini di Natale e passeggiate domenicali con i pony.',
    tag: 'Famiglie, Sport & Mercatini',
    image: '/eventi/runcore-christmas-run/locandina.png',
    slug: 'runcore-christmas-run',
  },
  {
    date: '2026-12-23',
    title: 'Mercatini di Natale & Apertura Villaggio di Babbo Natale',
    summary:
      'Prende il via Il Villaggio di Babbo Natale (23–27 dicembre) insieme ai Mercatini di Natale tra luminarie, racconti e incontri per i bambini.',
    tag: 'Villaggio di Babbo Natale',
    image: '/eventi/villaggio-babbo-natale/locandina.jpg',
    slug: 'villaggio-di-babbo-natale',
  },
  {
    date: '2026-12-24',
    title: 'Vigilia nel Villaggio di Babbo Natale & Spettacolo con i Falchi (17:00–20:00)',
    summary:
      'Mercatini di Natale, Villaggio di Babbo Natale e, dalle 17:00 alle 20:00, Spettacolo con i falchi insieme a Yuna Lucky Owl.',
    tag: 'Vigilia in Villa',
    image: '/eventi/spettacolo-falchi/falco-pellegrino.jpg',
    slug: 'villaggio-di-babbo-natale',
  },
  {
    date: '2026-12-25',
    title: 'Natale in Villa · Mercatini di Natale & Villaggio di Babbo Natale',
    summary:
      'Giorno di Natale nella Villa Comunale di Lecce tra le casette dei Mercatini di Natale e la magia del Villaggio di Babbo Natale.',
    tag: 'Giorno di Natale',
    image: '/eventi/villaggio-babbo-natale/locandina.jpg',
    slug: 'villaggio-di-babbo-natale',
  },
  {
    date: '2026-12-26',
    title: 'Santo Stefano · Villaggio di Babbo Natale & Musica Live THE DYTT',
    summary:
      'Mercatini di Natale, Villaggio di Babbo Natale e grande concerto serale di Santo Stefano con la musica dal vivo dei The Dytt.',
    tag: 'Musica Live · The Dytt',
    image: '/eventi/the-dytt/locandina.jpg',
    slug: 'the-dytt',
  },
  {
    date: '2026-12-27',
    title: 'Villaggio di Babbo Natale, Passeggiate con i Pony & Yoga Bambini',
    summary:
      'Mercatini di Natale, ultima giornata del Villaggio di Babbo Natale, passeggiate con i pony e laboratorio Yoga Bambini.',
    tag: 'Famiglie & Bambini',
    image: '/eventi/villaggio-babbo-natale/locandina.jpg',
    slug: 'villaggio-di-babbo-natale',
  },
  {
    date: '2026-12-28',
    title: 'Laboratorio della Cartapesta, Holistic Yoga Walking & Lupiae Comix',
    summary:
      'Holistic Yoga Walking (9:30–10:30), Laboratorio della cartapesta (10:00–12:00 e 15:00–17:00) e appuntamento speciale con Lupiae Comix.',
    tag: 'Laboratori & Fumetto',
    image: '/eventi/villa-lab/locandina.jpg',
    slug: 'laboratorio-cartapesta-e-argilla',
  },
  {
    date: '2026-12-29',
    title: 'Laboratorio della Creta, Holistic Yoga Walking & Collettivo Monogatari Comics',
    summary:
      'Laboratorio della creta (10:00–12:00 e 15:00–17:00), Holistic Yoga Walking (10:00–11:00 e 19:00–20:00) e Collettivo Monogatari Comics.',
    tag: 'Laboratori & Fumetto',
    image: '/eventi/villa-lab/locandina.jpg',
    slug: 'laboratorio-cartapesta-e-argilla',
  },
  {
    date: '2026-12-30',
    title: 'Caccia al Tesoro (10:00–12:00) & Holistic Yoga Walking (9:30–10:30)',
    summary:
      'Mattinata di gioco tra i viali storici della Villa con la Caccia al tesoro (10:00–12:00) e Holistic Yoga Walking (9:30–10:30).',
    tag: 'Giochi & Benessere',
    image: '/eventi/natale-in-villa/locandina-natale-ufficiale.jpg',
    slug: 'un-natale-in-villa',
  },
  {
    date: '2026-12-31',
    title: 'Holistic Yoga Walking di San Silvestro (9:30–18:30)',
    summary:
      'Speciale giornata di fine anno all’aria aperta nella Villa Comunale di Lecce con Holistic Yoga Walking (9:30–18:30).',
    tag: 'Yoga & Benessere',
    image: '/eventi/yoga-cristiana-vergari/locandina-holistic-yoga-walking.jpg',
    slug: 'cristiana-vergari-yoga-villa-comunale',
  },
  {
    date: '2027-01-01',
    title: 'Capodanno in Villa · Mercatini & Spettacolo con i Falchi (17:00–20:00)',
    summary:
      'Il nuovo anno si apre in Villa con i Mercatini di Natale e lo Spettacolo con i falchi dalle ore 17:00 alle 20:00.',
    tag: 'Capodanno in Villa',
    image: '/eventi/spettacolo-falchi/falco-pellegrino.jpg',
    slug: 'spettacolo-con-i-falchi',
  },
  {
    date: '2027-01-02',
    title: 'Mercatini, Laboratorio “La Calza Incalza” & Musica Live GROOVEJET',
    summary:
      'Mercatini di Natale, laboratorio creativo per la realizzazione della calza della Befana e musica dal vivo con i Groovejet.',
    tag: 'Musica Live · Groovejet',
    image: '/eventi/jam-session-in-villa/locandina.jpg',
    slug: 'musica-live-e-jam-session',
  },
  {
    date: '2027-01-03',
    title: 'Mercatini, Passeggiate con i Pony & Laboratorio Yoga Bambini (17:00–18:00)',
    summary:
      'Domenica per le famiglie con i Mercatini di Natale, le passeggiate con i pony e il Laboratorio Yoga Bambini (17:00–18:00).',
    tag: 'Famiglie & Bambini',
    image: '/eventi/passeggiata-pony/locandina-pony.png',
    slug: 'passeggiata-con-i-pony',
  },
  {
    date: '2027-01-04',
    title: 'Villa Lab · Laboratorio del Legno',
    summary:
      'Attività manuali e creative del legno dedicate ai bambini nella Villa Comunale di Lecce.',
    tag: 'Laboratori Bambini',
    image: '/eventi/villa-lab/locandina.jpg',
    slug: 'laboratorio-cartapesta-e-argilla',
  },
  {
    date: '2027-01-05',
    title: 'Villa Lab · Laboratorio della Creta aspettando l’Epifania',
    summary:
      'Laboratorio manuale della creta dedicato ai bambini aspettando la Festa dell’Epifania.',
    tag: 'Laboratori Bambini',
    image: '/eventi/villa-lab/locandina.jpg',
    slug: 'laboratorio-cartapesta-e-argilla',
  },
  {
    date: '2027-01-06',
    title: 'Epifania in Villa · Mercatini di Natale & Yoga Bambini (17:00–18:00)',
    summary:
      'Festa dell’Epifania nei Giardini Giuseppe Garibaldi con i Mercatini di Natale e il Laboratorio Yoga Bambini dalle 17:00 alle 18:00.',
    tag: 'Festa dell’Epifania',
    image: '/eventi/mercatini-artigianato/logo-mercatini.jpg',
    slug: 'mercatini-di-natale-in-villa',
  },
  {
    date: '2027-01-09',
    title: 'Musica dal Vivo in Villa Comunale',
    summary:
      'Appuntamento conclusivo del cartellone di Natale in Villa con musica dal vivo sotto le luci del parco.',
    tag: 'Musica Live',
    image: '/eventi/jam-session-in-villa/locandina.jpg',
    slug: 'musica-live-e-jam-session',
  },
];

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

/**
 * Restituisce i prossimi eventi ordinati cronologicamente a partire da oggi,
 * integrando eventuali nuovi eventi con data futura pubblicati dal pannello Admin.
 */
export function getUpcomingVillaEvents(apiArticles = [], now = new Date()) {
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayIso = toIsoLocal(startToday);

  const items = [];
  const coveredDatesAndSlugs = new Set();

  for (const ev of SCHEDULED_VILLA_DATES) {
    const effectiveEnd = parseLocalDay(ev.endDate || ev.date);
    if (effectiveEnd < startToday) continue;
    const displayDate = parseLocalDay(ev.date) < startToday ? todayIso : ev.date;
    coveredDatesAndSlugs.add(`${ev.slug}::${ev.date}`);
    items.push({
      id: `sched-${ev.date}-${ev.slug}`,
      date: displayDate,
      originalDate: ev.date,
      title: ev.title,
      summary: ev.summary,
      tag: ev.tag,
      image: ev.image,
      slug: ev.slug,
      secondarySlug: ev.secondarySlug || null,
      secondaryLabel: ev.secondaryLabel || null,
    });
  }

  // Integra eventuali nuovi eventi pubblicati da Admin non già presenti nelle date fisse
  const knownProgramSlugs = new Set(SCHEDULED_VILLA_DATES.map((d) => d.slug));
  knownProgramSlugs.add('un-natale-in-villa');

  for (const art of apiArticles) {
    if (art.type !== 'evento' || !art.event_start) continue;
    if (knownProgramSlugs.has(art.slug)) continue;
    const startIso = String(art.event_start).slice(0, 10);
    const endIso = art.event_end ? String(art.event_end).slice(0, 10) : startIso;
    if (parseLocalDay(endIso) < startToday) continue;
    const displayDate = parseLocalDay(startIso) < startToday ? todayIso : startIso;
    const key = `${art.slug}::${startIso}`;
    if (coveredDatesAndSlugs.has(key)) continue;
    coveredDatesAndSlugs.add(key);

    items.push({
      id: `admin-${art.id}`,
      date: displayDate,
      originalDate: startIso,
      title: art.title,
      summary: art.subtitle || 'Appuntamento in programma nella Villa Comunale di Lecce.',
      tag: 'Evento in Villa',
      image:
        art.cover_url ||
        (Array.isArray(art.gallery_urls)
          ? art.gallery_urls[0]
          : (() => {
              try {
                const g = JSON.parse(art.gallery_urls || '[]');
                return Array.isArray(g) ? g[0] : null;
              } catch {
                return null;
              }
            })()) ||
        '/eventi/natale-in-villa/locandina-natale-ufficiale.jpg',
      slug: art.slug,
      secondarySlug: null,
      secondaryLabel: null,
    });
  }

  // Se siamo oltre le date fisse, genera i prossimi appuntamenti settimanali (Venerdì Yoga, Domenica Pony)
  if (items.length < 4) {
    for (let offset = 0; offset < 21 && items.length < 5; offset += 1) {
      const candidate = new Date(startToday);
      candidate.setDate(startToday.getDate() + offset);
      const iso = toIsoLocal(candidate);
      const dow = candidate.getDay(); // 5 = venerdì, 0 = domenica
      if (dow === 5 && !items.some((x) => x.date === iso)) {
        items.push({
          id: `weekly-yoga-${iso}`,
          date: iso,
          originalDate: iso,
          title: 'Yoga, Pilates & Yoga Bambini · Cristiana Vergari',
          summary:
            'Appuntamento settimanale del venerdì all’aria aperta nella Villa Comunale di Lecce.',
          tag: 'Tutti i Venerdì',
          image: '/eventi/yoga-cristiana-vergari/locandina-holistic-yoga-walking.jpg',
          slug: 'cristiana-vergari-yoga-villa-comunale',
        });
      } else if (dow === 0 && !items.some((x) => x.date === iso)) {
        items.push({
          id: `weekly-pony-${iso}`,
          date: iso,
          originalDate: iso,
          title: 'Passeggiata con i Pony in Villa',
          summary:
            'Appuntamento domenicale per bambini e famiglie nel verde dei Giardini Giuseppe Garibaldi.',
          tag: 'Tutte le Domeniche',
          image: '/eventi/passeggiata-pony/locandina-pony.png',
          slug: 'passeggiata-con-i-pony',
        });
      }
    }
  }

  items.sort((a, b) => a.date.localeCompare(b.date));
  return items;
}
