/**
 * Tassonomia SEO e metadati mirati per La Villa Comunale di Lecce (www.villacomunalelecce.it).
 * Costruita unendo le query principali richieste e l'analisi completa dei contenuti del portale.
 */

export const CORE_SEO_KEYWORDS = [
  // Parole chiave primarie richieste
  'eventi della Villa Comunale Lecce',
  'eventi Villa Comunale Lecce',
  'eventi alla Villa Comunale di Lecce',
  'passeggiate con pony',
  'passeggiate con pony Lecce',
  'passeggiata con i pony Villa Comunale Lecce',
  'volo con rapaci',
  'volo con rapaci Lecce',
  'spettacolo con i rapaci Lecce',
  'spettacolo con i falchi Villa Comunale',
  'falconeria Lecce',
  'serate musicali',
  'serate musicali Lecce',
  'serate musicali Villa Comunale Lecce',
  'jam session',
  'jam session Lecce',
  'jam session Villa Comunale Lecce',

  // Identità del luogo e ricerche locali Lecce / Salento
  'Villa Comunale di Lecce',
  'Villa Comunale Lecce',
  'Giardini pubblici Giuseppe Garibaldi Lecce',
  'Villa Giuseppe Garibaldi Lecce',
  'cosa fare a Lecce',
  'eventi Lecce oggi',
  'eventi weekend Lecce',
  'eventi gratuiti Lecce',
  'eventi Salento',

  // Natale, mercatini e festività
  'Natale in Villa',
  'Natale in Villa Lecce',
  'eventi Natale Lecce 2026',
  'Presepe Contemporaneo Lecce',
  'Presepe Contemporaneo Villa Comunale Lecce',
  'Presepe Contemporaneo Stefania Quarta',
  'Mercatini di Natale Lecce',
  'Mercatini dell’Artigianato Salentino',
  'Villaggio di Babbo Natale Lecce',
  'Festa dell’Immacolata Lecce',
  'Epifania a Lecce',

  // Laboratori bambini, famiglie, benessere, sport e cultura
  'laboratori creativi bambini Lecce',
  'Villa Lab Lecce',
  'laboratorio cartapesta leccese',
  'laboratorio argilla e creta bambini',
  'laboratorio del legno bambini Lecce',
  'laboratorio della ghirlanda Natale Lecce',
  'caccia al tesoro bambini Villa Comunale Lecce',
  'visite guidate Villa Comunale Lecce',
  'eventi per bambini e famiglie Lecce',
  'Yoga Villa Comunale Lecce',
  'Pilates all’aperto Lecce',
  'Holistic Yoga Walking Lecce',
  'Holistic Yoga Walking Child Lecce',
  'Yoga Bambini Lecce',
  'Cristiana Vergari Lecce',
  'Simona Quarta Lecce',
  'Simona Quarta Elevation Coach',
  'Leadership Realizzativa applicata allo Sport',
  'Stabilità in Campo Simona Quarta',
  'RUNCORE Christmas Run Lecce',
];

export const DEFAULT_SEO_KEYWORDS_STRING = CORE_SEO_KEYWORDS.join(', ');

/**
 * Metadati SEO ottimizzati per ciascuna categoria della pagina /sezione/evento e /foto
 */
