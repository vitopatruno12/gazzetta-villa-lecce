import { useEffect, useState } from 'react';
import { Badge, Col, Container, Modal, Row, Spinner } from 'react-bootstrap';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { apiGet } from '../api/client';
import FacebookVideo from '../components/FacebookVideo';
import PageAside from '../components/PageAside';
import SeoHead, { SITE_URL } from '../components/SeoHead';
import {
  EVENT_CATEGORIES,
  categoryLabelOf,
  entryMatchesCategory,
  inferCategoriesForArticle,
  matchesEventCategory,
} from '../data/eventsCalendar';
import { sortArticlesByRecency, sortEventsForListing } from '../data/contentSort';
import { CATEGORY_SEO_MAP } from '../data/seoKeywords';
import { typeLabel } from '../data/typeLabels';
import {
  flattenCalendarEntries,
  mapDayStatusRows,
  statusForArticle,
  statusForDate,
  statusLabel,
} from '../data/eventDayStatus';
import LocandinaStamp from '../components/LocandinaStamp';

const SECTION_TITLES = {
  notizia: 'News e Notizie',
  evento: 'Eventi',
  attrazione: 'Attrazioni & Divertimento · Giostre',
  avviso: 'Avvisi',
  sponsorizzato: 'Sponsorizzati',
};

