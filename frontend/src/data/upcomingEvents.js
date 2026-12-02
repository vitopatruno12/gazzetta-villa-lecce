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
    title: 'Mercatini di Natale & Passeggiate con i Pony',
    summary:
      'Domenica in famiglia nei Giardini Giuseppe Garibaldi tra gli stand dell’artigianato salentino e le passeggiate domenicali con i pony del Centro Ippico Colò.',
    tag: 'Mercatini & Famiglie',
    image: '/eventi/passeggiata-pony/locandina-pony.png',
    slug: 'passeggiata-con-i-pony',
  },
  {
    date: '2026-12-07',
    title: 'Villa Lab · Laboratorio del Legno per Bambini',
    summary:
      'Laboratori creativi e manuali dedicati ai bambini (turni ore 10:00–12:00 e 15:00–17:00) a cura di Diciottesimomeridiano APS.',
    tag: 'Laboratori Bambini',
    image: '/eventi/villa-lab/locandina.jpg',
    slug: 'laboratorio-cartapesta-e-argilla',
  },
  {
    date: '2026-12-08',
    title: 'Festa dell’Immacolata · Mercatini, Holistic Yoga Walking & Musica',
    summary:
      'Giornata di festa in Villa Comunale: Mercatini di Natale, Holistic Yoga Walking (9:30 e 19:00), Yoga Bambini, animazione per famiglie e Jam Session serale.',
    tag: 'Festa dell’Immacolata',
    image: '/eventi/jam-session-in-villa/locandina.jpg',
    slug: 'festa-immacolata-villa-comunale',
  },
  {
    date: '2026-12-10',
    title: 'Holistic Yoga Walking & Yoga Walking Child · Cristiana Vergari',
    summary:
      'Camminata olistica all’aria aperta con musica in cuffia (ore 9:30–10:30) insieme a Cristiana Vergari nel verde della Villa Comunale.',
    tag: 'Yoga & Benessere',
    image: '/eventi/yoga-cristiana-vergari/locandina-holistic-yoga-walking.jpg',
    slug: 'cristiana-vergari-yoga-villa-comunale',
  },
  {
    date: '2026-12-11',
    title: 'Spettacolo e Incontro con i Falchi · Yuna Lucky Owl',
    summary:
      'Educazione ambientale, falconeria UNESCO e incontro ravvicinato con Aquila delle steppe, Gufo bengalese e Falco pellegrino insieme a Federico Quarta.',
    tag: 'Natura & Rapaci',
    image: '/eventi/spettacolo-falchi/falco-pellegrino.jpg',
    slug: 'spettacolo-con-i-falchi',
  },
  {
    date: '2026-12-12',
    title: 'Mercatini di Natale, Visite Guidate & Metropolitan Trio Live',
    summary:
      'Botteghe dell’artigianato salentino, visite guidate nel parco e, in serata, il concerto Christmas Edition del Metropolitan Trio tra soul, jazz e classici natalizi.',
    tag: 'Musica Live & Mercatini',
    image: '/eventi/metropolitan-trio/locandina.jpg',
    slug: 'metropolitan-trio-christmas',
  },
  {
    date: '2026-12-13',
    title: 'Mercatini di Natale, Laboratorio della Ghirlanda & Passeggiate con i Pony',
    summary:
      'Domenica tra artigianato salentino, laboratorio creativo della ghirlanda natalizia e passeggiate con i pony per i più piccoli.',
    tag: 'Famiglie & Laboratori',
    image: '/eventi/passeggiata-pony/locandina-pony.png',
    slug: 'passeggiata-con-i-pony',
  },
  {
    date: '2026-12-15',
    title: 'Holistic Yoga Walking & Yoga Bambini · Cristiana Vergari',
    summary:
      'Doppio appuntamento benessere in Villa (ore 9:30–10:30 e 19:00–20:00) e attività Yoga Bambini Educational.',
    tag: 'Yoga & Benessere',
    image: '/eventi/yoga-cristiana-vergari/locandina-holistic-yoga-walking.jpg',
    slug: 'cristiana-vergari-yoga-villa-comunale',
  },
  {
    date: '2026-12-17',
    title: 'Holistic Yoga Walking · Cristiana Vergari',
    summary:
      'Sessione mattutina (ore 9:30–10:30) di camminata olistica, respirazione consapevole e postura nei viali della Villa Comunale.',
    tag: 'Yoga & Benessere',
    image: '/eventi/yoga-cristiana-vergari/locandina-holistic-yoga-walking.jpg',
    slug: 'cristiana-vergari-yoga-villa-comunale',
  },
  {
    date: '2026-12-19',
    title: 'Mercatini, Visite Guidate, Yoga Bambini & Le Circostanze Live Show',
    summary:
      'Sabato prenatalizio con mercatini artigianali, visite guidate, laboratorio Yoga Bambini e il grande concerto serale de Le Circostanze.',
    tag: 'Musica Live & Mercatini',
    image: '/eventi/le-circostanze/locandina.jpg',
    slug: 'le-circostanze',
  },
  {
    date: '2026-12-20',
    title: 'RUNCORE Christmas Run, Mercatini & Passeggiate con i Pony',
    summary:
      'Ore 8:00 ritrovo per la corsa natalizia solidale di 5 km gratuita; per tutta la giornata Mercatini dell’Artigianato e passeggiate con i pony.',
    tag: 'Sport, Solidarietà & Famiglie',
    image: '/eventi/runcore-christmas-run/locandina.png',
    slug: 'runcore-christmas-run',
  },
  {
    date: '2026-12-23',
    title: 'Apertura Il Villaggio di Babbo Natale · Mercatini e Laboratori',
    summary:
      'Prende il via Il Villaggio di Babbo Natale (23–27 dicembre): incontro dal vivo con Babbo Natale, spazi fotografici, letture animate e laboratori creativi.',
    tag: 'Villaggio di Babbo Natale',
    image: '/eventi/villaggio-babbo-natale/locandina.jpg',
    slug: 'villaggio-di-babbo-natale',
  },
  {
    date: '2026-12-24',
    title: 'Vigilia nel Villaggio di Babbo Natale & Spettacolo con i Falchi',
    summary:
      'Vigilia di Natale in Villa con la Casa di Babbo Natale, i Mercatini e l’incontro ravvicinato con i rapaci di Yuna Lucky Owl.',
    tag: 'Vigilia in Villa',
    image: '/eventi/spettacolo-falchi/falco-pellegrino.jpg',
    slug: 'villaggio-di-babbo-natale',
  },
  {
    date: '2026-12-25',
    title: 'Natale in Villa · Villaggio di Babbo Natale & Animazione Famiglie',
    summary:
      'Giorno di Natale tra luminarie, Villaggio di Babbo Natale, Mercatini dell’Artigianato e animazione dedicata alle famiglie.',
    tag: 'Giorno di Natale',
    image: '/eventi/villaggio-babbo-natale/locandina.jpg',
    slug: 'villaggio-di-babbo-natale',
  },
  {
    date: '2026-12-26',
    title: 'Santo Stefano · Villaggio di Babbo Natale, Musica Live & Jam Session',
    summary:
      'Prosegue Il Villaggio di Babbo Natale con i mercatini e la grande serata musicale dal vivo di Santo Stefano davanti alla cassa armonica.',
    tag: 'Musica Live & Famiglie',
    image: '/eventi/jam-session-in-villa/locandina.jpg',
    slug: 'musica-live-e-jam-session',
  },
  {
    date: '2026-12-27',
    title: 'Villaggio di Babbo Natale, Passeggiate con i Pony & Yoga Bambini',
    summary:
      'Ultima giornata del Villaggio di Babbo Natale con mercatini, passeggiate domenicali sui pony e laboratorio Yoga Bambini.',
    tag: 'Famiglie & Bambini',
    image: '/eventi/villaggio-babbo-natale/locandina.jpg',
    slug: 'villaggio-di-babbo-natale',
  },
  {
    date: '2026-12-28',
    title: 'Villa Lab · Laboratorio della Cartapesta & Holistic Yoga Walking',
    summary:
      'Mattina con Holistic Yoga Walking (9:30–10:30) e laboratori creativi di cartapesta leccese per bambini (10:00–12:00 e 15:00–17:00).',
    tag: 'Laboratori & Yoga',
    image: '/eventi/villa-lab/locandina.jpg',
    slug: 'laboratorio-cartapesta-e-argilla',
  },
  {
    date: '2026-12-29',
    title: 'Villa Lab · Laboratorio della Creta & Holistic Yoga Walking',
    summary:
      'Laboratori manuali di modellazione della creta per bambini e sessioni di Holistic Yoga Walking (10:00–11:00 e 19:00–20:00).',
    tag: 'Laboratori & Yoga',
    image: '/eventi/villa-lab/locandina.jpg',
    slug: 'laboratorio-cartapesta-e-argilla',
  },
  {
    date: '2026-12-30',
    title: 'Caccia al Tesoro in Villa & Holistic Yoga Walking',
    summary:
      'Giornata di gioco e scoperta tra i viali storici della Villa Comunale con la Caccia al Tesoro per famiglie e Holistic Yoga Walking.',
    tag: 'Giochi & Famiglie',
    image: '/eventi/natale-in-villa/locandina-natale-ufficiale.jpg',
    slug: 'un-natale-in-villa',
  },
  {
    date: '2026-12-31',
    title: 'Holistic Yoga Walking di San Silvestro · Cristiana Vergari',
    summary:
      'Ultimo appuntamento dell’anno all’aria aperta per salutare il 2026 tra benessere, movimento e respiro consapevole in Villa.',
    tag: 'Yoga & Benessere',
    image: '/eventi/yoga-cristiana-vergari/locandina-holistic-yoga-walking.jpg',
    slug: 'cristiana-vergari-yoga-villa-comunale',
  },
  {
    date: '2027-01-01',
    title: 'Capodanno in Villa · Mercatini, Spettacolo con i Falchi & Jam Session',
    summary:
      'Il 2027 inizia nei Giardini Garibaldi con Mercatini di Natale, attività creative, incontro con i rapaci e Jam Session musicale.',
    tag: 'Capodanno in Villa',
    image: '/eventi/spettacolo-falchi/falco-pellegrino.jpg',
    slug: 'spettacolo-con-i-falchi',
  },
  {
    date: '2027-01-02',
    title: 'Mercatini di Natale, Attività Creative & Jam Session in Villa',
    summary:
      'Sabato di festa tra gli stand dell’artigianato salentino, laboratori con la creta e serata di musica dal vivo e jam session.',
    tag: 'Musica Live & Mercatini',
    image: '/eventi/jam-session-in-villa/locandina.jpg',
    slug: 'musica-live-e-jam-session',
  },
  {
    date: '2027-01-03',
    title: 'Mercatini, Passeggiate con i Pony, Jam Session & Yoga Bambini',
    summary:
      'Domenica ricca di appuntamenti per tutta la famiglia tra pony, laboratori creativi, Yoga Bambini e musica dal vivo.',
    tag: 'Famiglie & Musica',
    image: '/eventi/passeggiata-pony/locandina-pony.png',
    slug: 'passeggiata-con-i-pony',
  },
  {
    date: '2027-01-04',
    title: 'Villa Lab · Laboratorio del Legno aspettando l’Epifania',
    summary:
      'Attività manuali e creative dedicate ai bambini (ore 10:00–12:00 e 15:00–17:00) nella Villa Comunale di Lecce.',
    tag: 'Laboratori Bambini',
    image: '/eventi/villa-lab/locandina.jpg',
    slug: 'laboratorio-cartapesta-e-argilla',
  },
  {
    date: '2027-01-05',
    title: 'Villa Lab · Laboratorio della Creta e Cartapesta',
    summary:
      'Ultima giornata dei laboratori invernali Villa Lab dedicati a cartapesta leccese e creta aspettando la Befana.',
    tag: 'Laboratori Bambini',
    image: '/eventi/villa-lab/locandina.jpg',
    slug: 'laboratorio-cartapesta-e-argilla',
  },
  {
    date: '2027-01-06',
    title: 'Festa dell’Epifania · Mercatini di Natale, Famiglie & Yoga Bambini',
    summary:
      'Gran festa dell’Epifania nei Giardini Giuseppe Garibaldi con i Mercatini dell’Artigianato Salentino, attività per famiglie e Yoga Bambini.',
    tag: 'Festa dell’Epifania',
    image: '/eventi/mercatini-artigianato/logo-mercatini.jpg',
    slug: 'mercatini-di-natale-in-villa',
  },
  {
    date: '2027-01-09',
    title: 'Serata Musicale & Jam Session in Villa',
    summary:
      'Appuntamento conclusivo del cartellone invernale di Jam Session in Villa con musica dal vivo sotto le luci del parco.',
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
      image: art.cover_url || '/eventi/natale-in-villa/locandina-natale-ufficiale.jpg',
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