export const CATEGORY_SEO_MAP = {
  tutti: {
    title:
      'Eventi della Villa Comunale Lecce – Calendario Natale in Villa, Serate Musicali, Jam Session, Pony e Rapaci',
    description:
      'Scopri tutti gli eventi della Villa Comunale di Lecce (Giardini Giuseppe Garibaldi): Natale in Villa, passeggiate con pony, volo e spettacolo con rapaci, serate musicali, jam session, mercatini di Natale, laboratori e yoga.',
    keywords: [
      'eventi della Villa Comunale Lecce',
      'eventi Villa Comunale Lecce',
      'calendario eventi Villa Comunale Lecce',
      'programma eventi Lecce',
      'Natale in Villa Lecce',
      'passeggiate con pony Lecce',
      'volo con rapaci Lecce',
      'serate musicali Lecce',
      'jam session Villa Comunale Lecce',
      'mercatini di Natale Lecce',
      'laboratori bambini Villa Comunale Lecce',
      'yoga Villa Comunale Lecce',
      'Giardini pubblici Giuseppe Garibaldi Lecce',
    ].join(', '),
  },
  'presepe-contemporaneo': {
    title:
      'Presepe Contemporaneo Villa Comunale Lecce – A cura di Stefania Quarta (Quarta Store & Casa Quarta)',
    description:
      'Scopri la sezione Presepe Contemporaneo nella Villa Comunale Giuseppe Garibaldi di Lecce durante Natale in Villa, curata da Stefania Quarta (Quarta Store & Casa Quarta): arte, tradizione e creatività.',
    keywords: [
      'Presepe Contemporaneo Lecce',
      'Presepe Contemporaneo Villa Comunale Lecce',
      'Presepe Contemporaneo Stefania Quarta',
      'Stefania Quarta Lecce',
      'Quarta Store Lecce',
      'Casa Quarta Lecce',
      'Natale in Villa Lecce',
      'eventi della Villa Comunale Lecce',
      'Giardini pubblici Giuseppe Garibaldi Lecce',
    ].join(', '),
  },
  'sport-e-crescita': {
    title:
      'Sport e Crescita Villa Comunale Lecce – Simona Quarta · Elevation™ Coach (Leadership Realizzativa)',
    description:
      'Scopri la sezione Sport e Crescita nella Villa Comunale Giuseppe Garibaldi di Lecce con Simona Quarta · Elevation™ Coach: Leadership Realizzativa applicata allo Sport, il metodo Stabilità in Campo™ e incontri per ragazzi, genitori, atleti e società sportive.',
    keywords: [
      'Sport e Crescita Villa Comunale Lecce',
      'Simona Quarta',
      'Simona Quarta Elevation Coach',
      'Leadership Realizzativa applicata allo Sport',
      'Stabilità in Campo Simona Quarta',
      'sport e crescita personale Lecce',
      'simonaquartalrs',
      'eventi della Villa Comunale Lecce',
    ].join(', '),
  },
  mercatini: {
    title:
      'Mercatini di Natale Villa Comunale Lecce – Artigianato Salentino ed Eventi di Natale in Villa',
    description:
      'Date e orari dei Mercatini di Natale e dell’Artigianato Salentino nella Villa Comunale Giuseppe Garibaldi di Lecce: pietra leccese, cartapesta, idee regalo fatte a mano, Festa dell’Immacolata, Villaggio di Babbo Natale ed Epifania.',
    keywords: [
      'mercatini di Natale Lecce',
      'mercatini di Natale Villa Comunale Lecce',
      'Mercatini dell’Artigianato Salentino',
      'Diciottesimomeridiano Lecce',
      'artigianato salentino fatto a mano',
      'pietra leccese e cartapesta',
      'eventi della Villa Comunale Lecce',
      'Natale in Villa Lecce',
      'Festa dell’Immacolata Lecce',
      'Epifania Villa Comunale Lecce',
    ].join(', '),
  },
  musica: {
    title:
      'Serate Musicali e Jam Session Villa Comunale Lecce – Concerti e Musica Live',
    description:
      'Serate musicali, jam session e concerti dal vivo negli eventi della Villa Comunale Giuseppe Garibaldi di Lecce: NiteCity, Metropolitan Trio, Le Circostanze, TRH This, The Dytt e musica live ogni sabato.',
    keywords: [
      'serate musicali',
      'serate musicali Lecce',
      'serate musicali Villa Comunale Lecce',
      'jam session',
      'jam session Lecce',
      'jam session Villa Comunale Lecce',
      'concerti Villa Comunale Lecce',
      'musica dal vivo Lecce',
      'eventi musicali Villa Comunale Lecce',
      'eventi della Villa Comunale Lecce',
      'NiteCity Lecce',
      'Metropolitan Trio Lecce',
      'Le Circostanze Lecce',
      'The Dytt Lecce',
    ].join(', '),
  },
  laboratori: {
    title:
      'Laboratori Creativi Villa Comunale Lecce – Villa Lab Cartapesta, Argilla, Terracotta e Creta',
    description:
      'Laboratori creativi per bambini e famiglie tra gli eventi della Villa Comunale di Lecce: Villa Lab di cartapesta leccese, terracotta, argilla e creta durante Natale in Villa.',
    keywords: [
      'laboratori Villa Comunale Lecce',
      'Villa Lab Lecce',
      'laboratori creativi bambini Lecce',
      'laboratorio cartapesta Lecce',
      'laboratorio argilla e creta Lecce',
      'laboratorio terracotta bambini Lecce',
      'eventi della Villa Comunale Lecce',
      'attività per bambini Natale Lecce',
    ].join(', '),
  },
  yoga: {
    title:
      'Yoga, Pilates e Holistic Yoga Walking – Villa Comunale Lecce con Cristiana Vergari',
    description:
      'Ogni venerdì tra gli eventi della Villa Comunale Giuseppe Garibaldi di Lecce: Yoga, Pilates, Holistic Yoga Walking con cuffie e Yoga Bambini Educational con Cristiana Vergari.',
    keywords: [
      'yoga Villa Comunale Lecce',
      'pilates Villa Comunale Lecce',
      'Holistic Yoga Walking Lecce',
      'camminata olistica cuffie Lecce',
      'Yoga Bambini Lecce',
      'Yoga Bambini Educational',
      'Cristiana Vergari Lecce',
      'benessere all’aperto Lecce',
      'eventi della Villa Comunale Lecce',
    ].join(', '),
  },
  famiglie: {
    title:
      'Passeggiate con Pony, Volo con Rapaci ed Eventi Famiglie – Villa Comunale Lecce',
    description:
      'Eventi per famiglie e bambini nella Villa Comunale di Lecce: passeggiate con pony ogni domenica, educazione ambientale e volo con rapaci (falchi, aquila e gufo), Villaggio di Babbo Natale e Christmas Run.',
    keywords: [
      'passeggiate con pony',
      'passeggiate con pony Lecce',
      'passeggiata con i pony Villa Comunale Lecce',
      'volo con rapaci',
      'volo con rapaci Lecce',
      'spettacolo con i rapaci Lecce',
      'spettacolo con i falchi Villa Comunale Lecce',
      'falconeria Lecce',
      'Yuna Lucky Owl',
      'eventi per bambini e famiglie Lecce',
      'Villaggio di Babbo Natale Lecce',
      'RUNCORE Christmas Run Lecce',
      'eventi della Villa Comunale Lecce',
    ].join(', '),
  },
  villaggio: {
    title:
      'Il Villaggio di Babbo Natale a Lecce – Eventi della Villa Comunale (23–27 Dicembre)',
    description:
      'Dal 23 al 27 dicembre nella Villa Comunale Giuseppe Garibaldi di Lecce apre Il Villaggio di Babbo Natale: incontro con Babbo Natale, laboratori creativi bambini, mercatini, spettacolo con i rapaci e musica live.',
    keywords: [
      'Villaggio di Babbo Natale Lecce',
      'Il Villaggio di Babbo Natale Villa Comunale Lecce',
      'Casa di Babbo Natale Lecce',
      'eventi Natale bambini Lecce',
      'eventi della Villa Comunale Lecce',
      'Giardini Giuseppe Garibaldi Lecce',
    ].join(', '),
  },
};

