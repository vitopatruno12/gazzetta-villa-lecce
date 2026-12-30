import { Fragment, useCallback, useEffect, useState } from 'react';
import { Badge, Col, Container, Row, Spinner } from 'react-bootstrap';
import { Link, useParams } from 'react-router-dom';
import { apiGet } from '../api/client';
import AdSlot from '../components/AdSlot';
import { openCollaboratePopup } from '../components/CollaboratePopup';
import EventReviewsSection from '../components/EventReviewsSection';
import FacebookVideo from '../components/FacebookVideo';
import PageAside from '../components/PageAside';
import SeoHead, { SITE_URL, toAbsoluteUrl } from '../components/SeoHead';
import { PROJECT_ARTICLE_SLUG, PROJECT_PATH } from '../data/project';
import { buildArticleSeo } from '../data/seoKeywords';
import { typeLabel } from '../data/typeLabels';
import {
  flattenCalendarEntries,
  mapDayStatusRows,
  statusDatesForArticle,
  statusForArticle,
  statusLabel,
} from '../data/eventDayStatus';
import LocandinaStamp from '../components/LocandinaStamp';

const BACK = {
  evento: { to: '/sezione/evento', label: 'Torna agli eventi e calendari' },
  attrazione: { to: '/sezione/attrazione', label: 'Torna ad Attrazioni & Divertimento' },
  notizia: { to: '/sezione/notizia', label: 'Torna a News e Notizie' },
  avviso: { to: '/sezione/avviso', label: 'Torna agli avvisi' },
  sponsorizzato: { to: '/sponsor', label: 'Torna ai partner' },
};

function parseJsonArray(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.filter(Boolean);
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
  } catch {
    return [];
  }
}

function videosOf(article) {
  if (!article) return [];
  const all = [article.video_url, ...parseJsonArray(article.video_urls)].filter(Boolean);
  return [...new Set(all)];
}