function formatDay(value) {
  if (!value) return '';
  return new Date(value).toLocaleDateString('it-IT', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function eventWhen(article) {
  if (!article.event_start) return '';
  const start = formatDay(article.event_start);
  const end = formatDay(article.event_end);
  if (!end || end === start) return start;
  return `${start} – ${end}`;
}

function localIsoToday() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function toLocalIso(value) {
  if (!value) return '';
  const str = String(value);
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return str.slice(0, 10);
  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, '0');
  const d = String(parsed.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function nextUpcomingEvent(items) {
  const today = localIsoToday();
  const upcoming = items
    .filter((item) => item.event_start && toLocalIso(item.event_start) >= today)
    .sort((a, b) => toLocalIso(a.event_start).localeCompare(toLocalIso(b.event_start)));
  return upcoming[0] || null;
}

function extractEditorialParagraphs(body, maxChars = 1200) {
  if (!body) return [];
  const rawBlocks = String(body)
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .filter(
      (block) =>
        !/^(Link|Riferimenti|I miei riferimenti|Sito web:|Facebook:|Instagram:)/i.test(block)
    );

  const paragraphs = [];
  let count = 0;

  for (const block of rawBlocks) {
    const cleaned = block
      .split('\n')
      .filter((line) => !/^(Sito web:|Facebook:|Instagram:)/i.test(line.trim()))
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!cleaned) continue;

    if (count + cleaned.length > maxChars && paragraphs.length > 0) {
      const remaining = maxChars - count;
      if (remaining > 140) {
        const cut = cleaned.slice(0, remaining).replace(/\s+\S*$/, '');
        if (cut) paragraphs.push(`${cut}…`);
      }
      break;
    }

    paragraphs.push(cleaned);
    count += cleaned.length;
    if (paragraphs.length >= 5 || count >= maxChars) break;
  }

  return paragraphs;
}

function isInitiallyWide(url) {
  if (!url) return false;
  return (
    url.includes('yoga-cristiana-vergari/cover') ||
    url.includes('quarta-stefania/') ||
    url.includes('simona-quarta/') ||
    url.includes('/schede/') ||
    url.includes('locandina-natale') ||
    url.includes('natale-in-villa/locandina')
  );
}

function isForcedWidePoster(url) {
  if (!url) return false;
  return (
    url.includes('locandina-natale') ||
    url.includes('natale-in-villa/locandina')
  );
}

function articlePostersOf(article) {
  if (!article) return [];
  let explicit = [];
  if (article.cover_urls) {
    try {
      const parsed = Array.isArray(article.cover_urls)
        ? article.cover_urls
        : JSON.parse(article.cover_urls);
      if (Array.isArray(parsed)) explicit = parsed.filter(Boolean);
    } catch {
      explicit = [];
    }
  }
  const combined = [...new Set([...explicit, article.cover_url].filter(Boolean))];
  if (combined.length > 0) return combined;
  if (!article.gallery_urls) return [];
  try {
    const arr = Array.isArray(article.gallery_urls)
      ? article.gallery_urls
      : JSON.parse(article.gallery_urls);
    const first = Array.isArray(arr) ? arr.find(Boolean) : '';
    return first ? [first] : [];
  } catch {
    return [];
  }
}

function EventCardItem({ article: a, isEvents, isNext, onSelectCategory, dayStatusMap, calendarEntries }) {
  const posters = articlePostersOf(a);
  const [slideIdx, setSlideIdx] = useState(0);
  const safeIdx = posters.length ? slideIdx % posters.length : 0;
  const thumb = posters[safeIdx] || '';
  const dayStatus = statusForArticle(a, dayStatusMap, calendarEntries);
  const [wide, setWide] = useState(() => isInitiallyWide(thumb));
  const cats = isEvents ? inferCategoriesForArticle(a) : [];
  const paragraphs = extractEditorialParagraphs(a.body, 1180);
  const whenWhere = [eventWhen(a), a.location].filter(Boolean).join(' · ');

  const itemClass = [
    'news-item',
    isNext ? 'news-item-next' : '',
    thumb ? (wide ? 'news-item-wide' : 'news-item-float') : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <li className={itemClass}>
      {thumb && (
        <div className="news-thumb position-relative">
          <Link className="d-block" to={`/articolo/${a.slug}`}>
            <LocandinaStamp status={dayStatus}>
              <img
                src={thumb}
                alt={`${a.title} – Villa Comunale Lecce`}
                loading="lazy"
                decoding="async"
                onLoad={(e) => {
                  if (isForcedWidePoster(thumb)) {
                    setWide(true);
                    return;
                  }
                  const { naturalWidth, naturalHeight } = e.currentTarget;
                  if (naturalWidth && naturalHeight) {
                    setWide(naturalWidth / naturalHeight >= 1.15);
                  }
                }}
              />
            </LocandinaStamp>
          </Link>
          {posters.length > 1 && (
            <>
              <span className="media-card-carousel-count">
                Locandina {safeIdx + 1}/{posters.length}
              </span>
              <button
                type="button"
                className="media-card-carousel-btn is-prev"
                aria-label="Locandina precedente"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setSlideIdx((i) => (i - 1 + posters.length) % posters.length);
                }}
              >
                ‹
              </button>
              <button
                type="button"
                className="media-card-carousel-btn is-next"
                aria-label="Locandina successiva"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setSlideIdx((i) => (i + 1) % posters.length);
                }}
              >
                ›
              </button>
            </>
          )}
        </div>
      )}
      <div className="news-item-header">
        {isNext && <span className="news-item-kicker">Prossimo evento</span>}
        <div className="mb-1 d-flex flex-wrap align-items-center gap-1">
          <Badge className="badge-type">{typeLabel(a.type)}</Badge>
          {cats.slice(0, 3).map((cid) => (
            <button
              key={cid}
              type="button"
              className="calendar-cat-pill"
              onClick={() => onSelectCategory(cid)}
            >
              {categoryLabelOf(cid)}
            </button>
          ))}
        </div>
        <Link to={`/articolo/${a.slug}`} className="news-item-title">
          {a.title}
        </Link>
        {a.subtitle && <p className="news-item-deck">{a.subtitle}</p>}
      </div>

      {paragraphs.length > 0 && (
        <div className="news-item-excerpt">
          {paragraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      )}

      {a.video_url && <FacebookVideo url={a.video_url} />}

      <div className="news-item-footer">
        <span className="news-item-when">
          {whenWhere ||
            (a.type === 'attrazione'
              ? 'Presente in Villa · Lungo periodo'
              : a.published_at
                ? formatDay(a.published_at)
                : 'Villa Comunale di Lecce')}
        </span>
        <div className="d-flex flex-wrap align-items-center gap-3">
          {(isEvents || a.type === 'attrazione') && (
            <Link to={`/articolo/${a.slug}#recensioni`} className="news-item-review-link">
              ★ Recensisci
            </Link>
          )}
          <Link to={`/articolo/${a.slug}`} className="news-item-readmore">
            Leggi l’approfondimento →
          </Link>
        </div>
      </div>
    </li>
  );
}