/**
 * Metadati SEO su misura per ogni singolo evento / articolo del sito
 */
export const ARTICLE_SEO_BY_SLUG = {
  'un-natale-in-villa': {
    seoTitle:
      'Natale in Villa Lecce – Programma Eventi della Villa Comunale: Mercatini, Pony, Rapaci, Serate Musicali e Jam Session',
    seoDescription:
      'Programma ufficiale di Natale in Villa (dicembre 2026 – gennaio 2027) tra gli eventi della Villa Comunale di Lecce: mercatini di Natale, Villaggio di Babbo Natale, passeggiate con pony, volo con rapaci, serate musicali, jam session, laboratori e yoga.',
    keywords: [
      'Natale in Villa',
      'Natale in Villa Lecce',
      'eventi della Villa Comunale Lecce',
      'programma Natale Lecce 2026',
      'mercatini di Natale Villa Comunale Lecce',
      'passeggiate con pony Lecce',
      'volo con rapaci Lecce',
      'serate musicali Villa Comunale Lecce',
      'jam session Lecce',
      'laboratori bambini Lecce',
      'Villaggio di Babbo Natale Lecce',
    ],
  },
  'passeggiata-con-i-pony': {
    seoTitle:
      'Passeggiate con Pony nella Villa Comunale di Lecce – Ogni Domenica per Bambini e Famiglie',
    seoDescription:
      'Passeggiate con pony tutte le domeniche nella Villa Comunale di Lecce (Giardini pubblici Giuseppe Garibaldi) con il Centro Ippico A.S.D. Colò: giri in sella sicuri per bambini.',
    keywords: [
      'passeggiate con pony',
      'passeggiata con i pony',
      'passeggiate con pony Lecce',
      'passeggiata con i pony Villa Comunale Lecce',
      'Centro Ippico ASD Colò',
      'pony per bambini Lecce',
      'giro sui pony Villa Comunale Lecce',
      'domenica con bambini Lecce',
      'attività con animali bambini Salento',
      'eventi della Villa Comunale Lecce',
    ],
  },
  'spettacolo-con-i-falchi': {
    seoTitle:
      'Volo con Rapaci e Spettacolo con i Falchi – Villa Comunale di Lecce | Yuna Lucky Owl',
    seoDescription:
      'Educazione ambientale, falconeria UNESCO, osservazione e volo con rapaci nella Villa Comunale di Lecce con Federico Quarta e Yuna Lucky Owl: Aquila delle steppe, Gufo bengalese e Falco pellegrino (11, 24 dicembre e 1 gennaio).',
    keywords: [
      'volo con rapaci',
      'volo con rapaci Lecce',
      'spettacolo con i rapaci Lecce',
      'spettacolo con i falchi Lecce',
      'rapaci Villa Comunale Lecce',
      'falconeria Lecce',
      'educazione ambientale rapaci Salento',
      'Yuna Lucky Owl',
      'Federico Quarta falconeria',
      'aquila delle steppe gufo bengalese falco pellegrino',
      'eventi della Villa Comunale Lecce',
    ],
  },
  'musica-live-e-jam-session': {
    seoTitle:
      'Serate Musicali e Jam Session nella Villa Comunale di Lecce – Musica Live e Concerti',
    seoDescription:
      'Serate musicali, concerti gratuiti all’aperto e jam session dal vivo nella Villa Comunale Giuseppe Garibaldi di Lecce: tutti i sabati di dicembre e inizio gennaio con band salentine e improvvisazione live.',
    keywords: [
      'serate musicali',
      'serate musicali Lecce',
      'serate musicali Villa Comunale Lecce',
      'jam session',
      'jam session Lecce',
      'jam session Villa Comunale Lecce',
      'musica live Villa Comunale Lecce',
      'concerti Natale Lecce',
      'musica dal vivo Salento',
      'eventi della Villa Comunale Lecce',
    ],
  },
  'mercatini-di-natale-in-villa': {
    seoTitle:
      'Mercatini di Natale e dell’Artigianato Salentino – Villa Comunale di Lecce',
    seoDescription:
      'Mercatini di Natale nella Villa Comunale di Lecce a cura di Diciottesimomeridiano APS: vero fatto a mano salentino tra pietra leccese, cartapesta, ceramiche, tombolo e idee regalo dal 5 dicembre al 6 gennaio.',
    keywords: [
      'mercatini di Natale Lecce',
      'Mercatini dell’Artigianato Salentino',
      'mercatini Villa Comunale Lecce',
      'Diciottesimomeridiano APS Lecce',
      'artigianato salentino Natale',
      'pietra leccese cartapesta ceramiche',
      'eventi della Villa Comunale Lecce',
    ],
  },
  'laboratorio-cartapesta-e-argilla': {
    seoTitle:
      'Villa Lab – Laboratori Creativi di Cartapesta, Terracotta, Argilla e Creta per Bambini | Villa Comunale Lecce',
    seoDescription:
      'Laboratori creativi per bambini (dai 6 anni) nella Villa Comunale di Lecce con Villa Lab: modellazione di cartapesta leccese, terracotta, argilla e creta a dicembre e gennaio.',
    keywords: [
      'laboratori creativi bambini Lecce',
      'Villa Lab Lecce',
      'laboratorio cartapesta leccese bambini',
      'laboratorio argilla e creta Lecce',
      'laboratorio terracotta Villa Comunale Lecce',
      'eventi per bambini Natale Lecce',
      'eventi della Villa Comunale Lecce',
    ],
  },
  'villaggio-di-babbo-natale': {
    seoTitle:
      'Il Villaggio di Babbo Natale a Lecce – Villa Comunale Giuseppe Garibaldi (23–27 Dicembre)',
    seoDescription:
      'Dal 23 al 27 dicembre nella Villa Comunale di Lecce apre Il Villaggio di Babbo Natale: incontro con Babbo Natale, laboratori bambini, mercatini, volo e incontro con i rapaci (24 dic) e serate musicali con jam session (26 dic).',
    keywords: [
      'Villaggio di Babbo Natale Lecce',
      'Babbo Natale Villa Comunale Lecce',
      'eventi Natale bambini Lecce',
      '24 dicembre rapaci Villa Comunale Lecce',
      'Santo Stefano musica live Lecce',
      'eventi della Villa Comunale Lecce',
    ],
  },
  'festa-immacolata-villa-comunale': {
    seoTitle:
      'Festa dell’Immacolata 8 Dicembre nella Villa Comunale di Lecce – Mercatini, Musica e Famiglie',
    seoDescription:
      'Cosa fare l’8 dicembre a Lecce: Festa dell’Immacolata Concezione nella Villa Comunale Giuseppe Garibaldi tra Mercatini di Natale, musica dal vivo e attività per bambini e famiglie.',
    keywords: [
      'Festa dell’Immacolata Lecce',
      '8 dicembre Lecce eventi',
      'cosa fare 8 dicembre Lecce',
      'Immacolata Villa Comunale Lecce',
      'mercatini 8 dicembre Lecce',
      'eventi della Villa Comunale Lecce',
    ],
  },
  'cristiana-vergari-yoga-villa-comunale': {
    seoTitle:
      'Yoga, Pilates, Holistic Yoga Walking e Yoga Bambini – Villa Comunale Lecce con Cristiana Vergari',
    seoDescription:
      'Appuntamenti settimanali di Yoga, Pilates, Holistic Yoga Walking con musica in cuffia e Yoga Bambini Educational (riconosciuto MIM) nella Villa Comunale di Lecce con Cristiana Vergari.',
    keywords: [
      'Yoga Villa Comunale Lecce',
      'Pilates all’aperto Lecce',
      'Holistic Yoga Walking Lecce',
      'Cristiana Vergari Yoga Lecce',
      'Yoga Bambini Educational Lecce',
      'benessere parco Lecce',
      'eventi della Villa Comunale Lecce',
    ],
  },
  'runcore-christmas-run': {
    seoTitle:
      'RUNCORE Give More · Christmas Run Lecce – Corsa Natalizia 5 km nella Villa Comunale',
    seoDescription:
      'Domenica 20 dicembre nella Villa Comunale di Lecce: RUNCORE Give More Christmas Run, corsa natalizia gratuita e non competitiva di 5 km con raccolta solidale nel centro storico di Lecce.',
    keywords: [
      'RUNCORE Christmas Run Lecce',
      'corsa di Natale Lecce',
      'corsa 5 km Villa Comunale Lecce',
      'evento sportivo solidale Lecce',
      '20 dicembre eventi Lecce',
      'eventi della Villa Comunale Lecce',
    ],
  },
  'nitecity': {
    seoTitle:
      'NiteCity in Concerto (Ciki Forchetti) – Serate Musicali e Live nella Villa Comunale di Lecce',
    seoDescription:
      'Sabato 5 dicembre NiteCity di Ciki Forchetti inaugura le serate musicali e jam session nella Villa Comunale di Lecce tra dance anni ’70 e ’80, pop, soul, funk e ritmi latini.',
    keywords: [
      'NiteCity Lecce',
      'Ciki Forchetti NiteCity',
      'concerto 5 dicembre Villa Comunale Lecce',
      'serate musicali Villa Comunale Lecce',
      'musica dance live Lecce',
      'eventi della Villa Comunale Lecce',
    ],
  },
  'metropolitan-trio-christmas': {
    seoTitle:
      'Metropolitan Trio Christmas Edition – Serata Musicale Jazz & Soul in Villa Comunale Lecce',
    seoDescription:
      'Sabato 12 dicembre il Metropolitan Trio (Giusy Colì, Paco Carrieri e Alessio Borgia) in concerto Christmas Edition per le serate musicali della Villa Comunale di Lecce.',
    keywords: [
      'Metropolitan Trio Lecce',
      'Giusy Colì Paco Carrieri Alessio Borgia',
      'concerto jazz soul Natale Lecce',
      'serate musicali Villa Comunale Lecce',
      '12 dicembre concerto Lecce',
      'eventi della Villa Comunale Lecce',
    ],
  },
  'le-circostanze': {
    seoTitle:
      'Le Circostanze in Concerto – Serate Musicali di Cantautorato e Pop-Rock Italiano in Villa Comunale Lecce',
    seoDescription:
      'Sabato 19 dicembre Le Circostanze suonano dal vivo nella Villa Comunale di Lecce: omaggio alla grande musica italiana dagli anni ’70 a oggi per le serate musicali natalizie.',
    keywords: [
      'Le Circostanze band Lecce',
      'concerto musica italiana Lecce',
      '19 dicembre concerto Villa Comunale Lecce',
      'serate musicali Villa Comunale Lecce',
      'eventi della Villa Comunale Lecce',
    ],
  },
  'the-dytt': {
    seoTitle:
      'The Dytt Live – La Jam del Caffè del Teatro | Foto, Video, Blues, Funk, Soul & Rock a Lecce',
    seoDescription:
      'The Dytt dal vivo per La Jam del Caffè del Teatro a Lecce: locandina, foto della serata, jam session, rock ’n’ roll, blues, funk e soul con grandi classici italiani e internazionali.',
    keywords: [
      'The Dytt Lecce',
      'La Jam del Caffè del Teatro Lecce',
      'foto serata The Dytt Lecce',
      'jam session Lecce',
      'serate musicali blues funk Lecce',
      'musica live Lecce',
    ],
  },
  'jem-section-giardini-garibaldi': {
    seoTitle:
      'Jem Section ai Giardini Pubblici Giuseppe Garibaldi – Serate Musicali in Villa Comunale Lecce',
    seoDescription:
      'Tappe e serate musicali del gruppo Jem Section nei Giardini pubblici Giuseppe Garibaldi – Villa Comunale di Lecce.',
    keywords: [
      'Jem Section Lecce',
      'serate musicali Giardini Giuseppe Garibaldi',
      'jam session Villa Comunale Lecce',
      'eventi della Villa Comunale Lecce',
    ],
  },
  'stefania-quarta-casa-quarta': {
    seoTitle:
      'Presepe Contemporaneo Villa Comunale Lecce · Stefania Quarta (Quarta Store & Casa Quarta)',
    seoDescription:
      'Il Presepe Contemporaneo nella Villa Comunale di Lecce curato da Stefania Quarta (Quarta Store e Casa Quarta): percorso artistico, tradizione dal 1943 e creatività nei Giardini Giuseppe Garibaldi.',
    keywords: [
      'Presepe Contemporaneo Lecce',
      'Presepe Contemporaneo Villa Comunale Lecce',
      'Stefania Quarta Presepe Contemporaneo',
      'Quarta Store Lecce',
      'Casa Quarta Lecce',
      'Stefania Quarta Lecce',
      'Natale in Villa Lecce',
    ],
  },
  'simona-quarta-elevation-coach': {
    seoTitle:
      'Simona Quarta · Elevation™ Coach | Leadership Realizzativa applicata allo Sport – Villa Comunale di Lecce',
    seoDescription:
      'Simona Quarta, Elevation™ Coach e Trainer di Leadership Realizzativa applicata allo Sport a Lecce: il metodo Stabilità in Campo™ per atleti, allenatori, famiglie e società sportive e gli incontri nella Villa Comunale di Lecce.',
    keywords: [
      'Simona Quarta',
      'Simona Quarta Lecce',
      'Simona Quarta Elevation Coach',
      'Leadership Realizzativa applicata allo Sport',
      'Stabilità in Campo',
      'Club Stabilità in Campo',
      'simonaquartalrs',
      'coaching sportivo Lecce',
      'Villa Comunale di Lecce',
    ],
  },
  'nuovo-volto-villa-comunale-lecce': {
    seoTitle:
      'Nuovo Volto per la Villa Comunale di Lecce – Progetto di Riqualificazione Giardini Garibaldi',
    seoDescription:
      'Presentato a Palazzo Carafa il progetto per il nuovo volto della Villa Comunale di Lecce (Giardini pubblici Giuseppe Garibaldi): ludoteca, bar, ristorante, aree gioco e spazi eventi.',
    keywords: [
      'nuovo volto Villa Comunale Lecce',
      'riqualificazione Villa Comunale Lecce',
      'progetto Giardini Giuseppe Garibaldi Lecce',
      'Palazzo Carafa Villa Comunale Lecce',
      'cronaca Villa Comunale Lecce',
    ],
  },
};

/**
 * Restituisce titolo, descrizione e keywords SEO arricchiti per un articolo/evento.
 */
export function buildArticleSeo(article) {
  if (!article) return null;
  const custom = ARTICLE_SEO_BY_SLUG[article.slug];

  const cleanBody = String(article.body || '')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !/^(Link|Riferimenti|I miei riferimenti|Sito web:|Facebook:|Instagram:)/i.test(l))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();

  const fallbackDesc = [article.subtitle, cleanBody]
    .filter(Boolean)
    .join(' — ')
    .slice(0, 165);

  const title = custom?.seoTitle || `${article.title} – Eventi e Notizie Villa Comunale di Lecce`;
  const description = custom?.seoDescription || fallbackDesc || article.title;
  const keywordsList = [
    ...(custom?.keywords || [article.title]),
    'eventi della Villa Comunale Lecce',
    'Villa Comunale di Lecce',
    'Giardini pubblici Giuseppe Garibaldi Lecce',
  ];
  const uniqueKeywords = [...new Set(keywordsList.filter(Boolean))].join(', ');

  return { title, description, keywords: uniqueKeywords };
}