const URL_REGEX = /(https?:\/\/[^\s]+|www\.[^\s]+|[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/gi;

function renderBodyWithLinks(text) {
  if (!text) return null;
  const parts = String(text).split(URL_REGEX);
  return parts.map((part, idx) => {
    if (/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/i.test(part)) {
      const clean = part.replace(/[.,;)]+$/, '');
      const trailing = part.slice(clean.length);
      return (
        <Fragment key={idx}>
          <a href={`mailto:${clean}`} className="article-ext-link">
            {clean}
          </a>
          {trailing}
        </Fragment>
      );
    }
    if (/^(https?:\/\/|www\.)/i.test(part)) {
      const clean = part.replace(/[.,;)]+$/, '');
      const trailing = part.slice(clean.length);
      const href = /^https?:\/\//i.test(clean) ? clean : `https://${clean}`;
      return (
        <Fragment key={idx}>
          <a href={href} target="_blank" rel="noopener noreferrer" className="article-ext-link">
            {clean}
          </a>
          {trailing}
        </Fragment>
      );
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

export default function ArticlePage({ fixedSlug = '' }) {
  const { slug: routeSlug } = useParams();
  const slug = fixedSlug || routeSlug;
  const [article, setArticle] = useState(null);
  const [posterSlideIdx, setPosterSlideIdx] = useState(0);
  const [dayStatusMap, setDayStatusMap] = useState({});
  const [calendarEntries, setCalendarEntries] = useState([]);
  const [wideCover, setWideCover] = useState(false);
  const [zoomIndex, setZoomIndex] = useState(-1);
  const [reviewSummary, setReviewSummary] = useState({ total: 0, average: 0 });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const handleSummaryLoaded = useCallback((summary) => {
    if (summary) setReviewSummary(summary);
  }, []);

  useEffect(() => {
    setLoading(true);
    setPosterSlideIdx(0);
    setWideCover(false);
    setZoomIndex(-1);
    setReviewSummary({ total: 0, average: 0 });
    window.scrollTo(0, 0);
    apiGet(`/api/articles/slug/${slug}`)
      .then((data) => {
        setArticle(data);
        const url = data?.cover_url || '';
        if (
          url.includes('yoga-cristiana-vergari/cover') ||
          url.includes('quarta-stefania/') ||
          url.includes('simona-quarta/') ||
          url.includes('/schede/') ||
          url.includes('locandina-natale') ||
          url.includes('natale-in-villa/locandina')
        ) {
          setWideCover(true);
        }
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
    apiGet('/api/calendar/day-status')
      .then((rows) => setDayStatusMap(mapDayStatusRows(rows)))
      .catch(() => setDayStatusMap({}));
    apiGet('/api/calendar')
      .then((rows) => setCalendarEntries(flattenCalendarEntries(rows)))
      .catch(() => setCalendarEntries([]));
  }, [slug]);

  useEffect(() => {
    if (loading) return;
    if (window.location.hash === '#video' || window.location.hash === '#recensioni') {
      const targetId = window.location.hash.slice(1);
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [loading, slug]);

  const posters = [
    ...new Set([...parseJsonArray(article?.cover_urls), article?.cover_url].filter(Boolean)),
  ];
  const gallery = parseJsonArray(article?.gallery_urls).filter((src) => !posters.includes(src));
  const videos = videosOf(article);

  useEffect(() => {
    if (zoomIndex < 0) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setZoomIndex(-1);
      if (e.key === 'ArrowRight' && gallery.length > 1) {
        setZoomIndex((i) => (i + 1) % gallery.length);
      }
      if (e.key === 'ArrowLeft' && gallery.length > 1) {
        setZoomIndex((i) => (i - 1 + gallery.length) % gallery.length);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zoomIndex, gallery.length]);

  if (loading) {
    return (
      <Container className="py-5 text-center">
        <Spinner animation="border" />
      </Container>
    );
  }

  if (error || !article) {
    return (
      <Container className="py-5">
        <p>{error || 'Articolo non trovato'}</p>
        <Link to="/">Torna alla home</Link>
      </Container>
    );
  }

  const back = BACK[article.type] || { to: '/', label: 'Torna alla home' };
  const articleSeo = buildArticleSeo(article);

  const allArticleImages = [...posters, ...gallery]
    .filter(Boolean)
    .map((u) => toAbsoluteUrl(u));

  const articleJsonLd =
    article.type === 'evento'
      ? {
          '@context': 'https://schema.org',
          '@type': 'Event',
          name: article.title,
          description: articleSeo.description,
          startDate: article.event_start ? String(article.event_start).slice(0, 10) : '2026-12-05',
          ...(article.event_end ? { endDate: String(article.event_end).slice(0, 10) } : {}),
          isAccessibleForFree: true,
          eventStatus: 'https://schema.org/EventScheduled',
          eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
          url: `${SITE_URL}/articolo/${article.slug}`,
          ...(allArticleImages.length ? { image: allArticleImages } : {}),
          organizer: {
            '@type': 'Organization',
            name: 'La Villa Comunale di Lecce',
            url: SITE_URL,
          },
          offers: {
            '@type': 'Offer',
            url: `${SITE_URL}/articolo/${article.slug}`,
            price: '0',
            priceCurrency: 'EUR',
            availability: 'https://schema.org/InStock',
          },
          location: {
            '@type': 'Place',
            name: article.location || 'Villa Comunale di Lecce – Giardini Pubblici Giuseppe Garibaldi',
            address: {
              '@type': 'PostalAddress',
              streetAddress: 'Giardini Pubblici Giuseppe Garibaldi',
              addressLocality: 'Lecce',
              addressRegion: 'LE',
              postalCode: '73100',
              addressCountry: 'IT',
            },
            geo: {
              '@type': 'GeoCoordinates',
              latitude: 40.3548,
              longitude: 18.1743,
            },
          },
          ...(reviewSummary.total > 0
            ? {
                aggregateRating: {
                  '@type': 'AggregateRating',
                  ratingValue: Number(reviewSummary.average).toFixed(1),
                  reviewCount: reviewSummary.total,
                  bestRating: '5',
                  worstRating: '1',
                },
              }
            : {}),
        }
      : {
          '@context': 'https://schema.org',
          '@type': 'NewsArticle',
          headline: article.title,
          description: articleSeo.description,
          ...(article.published_at ? { datePublished: article.published_at } : {}),
          url: `${SITE_URL}/articolo/${article.slug}`,
          ...(allArticleImages.length ? { image: allArticleImages } : {}),
          publisher: {
            '@type': 'Organization',
            name: 'La Villa Comunale di Lecce',
            url: SITE_URL,
          },
        };

  const articleBreadcrumbs = [
    { name: 'Home', path: '/' },
    {
      name: article.type === 'evento' ? 'Eventi della Villa Comunale' : 'News e Notizie',
      path: back.to,
    },
    { name: article.title, path: `/articolo/${article.slug}` },
  ];

  return (
    <Container className="sheet-wrap">
      <SeoHead
        title={articleSeo.title}
        description={articleSeo.description}
        keywords={articleSeo.keywords}
        canonicalPath={`/articolo/${article.slug}`}
        image={article.cover_url || '/eventi/natale-in-villa/locandina-natale-ufficiale.jpg'}
        imageAlt={`${article.title} – Eventi della Villa Comunale di Lecce`}
        type={article.type === 'evento' ? 'website' : 'article'}
        jsonLd={articleJsonLd}
        breadcrumbs={articleBreadcrumbs}
      />
      <Row className="g-0 sheet-columns">
        <Col lg={8} className="sheet-main">
          <div className="article-sheet">
            <p className="mb-3">
              <Link className="back-link" to={back.to}>
                {back.label}
              </Link>
            </p>
            <div className="meta mb-2">
              <Badge className="badge-type me-2">{typeLabel(article.type)}</Badge>
              {(article.is_sponsored || article.type === 'sponsorizzato') && (
                <Badge className="badge-sponsored me-2">Contenuto sponsorizzato</Badge>
              )}
              {article.published_at &&
                article.type !== 'evento' &&
                article.type !== 'attrazione' && (
                <span>
                  {new Date(article.published_at).toLocaleDateString('it-IT', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </span>
              )}
              {(article.type === 'evento' || article.type === 'attrazione') && (
                <a href="#recensioni" className="article-review-jump">
                  ★{' '}
                  {reviewSummary.total > 0
                    ? `${Number(reviewSummary.average).toFixed(1)} (${reviewSummary.total} recension${reviewSummary.total === 1 ? 'e' : 'i'})`
                    : 'Lascia una recensione'}
                </a>
              )}
            </div>
            <h1 className="hero-article mb-2" style={{ fontSize: 'clamp(1.7rem, 3vw, 2.4rem)', fontWeight: 700 }}>
              {article.title}
            </h1>
            {statusForArticle(article, dayStatusMap, calendarEntries) && (
              <p className="mb-2">
                <span className="calendar-day-status-pill">
                  {statusLabel(statusForArticle(article, dayStatusMap, calendarEntries))}
                  {(() => {
                    const days = statusDatesForArticle(article, dayStatusMap, calendarEntries)
                      .map((row) =>
                        new Date(`${row.isoDate}T12:00:00`).toLocaleDateString('it-IT', {
                          day: 'numeric',
                          month: 'long',
                        })
                      )
                      .join(', ');
                    return days ? ` · ${days}` : '';
                  })()}
                </span>
              </p>
            )}
            {article.subtitle && <p className="lead text-muted">{article.subtitle}</p>}
            {(article.event_start || article.location) && (
              <p className="text-muted">
                {article.event_start && (
                  <span>
                    {new Date(article.event_start).toLocaleDateString('it-IT', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                    {article.event_end &&
                      String(article.event_end).slice(0, 10) !== String(article.event_start).slice(0, 10) &&
                      ` – ${new Date(article.event_end).toLocaleDateString('it-IT', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })}`}
                  </span>
                )}
                {article.location && (
                  <span>
                    {article.event_start ? ' · ' : ''}
                    {article.location}
                  </span>
                )}
              </p>
            )}
            {article.company_name && (
              <p className="small text-muted">In collaborazione con {article.company_name}</p>
            )}
            {posters.length > 1 ? (
              <div className="article-poster-carousel mb-4">
                <div className="article-poster-stage">
                  <button
                    type="button"
                    className="media-card-carousel-btn is-prev"
                    aria-label="Locandina precedente"
                    onClick={() =>
                      setPosterSlideIdx((i) => (i - 1 + posters.length) % posters.length)
                    }
                  >
                    ‹
                  </button>
                  <LocandinaStamp status={statusForArticle(article, dayStatusMap, calendarEntries)}>
                    <img
                      src={posters[posterSlideIdx % posters.length]}
                      alt={`${article.title} – Locandina ${(posterSlideIdx % posters.length) + 1}`}
                      className="article-poster-carousel-img"
                      decoding="async"
                    />
                  </LocandinaStamp>
                  <button
                    type="button"
                    className="media-card-carousel-btn is-next"
                    aria-label="Locandina successiva"
                    onClick={() => setPosterSlideIdx((i) => (i + 1) % posters.length)}
                  >
                    ›
                  </button>
                  <span className="media-card-carousel-count">
                    Locandina {(posterSlideIdx % posters.length) + 1} di {posters.length}
                  </span>
                </div>
                <div className="article-poster-thumbs">
                  {posters.map((pSrc, pIdx) => (
                    <button
                      key={`${pSrc}-${pIdx}`}
                      type="button"
                      className={`band-album-poster-mini${
                        pIdx === posterSlideIdx % posters.length ? ' is-active' : ''
                      }`}
                      onClick={() => setPosterSlideIdx(pIdx)}
                      aria-label={`Seleziona locandina ${pIdx + 1}`}
                    >
                      <img src={pSrc} alt="" loading="lazy" />
                    </button>
                  ))}
                </div>
              </div>
            ) : article.cover_url ? (
              <LocandinaStamp status={statusForArticle(article, dayStatusMap, calendarEntries)}>
                <img
                  src={article.cover_url}
                  alt={`${article.title} – Villa Comunale Giuseppe Garibaldi Lecce`}
                  className={wideCover ? 'article-cover article-cover-wide' : 'article-cover'}
                  decoding="async"
                  onLoad={(e) => {
                    const url = article.cover_url || '';
                    if (
                      url.includes('locandina-natale') ||
                      url.includes('natale-in-villa/locandina')
                    ) {
                      setWideCover(true);
                      return;
                    }
                    const { naturalWidth, naturalHeight } = e.currentTarget;
                    if (naturalWidth && naturalHeight) {
                      setWideCover(naturalWidth / naturalHeight >= 1.15);
                    }
                  }}
                />
              </LocandinaStamp>
            ) : (
              videos[0] && <FacebookVideo url={videos[0]} title={article.title} />
            )}
            <div className="article-body mb-4">{renderBodyWithLinks(article.body)}</div>

            {article.slug === 'simona-quarta-elevation-coach' && (
              <section className="collab-inline-banner mb-4 d-block">
                <div className="section-kicker mb-1">Canali Ufficiali · Simona Quarta</div>
                <h2 className="collab-inline-title mb-2">
                  Scopri il metodo Stabilità in Campo™ e segui Simona Quarta sui canali ufficiali
                </h2>
                <p className="text-muted small mb-3">
                  Percorsi di Leadership Realizzativa applicata allo Sport per atleti, allenatori,
                  famiglie e società sportive a Lecce e online.
                </p>
                <div className="d-flex flex-wrap gap-2">
                  <a
                    href="tel:+393277076235"
                    className="paper-button text-decoration-none"
                  >
                    Telefono · 327 707 6235
                  </a>
                  <a
                    href="https://www.simonaquarta.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="paper-button text-decoration-none"
                  >
                    Sito ufficiale · simonaquarta.com ↗
                  </a>
                  <a
                    href="https://www.instagram.com/simonaquartalrs/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="paper-button text-decoration-none"
                  >
                    Instagram · @simonaquartalrs ↗
                  </a>
                  <a
                    href="https://www.simonaquarta.com/bookacall"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-outline-dark btn-sm d-inline-flex align-items-center px-3"
                  >
                    Prenota call conoscitiva gratuita (15 min) ↗
                  </a>
                  <a
                    href="mailto:info@simonaquarta.com"
                    className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center px-3"
                  >
                    info@simonaquarta.com
                  </a>
                </div>
              </section>
            )}

            {gallery.length === 1 ? (
              <section className="mb-4">
                <h2 className="section-head">Foto · {article.title}</h2>
                <div className="event-gallery-single">
                  <button
                    type="button"
                    className="article-gallery-btn"
                    onClick={() => setZoomIndex(0)}
                  >
                    <img src={gallery[0]} alt={article.title} loading="lazy" decoding="async" />
                  </button>
                </div>
              </section>
            ) : gallery.length > 1 ? (
              <section className="mb-4">
                <h2 className="section-head">
                  Foto della serata e galleria ({gallery.length})
                </h2>
                <div className="event-gallery-grid">
                  {gallery.map((src, index) => (
                    <button
                      key={src}
                      type="button"
                      onClick={() => setZoomIndex(index)}
                      className={`event-gallery-item article-gallery-btn${
                        src.includes('logo-') || src.includes('/schede/') ? ' is-logo' : ''
                      }`}
                    >
                      <img
                        src={src}
                        alt={`${article.title}, foto ${index + 1}`}
                        loading="lazy"
                        decoding="async"
                      />
                    </button>
                  ))}
                </div>
              </section>
            ) : null}

            {(article.cover_url ? videos : videos.slice(1)).length > 0 && (
              <section id="video" className="article-video-section mb-4">
                <h2 className="section-head">Video · {article.title}</h2>
                <div className="d-flex flex-column gap-3">
                  {(article.cover_url ? videos : videos.slice(1)).map((vUrl, idx) => (
                    <FacebookVideo
                      key={`${vUrl}-${idx}`}
                      url={vUrl}
                      title={`${article.title} – Video ${idx + 1}`}
                    />
                  ))}
                </div>
              </section>
            )}

            {article.slug === PROJECT_ARTICLE_SLUG && (
              <p className="project-callout">
                <Link to={PROJECT_PATH}>La presentazione del progetto</Link>
              </p>
            )}

            {(article.type === 'evento' || article.type === 'attrazione') && (
              <>
                <EventReviewsSection
                  fixedSlug={article.slug}
                  fixedTitle={article.title}
                  onSummaryLoaded={handleSummaryLoaded}
                />

                <div className="collab-inline-banner mt-4 mb-4">
                  <div>
                    <div className="section-kicker mb-1">Partecipa anche tu</div>
                    <h3 className="collab-inline-title mb-1">
                      Vuoi proporre un evento, un laboratorio o collaborare con la Villa Comunale?
                    </h3>
                    <p className="mb-0 text-muted small">
                      Invia la tua idea per musica dal vivo, mercatini, attività per bambini o partnership.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="paper-button"
                    onClick={() => openCollaboratePopup()}
                  >
                    Collabora con noi
                  </button>
                </div>
              </>
            )}

            <AdSlot code="article-below" />
            <p className="mt-4 mb-0">
              <Link className="back-link" to={back.to}>
                {back.label}
              </Link>
            </p>
          </div>
        </Col>
        <Col lg={4} className="sheet-side">
          <PageAside excludeSlug={article.slug} activeTo={back.to} />
        </Col>
      </Row>

      {zoomIndex >= 0 && gallery[zoomIndex] && (
        <div
          className="media-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={article.title}
          onClick={() => setZoomIndex(-1)}
        >
          <div className="media-lightbox-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="media-lightbox-top">
              <div>
                <span className="section-kicker">Galleria · {article.title}</span>
                <h3 className="media-lightbox-title">
                  Foto {zoomIndex + 1} di {gallery.length}
                </h3>
              </div>
              <button
                type="button"
                className="media-lightbox-close"
                aria-label="Chiudi ingrandimento"
                onClick={() => setZoomIndex(-1)}
              >
                ×
              </button>
            </div>
            <div className="media-lightbox-stage">
              {gallery.length > 1 && (
                <button
                  type="button"
                  className="media-lightbox-nav media-lightbox-prev"
                  aria-label="Foto precedente"
                  onClick={() => setZoomIndex((i) => (i - 1 + gallery.length) % gallery.length)}
                >
                  ‹
                </button>
              )}
              <img
                src={gallery[zoomIndex]}
                alt={`${article.title} – foto ${zoomIndex + 1}`}
                className="media-lightbox-img"
              />
              {gallery.length > 1 && (
                <button
                  type="button"
                  className="media-lightbox-nav media-lightbox-next"
                  aria-label="Foto successiva"
                  onClick={() => setZoomIndex((i) => (i + 1) % gallery.length)}
                >
                  ›
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </Container>
  );
}