export default function SectionPage() {
  const { type } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [articles, setArticles] = useState([]);
  const [calendars, setCalendars] = useState([]);
  const [dayStatusMap, setDayStatusMap] = useState({});
  const [loading, setLoading] = useState(true);

  const isEvents = type === 'evento';
  const [showCalendarPoster, setShowCalendarPoster] = useState(false);
  const [calendarPoster, setCalendarPoster] = useState({
    posterUrl: '/eventi/natale-in-villa/calendario-natale-ufficiale.jpg',
    allUrls: ['/eventi/natale-in-villa/calendario-natale-ufficiale.jpg'],
    title: 'Natale in Villa · Calendario Ufficiale',
  });
  const [zoomEntryPoster, setZoomEntryPoster] = useState(null);
  const todayIso = localIsoToday();
  const rawCategory = searchParams.get('categoria') || 'tutti';
  const selectedCategory = EVENT_CATEGORIES.some((c) => c.id === rawCategory)
    ? rawCategory
    : 'tutti';

  useEffect(() => {
    setLoading(true);
    const articlesReq = apiGet(`/api/articles?type=${encodeURIComponent(type)}&limit=150`)
      .then((rows) =>
        setArticles(
          (Array.isArray(rows) ? rows : []).filter((a) => a.slug !== 'video-sidebar-home')
        )
      )
      .catch(() => setArticles([]));
    const calendarReq = isEvents
      ? Promise.all([
          apiGet('/api/calendar')
            .then((rows) => setCalendars(Array.isArray(rows) ? rows : []))
            .catch(() => setCalendars([])),
          apiGet('/api/calendar/poster')
            .then((cfg) => {
              if (cfg && cfg.posterUrl) setCalendarPoster((prev) => ({ ...prev, ...cfg }));
            })
            .catch(() => {}),
        ])
      : Promise.resolve(setCalendars([]));
    const statusReq = apiGet('/api/calendar/day-status')
      .then((rows) => setDayStatusMap(mapDayStatusRows(rows)))
      .catch(() => setDayStatusMap({}));
    Promise.all([articlesReq, calendarReq, statusReq]).finally(() => setLoading(false));
  }, [type, isEvents]);

  function onSelectCategory(nextCategory) {
    if (!nextCategory || nextCategory === 'tutti') {
      setSearchParams({});
    } else {
      setSearchParams({ categoria: nextCategory });
    }
  }

  const visibleArticles = isEvents
    ? sortEventsForListing(articles).filter((a) =>
        matchesEventCategory(a, selectedCategory)
      )
    : sortArticlesByRecency(articles);

  const nextEvent = isEvents ? nextUpcomingEvent(visibleArticles) : null;

  const visibleCalendars = isEvents
    ? calendars
        .map((block) => ({
          ...block,
          entries: (block.entries || []).filter((entry) =>
            entryMatchesCategory(entry, selectedCategory)
          ),
        }))
        .filter((block) => block.entries.length > 0)
    : [];

  const seoConfig = isEvents
    ? CATEGORY_SEO_MAP[selectedCategory] || CATEGORY_SEO_MAP.tutti
    : type === 'attrazione'
      ? {
          title: 'Attrazioni & Divertimento (Giostre) – Villa Comunale Giuseppe Garibaldi Lecce',
          description:
            'Scopri le giostre, le attrazioni e le aree divertimento presenti stabilmente e per lunghi periodi nella Villa Comunale di Lecce (Giardini pubblici Giuseppe Garibaldi) per bambini, ragazzi e famiglie.',
          keywords:
            'giostre Villa Comunale Lecce, attrazioni Villa Comunale Lecce, divertimento bambini Lecce, giostre Giardini Giuseppe Garibaldi Lecce, area giochi Villa Comunale Lecce',
        }
      : type === 'notizia'
      ? {
          title: 'News e Notizie – Villa Comunale Giuseppe Garibaldi Lecce',
          description:
            'News, notizie, comunicati stampa, riqualificazione ed eventi della Villa Comunale di Lecce (Giardini pubblici Giuseppe Garibaldi) e della vita cittadina.',
          keywords:
            'news Villa Comunale Lecce, notizie Villa Comunale Lecce, comunicato stampa Villa Comunale Lecce, riqualificazione Villa Comunale Lecce, eventi della Villa Comunale Lecce, Giardini Giuseppe Garibaldi Lecce',
        }
      : {
          title: `${SECTION_TITLES[type] || type} – Villa Comunale Giuseppe Garibaldi Lecce`,
          description: `Comunicazioni ufficiali, avvisi ed eventi della Villa Comunale di Lecce (Giardini pubblici Giuseppe Garibaldi).`,
          keywords:
            'avvisi Villa Comunale Lecce, comunicazioni Giardini Giuseppe Garibaldi Lecce, orari ed eventi della Villa Comunale Lecce',
        };

  const canonicalPath =
    isEvents && selectedCategory !== 'tutti'
      ? `/sezione/evento?categoria=${selectedCategory}`
      : `/sezione/${type}`;

  const sectionBreadcrumbs = [
    { name: 'Home', path: '/' },
    { name: SECTION_TITLES[type] || type, path: `/sezione/${type}` },
    ...(isEvents && selectedCategory !== 'tutti'
      ? [{ name: categoryLabelOf(selectedCategory), path: canonicalPath }]
      : []),
  ];

  const sectionJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: seoConfig.title,
    description: seoConfig.description,
    url: `${SITE_URL}${canonicalPath}`,
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: visibleArticles.slice(0, 20).map((item, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: item.title,
        url: `${SITE_URL}/articolo/${item.slug}`,
      })),
    },
  };

  return (
    <Container className="sheet-wrap">
      <SeoHead
        title={seoConfig.title}
        description={seoConfig.description}
        keywords={seoConfig.keywords}
        canonicalPath={canonicalPath}
        jsonLd={sectionJsonLd}
        breadcrumbs={sectionBreadcrumbs}
      />
      <Row className="g-0 sheet-columns">
        <Col lg={8} className="sheet-main">
          <h1 className="section-head">{SECTION_TITLES[type] || type}</h1>

          {type === 'attrazione' && (
            <p className="text-muted mb-3">
              Giostre, attrazioni e aree divertimento attive per periodi prolungati all’interno dei
              Giardini pubblici Giuseppe Garibaldi – Villa Comunale di Lecce.
            </p>
          )}

          {isEvents && (
            <div className="events-toolbar">
              <div className="events-toolbar-field">
                <label htmlFor="event-category-select" className="events-toolbar-label">
                  Categoria / Programma
                </label>
                <select
                  id="event-category-select"
                  className="events-category-select"
                  value={selectedCategory}
                  onChange={(e) => onSelectCategory(e.target.value)}
                >
                  {EVENT_CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="events-toolbar-actions">
                {selectedCategory !== 'tutti' && (
                  <button
                    type="button"
                    className="events-reset-btn"
                    onClick={() => onSelectCategory('tutti')}
                  >
                    Mostra tutte
                  </button>
                )}
                <a href="#calendario" className="events-jump-link">
                  Vai ai calendari ↓
                </a>
                <a href="#elenco-eventi" className="events-jump-link">
                  Schede eventi ↓
                </a>
                <Link to="/recensioni" className="events-jump-link">
                  ★ Recensioni eventi →
                </Link>
              </div>
            </div>
          )}

          {isEvents && visibleCalendars.length > 0 && (
            <section id="calendario" className="events-calendar-section" aria-label="Calendari degli eventi">
              <div className="events-calendar-intro d-flex flex-wrap align-items-end justify-content-between gap-2">
                <div>
                  <div className="section-kicker mb-1">Il calendario ufficiale · Natale in Villa</div>
                  <h2 className="events-calendar-heading mb-0">
                    Gli appuntamenti in programma
                    {selectedCategory !== 'tutti'
                      ? ` · ${categoryLabelOf(selectedCategory)}`
                      : calendars.length
                        ? ` (${calendars.map((c) => c.period).join(' – ')})`
                        : ''}
                  </h2>
                </div>
                <button
                  type="button"
                  className="events-jump-link"
                  onClick={() => setShowCalendarPoster(true)}
                >
                  Locandina calendario ufficiale ↗
                </button>
              </div>

              <div className="events-calendar-blocks">
                {visibleCalendars.map((block) => (
                  <div key={block.id} className="calendar-period-card">
                    <div className="calendar-period-header">
                      <h3>{block.period}</h3>
                      {block.subtitle && <span>{block.subtitle}</span>}
                    </div>
                    <ul className="calendar-entry-list list-unstyled mb-0">
                      {block.entries.map((entry, idx) => {
                        const isToday = Boolean(entry.isoDate && entry.isoDate === todayIso);
                        const dayStatus = entry.dayStatus || statusForDate(dayStatusMap, entry.isoDate);
                        return (
                          <li
                            key={`${block.id}-${idx}`}
                            className={`calendar-entry${isToday ? ' calendar-entry-today' : ''}${entry.poster ? ' calendar-entry-with-poster' : ''}`}
                          >
                            <div className="calendar-entry-date">
                              <div>{entry.dates}</div>
                              {isToday ? (
                                <span className="calendar-today-badge">
                                  Oggi{entry.timeBadge ? ` · ${entry.timeBadge}` : ''}
                                </span>
                              ) : entry.timeBadge ? (
                                <span className="calendar-time-sub">{entry.timeBadge}</span>
                              ) : null}
                              {dayStatus && (
                                <span className="calendar-day-status-pill">{statusLabel(dayStatus)}</span>
                              )}
                            </div>

                            <div className="calendar-entry-body">
                              <div className={entry.poster ? 'calendar-entry-media-row' : ''}>
                                {entry.poster && (
                                  <button
                                    type="button"
                                    className="calendar-entry-poster-btn"
                                    onClick={() =>
                                      setZoomEntryPoster({
                                        src: entry.poster,
                                        title: entry.title,
                                        slug: entry.slug,
                                        dayStatus,
                                      })
                                    }
                                    aria-label={`Ingrandisci locandina: ${entry.title}`}
                                  >
                                    <LocandinaStamp status={dayStatus}>
                                      <img src={entry.poster} alt={entry.title} loading="lazy" />
                                    </LocandinaStamp>
                                  </button>
                                )}

                                <div className="calendar-entry-copy">
                                  <div className="calendar-entry-top">
                                    {isToday && (
                                      <span className="calendar-live-pill">
                                        Oggi in Villa{entry.timeBadge ? ` · ${entry.timeBadge}` : ''}
                                      </span>
                                    )}
                                    <button
                                      type="button"
                                      className="calendar-cat-pill"
                                      onClick={() => onSelectCategory(entry.category)}
                                    >
                                      {categoryLabelOf(entry.category)}
                                    </button>
                                    {entry.slug ? (
                                      <Link to={`/articolo/${entry.slug}`} className="calendar-entry-title">
                                        {entry.title}
                                      </Link>
                                    ) : (
                                      <span className="calendar-entry-title">{entry.title}</span>
                                    )}
                                  </div>
                                  {entry.detail && <p className="calendar-entry-detail mb-0">{entry.detail}</p>}
                                  {entry.poster && (
                                    <div className="calendar-entry-actions">
                                      <button
                                        type="button"
                                        className="calendar-poster-link-btn"
                                        onClick={() =>
                                          setZoomEntryPoster({
                                            src: entry.poster,
                                            title: entry.title,
                                            slug: entry.slug,
                                            dayStatus,
                                          })
                                        }
                                      >
                                        Vedi locandina ↗
                                      </button>
                                      {entry.slug && (
                                        <Link to={`/articolo/${entry.slug}`} className="calendar-poster-link-btn">
                                          Vai alla scheda evento →
                                        </Link>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
              <p className="small text-muted fst-italic mt-2 mb-0">
                Durante le giornate di apertura sarà possibile vivere la Villa, fermarsi al bar, mangiare e trascorrere
                del tempo insieme. Il programma potrà subire variazioni.
              </p>
            </section>
          )}

          {isEvents && (
            <h2 id="elenco-eventi" className="section-head">
              {selectedCategory === 'tutti'
                ? 'Tutti gli eventi e approfondimenti'
                : `Eventi · ${categoryLabelOf(selectedCategory)}`}
            </h2>
          )}

          {loading ? (
            <Spinner animation="border" />
          ) : visibleArticles.length === 0 ? (
            <p className="text-muted">Nessun contenuto in questa categoria.</p>
          ) : (
            <ul className="list-unstyled mb-0">
              {visibleArticles.map((a) => (
                <EventCardItem
                  key={a.id}
                  article={a}
                  isEvents={isEvents}
                  isNext={Boolean(nextEvent && a.id === nextEvent.id)}
                  onSelectCategory={onSelectCategory}
                  dayStatusMap={dayStatusMap}
                  calendarEntries={flattenCalendarEntries(calendars)}
                />
              ))}
            </ul>
          )}
        </Col>
        <Col lg={4} className="sheet-side">
          <PageAside activeTo={`/sezione/${type}`} skipType={type} />
        </Col>
      </Row>
      <Modal
        show={showCalendarPoster}
        onHide={() => setShowCalendarPoster(false)}
        centered
        size="lg"
      >
        <Modal.Header closeButton>
          <Modal.Title className="fs-6 fw-bold">
            {calendarPoster.title || 'Calendario Ufficiale Eventi'}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="p-2 text-center bg-dark">
          {(calendarPoster.allUrls && calendarPoster.allUrls.length > 0
            ? calendarPoster.allUrls
            : [calendarPoster.posterUrl]
          ).map((imgUrl, idx) => (
            <img
              key={`${imgUrl}-${idx}`}
              src={imgUrl}
              alt={`${calendarPoster.title || 'Calendario ufficiale Villa Comunale di Lecce'} ${idx > 0 ? `– Pagina ${idx + 1}` : ''}`}
              className={`img-fluid rounded${idx > 0 ? ' mt-3' : ''}`}
              style={{ maxHeight: '84vh', width: 'auto' }}
            />
          ))}
        </Modal.Body>
      </Modal>
      <Modal
        show={Boolean(zoomEntryPoster)}
        onHide={() => setZoomEntryPoster(null)}
        centered
        size="lg"
      >
        <Modal.Header closeButton>
          <Modal.Title className="fs-6 fw-bold">
            {zoomEntryPoster?.title || 'Locandina evento'}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="p-3 text-center bg-dark">
          {zoomEntryPoster && (
            <LocandinaStamp status={zoomEntryPoster.dayStatus}>
            <img
              src={zoomEntryPoster.src}
              alt={zoomEntryPoster.title}
              className="img-fluid rounded"
              style={{ maxHeight: '82vh', width: 'auto' }}
            />
            </LocandinaStamp>
          )}
        </Modal.Body>
        {zoomEntryPoster?.slug && (
          <Modal.Footer className="justify-content-between">
            <span className="small text-muted">Villa Comunale di Lecce · Natale in Villa</span>
            <Link
              to={`/articolo/${zoomEntryPoster.slug}`}
              className="paper-button text-decoration-none"
              onClick={() => setZoomEntryPoster(null)}
            >
              Apri scheda evento →
            </Link>
          </Modal.Footer>
        )}
      </Modal>
    </Container>
  );
}
