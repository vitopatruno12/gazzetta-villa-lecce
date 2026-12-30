import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Badge, Col, Container, Row, Spinner } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { apiGet } from '../api/client';
import AdSlot from '../components/AdSlot';
import SeoHead, { SITE_URL } from '../components/SeoHead';
import SponsorBanners from '../components/SponsorBanners';
import FacebookVideo, { videoPosterOf } from '../components/FacebookVideo';
import {
  getOrderedSidebarVideoEntries,
  sortArticlesByRecency,
  sortEventsForListing,
} from '../data/contentSort';
import { PROJECT_ARTICLE_SLUG } from '../data/project';
import { typeLabel } from '../data/typeLabels';
import { flattenCalendarEntries, mapDayStatusRows, statusForArticle } from '../data/eventDayStatus';
import LocandinaStamp from '../components/LocandinaStamp';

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

/** Locandina, oppure prima foto galleria se la copertina manca. */
function articleThumbUrl(article) {
  if (!article) return '';
  if (article.cover_url) return article.cover_url;
  return parseJsonArray(article.gallery_urls)[0] || '';
}

const NATALE_SLUG = 'un-natale-in-villa';
const SIDEBAR_VIDEOS_SLUG = 'video-sidebar-home';
const CARD_GAP = 20;

function formatDate(value) {
  if (!value) return '';
  return new Date(value).toLocaleDateString('it-IT', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function startOfToday() {
  const day = new Date();
  day.setHours(0, 0, 0, 0);
  return day;
}

function pickNextEvent(articles) {
  const today = startOfToday();
  return articles
    .filter((article) => article.event_start && new Date(article.event_start) >= today)
    .sort((a, b) => new Date(a.event_start) - new Date(b.event_start))[0];
}

function guessCoverRatio(url) {
  if (!url) return 0;
  if (url.includes('quarta-stefania')) return 0.36;
  if (url.includes('simona-quarta')) return 0.68;
  if (url.includes('/schede/')) return 0.52;
  if (url.includes('runcore')) return 1.0;
  if (url.includes('falco') || url.includes('spettacolo-falchi')) return 1.18;
  if (url.includes('jam-session-in-villa')) return 1.25;
  if (url.includes('villaggio-babbo-natale')) return 1.25;
  if (url.includes('laboratorio-palline-natale')) return 1.24;
  if (url.includes('passeggiata-pony')) return 1.25;
  if (url.includes('yoga-cristiana-vergari')) return 1.25;
  if (url.includes('locandina')) return 1.22;
  return 0.72;
}

function shortBodyExcerpt(body, maxChars = 150) {
  if (!body) return '';
  const clean = String(body)
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !/^(Link|Sito web:|Facebook:|Instagram:|•)/i.test(l))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (clean.length <= maxChars) return clean;
  return `${clean.slice(0, maxChars).replace(/\s+\S*$/, '')}…`;
}

function packBalancedColumns(pool, _targetHeight, colWidth, heightCache, ratioCache) {
  const estimate = (art) => {
    const cached = heightCache.get(art.id);
    if (cached) return cached;
    const thumb = articleThumbUrl(art);
    const ratio = ratioCache.get(art.slug) ?? guessCoverRatio(thumb);
    const imgH = thumb ? Math.round(colWidth * ratio) : 0;
    const titleLines = Math.ceil((art.title?.length || 24) / 26);
    const subLines = art.subtitle ? Math.ceil(art.subtitle.length / 38) : 0;
    return imgH + 54 + titleLines * 24 + subLines * 18;
  };

  const left = [];
  const right = [];
  let hLeft = 0;
  let hRight = 0;

  for (const art of pool) {
    const h = estimate(art);
    if (hLeft <= hRight) {
      left.push(art);
      hLeft += (left.length > 1 ? CARD_GAP : 0) + h;
    } else {
      right.push(art);
      hRight += (right.length > 1 ? CARD_GAP : 0) + h;
    }
  }

  return { left, right, hLeft, hRight };
}

function GridArticleCard({
  article: a,
  forceUniformThumb = false,
  showExcerpt = false,
  onRatio,
  dayStatusMap,
  calendarEntries,
}) {
  const thumb = articleThumbUrl(a);
  const dayStatus = statusForArticle(a, dayStatusMap, calendarEntries);
  return (
    <article
      className={`article-card home-stack-card${a.type === 'attrazione' ? ' is-attrazione' : ''}`}
      data-card-id={a.id}
      data-type={a.type}
    >
      {thumb && (
        <Link
          to={`/articolo/${a.slug}`}
          className={forceUniformThumb ? 'home-uniform-thumb' : 'home-natural-thumb'}
        >
          <LocandinaStamp status={dayStatus}>
            <img
              className="article-cover"
              src={thumb}
              alt={`${a.title} – Eventi della Villa Comunale di Lecce`}
              loading="lazy"
              decoding="async"
              onLoad={(e) => {
                const { naturalWidth, naturalHeight } = e.currentTarget;
                if (naturalWidth && naturalHeight && onRatio) {
                  onRatio(a.slug, naturalHeight / naturalWidth);
                }
              }}
            />
          </LocandinaStamp>
        </Link>
      )}
      <div className="article-card-copy">
        <div className="meta mb-1">
          <Badge className="badge-type me-2">{typeLabel(a.type)}</Badge>
          {a.is_sponsored && <Badge className="badge-sponsored">Sponsor</Badge>}
        </div>
        <h3>
          <Link to={`/articolo/${a.slug}`}>{a.title}</Link>
        </h3>
        {a.subtitle && <p className="text-muted small mb-1">{a.subtitle}</p>}
        {showExcerpt && a.body && (
          <p className="home-card-excerpt mb-1">{shortBodyExcerpt(a.body, 145)}</p>
        )}
        <p className="text-muted small mb-0">
          {a.type === 'attrazione' && !a.event_start
            ? 'Presente in Villa · Lungo periodo'
            : formatDate(a.event_start || a.published_at)}
        </p>
      </div>
    </article>
  );
}

export default function HomePage() {
  const mainRef = useRef(null);
  const sideRef = useRef(null);
  const eventsGridRef = useRef(null);
  const cardHeightCacheRef = useRef(new Map());
  const ratioCacheRef = useRef(new Map());
  const seenPacksRef = useRef(new Set());
  const lastWidthRef = useRef(0);

  const [articles, setArticles] = useState([]);
  const [calendarPoster, setCalendarPoster] = useState({
    posterUrl: '/eventi/natale-in-villa/calendario-natale-ufficiale.jpg',
    extraUrls: [],
    title: 'Natale in Villa · Il Calendario Completo (Dicembre 2026 – Gennaio 2027)',
    subtitle:
      'Dal 5 dicembre al 9 gennaio · Mercatini di Natale, musica dal vivo, jam session, passeggiate con i pony, spettacolo con i falchi, laboratori e Holistic Yoga Walking',
  });
  const [dayStatusMap, setDayStatusMap] = useState({});
  const [calendarEntries, setCalendarEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [packedEvents, setPackedEvents] = useState(null);

  useEffect(() => {
    apiGet('/api/calendar/poster')
      .then((cfg) => {
        if (cfg && cfg.posterUrl) setCalendarPoster((prev) => ({ ...prev, ...cfg }));
      })
      .catch(() => {});
    apiGet('/api/articles?limit=45')
      .then(setArticles)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
    apiGet('/api/calendar/day-status')
      .then((rows) => setDayStatusMap(mapDayStatusRows(rows)))
      .catch(() => setDayStatusMap({}));
    apiGet('/api/calendar')
      .then((rows) => setCalendarEntries(flattenCalendarEntries(rows)))
      .catch(() => setCalendarEntries([]));
  }, []);

  const spotlight = articles.find((article) => article.slug === NATALE_SLUG);
  const news = useMemo(
    () =>
      articles.filter(
        (article) =>
          article.slug !== NATALE_SLUG &&
          article.slug !== PROJECT_ARTICLE_SLUG &&
          article.slug !== SIDEBAR_VIDEOS_SLUG
      ),
    [articles]
  );
  const rest = news;
  const yogaSpotlight = articles.find(
    (article) => article.slug === 'cristiana-vergari-yoga-villa-comunale'
  );
  const villaggioSpotlight = articles.find(
    (article) => article.slug === 'villaggio-di-babbo-natale'
  );
  const musicaSpotlight = articles.find(
    (article) => article.slug === 'musica-live-e-jam-session'
  );
  const side = [
    spotlight,
    musicaSpotlight,
    villaggioSpotlight,
    yogaSpotlight,
    ...news.filter(
      (a) =>
        a.slug !== 'cristiana-vergari-yoga-villa-comunale' &&
        a.slug !== 'villaggio-di-babbo-natale' &&
        a.slug !== 'musica-live-e-jam-session'
    ),
  ]
    .filter(Boolean)
    .slice(0, 6);

  /**
   * Video sidebar Home: legge prima dalla sezione admin `video-sidebar-home`
   * (dal 1° più recente in testa a scalare verso i più vecchi sotto);
   * se quella sezione e' vuota, mostra automaticamente i video attivi degli eventi della Villa.
   */
  const homeSidebarVideos = useMemo(() => {
    const art = articles.find((a) => a.slug === SIDEBAR_VIDEOS_SLUG);
    const orderedEntries = getOrderedSidebarVideoEntries(art, articles);

    // Elenco ufficiale da admin → Video sidebar Home (ordinato secondo il comando data scelto in Admin)
    if (orderedEntries.length > 0) {
      return orderedEntries.map(({ url, title }, idx) => ({
        id: `home-sidebar-vid-${idx}`,
        heading: `Video · ${title}`,
        title,
        videoUrl: url,
        posterUrl: videoPosterOf(url),
        to: '/foto?categoria=video',
      }));
    }

    // Fallback automatico se l'elenco admin e' vuoto
    const deadLegacyUrls = new Set([
      '/eventi/spettacolo-falchi/video-falchi.mp4',
      '/eventi/villa-lab/video-villa-lab.mp4',
      '/eventi/villa-lab/video-laboratori-creativi.mp4',
      '/eventi/yoga-cristiana-vergari/video-yoga.mp4',
    ]);
    const prioritySlugs = [
      'un-natale-in-villa',
      'mercatini-di-natale-in-villa',
      'musica-live-e-jam-session',
      'nitecity',
      'the-dytt',
    ];
    const sortedArticles = [...articles]
      .filter((a) => a.slug !== SIDEBAR_VIDEOS_SLUG && a.slug !== PROJECT_ARTICLE_SLUG)
      .sort((a, b) => {
        const ia = prioritySlugs.indexOf(a.slug);
        const ib = prioritySlugs.indexOf(b.slug);
        if (ia !== -1 && ib !== -1) return ia - ib;
        if (ia !== -1) return -1;
        if (ib !== -1) return 1;
        return 0;
      });

    const fallback = [];
    const seen = new Set();

    for (const ev of sortedArticles) {
      const evUrls = [...new Set([ev.video_url, ...parseJsonArray(ev.video_urls)].filter(Boolean))].filter(
        (u) => !deadLegacyUrls.has(u) && !/^https?:\/\/(www\.)?facebook\.com/i.test(u)
      );
      if (!evUrls.length) continue;

      const shortTitle = String(ev.title || '')
        .split(/[·|—]/)[0]
        .trim();
      const maxPerEvent = ev.slug === 'mercatini-di-natale-in-villa' ? 2 : 1;

      for (const url of evUrls.slice(0, maxPerEvent)) {
        if (seen.has(url)) continue;
        seen.add(url);
        fallback.push({
          id: `home-fallback-${ev.slug}-${fallback.length}`,
          heading: `Video · ${shortTitle || 'In Villa'}`,
          title: ev.title,
          videoUrl: url,
          posterUrl: videoPosterOf(url),
          to: `/articolo/${ev.slug}`,
        });
        if (fallback.length >= 5) break;
      }
      if (fallback.length >= 5) break;
    }

    const momentsUrl = '/video/villa-27-novembre.mp4';
    if (!seen.has(momentsUrl) && fallback.length < 6) {
      fallback.push({
        id: 'home-fallback-moments',
        heading: 'Video · Momenti dalla Villa',
        title: 'Villa Comunale · Momenti dalla Villa',
        videoUrl: momentsUrl,
        posterUrl: videoPosterOf(momentsUrl),
        to: '/foto?categoria=video',
      });
    }

    return fallback;
  }, [articles]);

  // Mettiamo Avvisi e Notizie in cima, ed Eventi come sezione finale bilanciata al pixel con la sidebar
  const groups = useMemo(() => {
    return [
      { type: 'avviso', title: 'Avvisi', to: '/sezione/avviso', maxItems: 4 },
      { type: 'notizia', title: 'News e Notizie', to: '/sezione/notizia', maxItems: 4 },
      {
        type: 'attrazione',
        title: 'Attrazioni & Divertimento · Giostre',
        to: '/sezione/attrazione',
        maxItems: 8,
      },
      { type: 'evento', title: 'Eventi', to: '/sezione/evento', maxItems: 24 },
    ]
      .map((group) => {
        const items = rest.filter((article) => article.type === group.type);
        const ordered =
          group.type === 'evento'
            ? sortEventsForListing(items)
            : sortArticlesByRecency(items);
        return {
          ...group,
          articles: ordered.slice(0, group.maxItems),
        };
      })
      .filter((group) => group.articles.length);
  }, [rest]);

  const eventGroup = groups.find((g) => g.type === 'evento');
  const eventPool = useMemo(
    () => (eventGroup ? eventGroup.articles : []),
    [eventGroup]
  );

  const recomputeHomeBalance = useCallback(() => {
    const mainEl = mainRef.current;
    const sideEl = sideRef.current;
    const gridEl = eventsGridRef.current;
    if (!mainEl || !sideEl || !gridEl || !eventPool.length) return;

    if (window.innerWidth < 768) {
      return;
    }

    const curW = Math.round(gridEl.offsetWidth || gridEl.clientWidth);
    if (lastWidthRef.current === 0) {
      lastWidthRef.current = curW;
    } else if (Math.abs(curW - lastWidthRef.current) > 24) {
      cardHeightCacheRef.current.clear();
      seenPacksRef.current.clear();
      lastWidthRef.current = curW;
    }

    // Misura altezze reali delle card gia' renderizzate
    gridEl.querySelectorAll('[data-card-id]').forEach((el) => {
      const rawId = el.getAttribute('data-card-id');
      const numId = Number(rawId);
      const id = rawId && !Number.isNaN(numId) ? numId : rawId;
      const h = el.getBoundingClientRect().height;
      if (id && h > 0) {
        cardHeightCacheRef.current.set(id, h);
      }
    });

    // Altezza naturale della colonna destra (home-side)
    const sideChildren = Array.from(sideEl.children);
    const sideNatural = sideChildren.reduce((sum, el, idx) => {
      return sum + el.getBoundingClientRect().height + (idx > 0 ? 24 : 0);
    }, 0);

    // Altezza naturale di tutto cio' che sta in home-main tranne la griglia 2 colonne di Eventi
    let mainFixed = 0;
    for (const child of mainEl.children) {
      if (child.contains(gridEl)) {
        for (const sub of child.children) {
          if (sub !== gridEl) {
            const cs = getComputedStyle(sub);
            mainFixed +=
              sub.getBoundingClientRect().height +
              (parseFloat(cs.marginTop) || 0) +
              (parseFloat(cs.marginBottom) || 0);
          }
        }
      } else {
        const cs = getComputedStyle(child);
        mainFixed +=
          child.getBoundingClientRect().height +
          (parseFloat(cs.marginTop) || 0) +
          (parseFloat(cs.marginBottom) || 0);
      }
    }

    const targetGridH = Math.max(680, sideNatural - mainFixed - 16);
    const colWidth = Math.max(220, Math.round((curW - 32) / 2));

    const nextPack = packBalancedColumns(
      eventPool,
      targetGridH,
      colWidth,
      cardHeightCacheRef.current,
      ratioCacheRef.current
    );

    const sig = `${nextPack.left.map((a) => a.id).join(',')}||${nextPack.right.map((a) => a.id).join(',')}`;
    const curSig = packedEvents
      ? `${packedEvents.left.map((a) => a.id).join(',')}||${packedEvents.right.map((a) => a.id).join(',')}`
      : '';

    if (sig !== curSig && !seenPacksRef.current.has(sig)) {
      seenPacksRef.current.add(sig);
      setPackedEvents(nextPack);
    }
  }, [eventPool, packedEvents]);

  const handleRatio = useCallback(
    (slug, ratio) => {
      const prev = ratioCacheRef.current.get(slug);
      if (!prev || Math.abs(prev - ratio) > 0.04) {
        ratioCacheRef.current.set(slug, ratio);
        seenPacksRef.current.clear();
        recomputeHomeBalance();
      }
    },
    [recomputeHomeBalance]
  );

  useLayoutEffect(() => {
    if (!loading) {
      recomputeHomeBalance();
    }
  }, [loading, recomputeHomeBalance]);

  useEffect(() => {
    if (loading) return undefined;
    const mainEl = mainRef.current;
    const sideEl = sideRef.current;
    if (!mainEl || !sideEl) return undefined;

    let raf = 0;
    const schedule = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(recomputeHomeBalance);
    };

    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(schedule) : null;
    if (ro) {
      ro.observe(mainEl);
      ro.observe(sideEl);
    }
    window.addEventListener('resize', schedule);
    sideEl.addEventListener('loadedmetadata', schedule, true);
    mainEl.addEventListener('load', schedule, true);

    const t1 = setTimeout(schedule, 300);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t1);
      if (ro) ro.disconnect();
      window.removeEventListener('resize', schedule);
      sideEl.removeEventListener('loadedmetadata', schedule, true);
      mainEl.removeEventListener('load', schedule, true);
    };
  }, [loading, recomputeHomeBalance]);

  if (loading) {
    return (
      <Container className="py-5 text-center">
        <Spinner animation="border" />
      </Container>
    );
  }

  if (error) {
    return (
      <Container className="py-5">
        <p className="text-danger">Impossibile caricare le notizie: {error}</p>
        <p className="text-muted">Avvia il backend (`npm run dev` in /backend).</p>
      </Container>
    );
  }

  const defaultEventPack =
    packedEvents ||
    packBalancedColumns(eventPool, 2000, 340, cardHeightCacheRef.current, ratioCacheRef.current);

  const colGapDiff = Math.abs((defaultEventPack.hLeft || 0) - (defaultEventPack.hRight || 0));
  const enrichLeftLast =
    colGapDiff > 90 && (defaultEventPack.hLeft || 0) < (defaultEventPack.hRight || 0);
  const enrichRightLast =
    colGapDiff > 90 && (defaultEventPack.hRight || 0) < (defaultEventPack.hLeft || 0);

  const homeJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'EventSeries',
    url: `${SITE_URL}/`,
    name: 'Natale in Villa – Eventi della Villa Comunale di Lecce',
    description:
      'Calendario ufficiale degli eventi della Villa Comunale Giuseppe Garibaldi di Lecce: Natale in Villa, passeggiate con pony, volo e spettacolo con i rapaci, serate musicali e jam session, mercatini di Natale, laboratori creativi di cartapesta, argilla e creta, yoga e attività per famiglie.',
    startDate: '2026-12-05',
    endDate: '2027-01-09',
    isAccessibleForFree: true,
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    image: [`${SITE_URL}/eventi/natale-in-villa/locandina-natale-ufficiale.jpg`],
    location: {
      '@type': 'Place',
      name: 'Villa Comunale di Lecce – Giardini Pubblici Giuseppe Garibaldi',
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
    subEvent: [
      {
        '@type': 'Event',
        name: 'Passeggiate con Pony nella Villa Comunale di Lecce',
        url: `${SITE_URL}/articolo/passeggiata-con-i-pony`,
        startDate: '2026-12-06',
        endDate: '2027-02-28',
      },
      {
        '@type': 'Event',
        name: 'Volo e Spettacolo con i Rapaci – Yuna Lucky Owl',
        url: `${SITE_URL}/articolo/spettacolo-con-i-falchi`,
        startDate: '2026-12-11',
        endDate: '2027-01-01',
      },
      {
        '@type': 'Event',
        name: 'Serate Musicali e Jam Session in Villa Comunale',
        url: `${SITE_URL}/articolo/musica-live-e-jam-session`,
        startDate: '2026-12-05',
        endDate: '2027-01-02',
      },
      {
        '@type': 'Event',
        name: 'Mercatini di Natale e dell’Artigianato Salentino',
        url: `${SITE_URL}/articolo/mercatini-di-natale-in-villa`,
        startDate: '2026-12-05',
        endDate: '2027-01-06',
      },
      {
        '@type': 'Event',
        name: 'Villa Lab – Laboratori di Cartapesta, Argilla e Creta per Bambini',
        url: `${SITE_URL}/articolo/laboratorio-cartapesta-e-argilla`,
        startDate: '2026-12-07',
        endDate: '2027-01-05',
      },
    ],
  };

  return (
    <Container className="home-wrap">
      <SeoHead
        title=""
        description="Scopri tutti gli eventi della Villa Comunale di Lecce (Giardini pubblici Giuseppe Garibaldi): Natale in Villa, passeggiate con pony, volo con rapaci, serate musicali e jam session, mercatini di Natale, laboratori creativi, yoga e cronaca."
        canonicalPath="/"
        image="/eventi/natale-in-villa/locandina-natale-ufficiale.jpg"
        imageAlt="Locandina ufficiale Natale in Villa – Eventi della Villa Comunale di Lecce"
        jsonLd={homeJsonLd}
      />
      {spotlight && (
        <article className="home-highlight">
          <Link className="home-highlight-poster" to={`/articolo/${spotlight.slug}`}>
            <img
              src={spotlight.cover_url}
              alt="Locandina Natale in Villa – Eventi della Villa Comunale di Lecce"
              decoding="async"
            />
          </Link>
          <div className="home-highlight-copy">
            <div className="section-kicker">In evidenza · Dicembre 2026 – Gennaio 2027</div>
            <h2>
              <Link to={`/articolo/${spotlight.slug}`}>{spotlight.title}</Link>
            </h2>
            <p>
              Da dicembre 2026 a gennaio 2027 gli eventi della Villa Comunale di Lecce (Giardini
              pubblici Giuseppe Garibaldi) accolgono famiglie, bambini e visitatori tra Mercatini
              dell’Artigianato Salentino, Il Villaggio di Babbo Natale, laboratori Villa Lab,
              serate musicali e jam session, volo e incontri con i rapaci e yoga del venerdì.
            </p>
            <ul className="home-highlight-points">
              <li>Il Villaggio di Babbo Natale (23–27 dicembre)</li>
              <li>Presepe Contemporaneo a cura di Stefania Quarta</li>
              <li>Mercatini dell’Artigianato Salentino</li>
              <li>Laboratori di cartapesta, argilla e creta</li>
              <li>Serate musicali, concerti live e jam session</li>
              <li>Educazione ambientale e volo con i rapaci</li>
              <li>Ogni venerdì Yoga & ogni domenica Passeggiate con i pony</li>
            </ul>
            <div className="home-highlight-actions">
              <Link className="home-highlight-more" to={`/articolo/${spotlight.slug}`}>
                Scopri il programma completo
              </Link>
              <Link className="home-highlight-more" to="/sezione/evento#calendario">
                Vai ai calendari →
              </Link>
            </div>
          </div>
        </article>
      )}
      <Row className="home-columns g-0">
        <Col lg={8} className="home-main" ref={mainRef}>
          <div className="home-feed-banners">
            <SponsorBanners />
          </div>

          {groups.map((group) => {
            const isEventSection = group.type === 'evento';
            const gridItems = group.articles;
            const nonEventLeft = !isEventSection
              ? gridItems.filter((_, idx) => idx % 2 === 0)
              : [];
            const nonEventRight = !isEventSection
              ? gridItems.filter((_, idx) => idx % 2 === 1)
              : [];

            const leftList = isEventSection ? defaultEventPack.left : nonEventLeft;
            const rightList = isEventSection ? defaultEventPack.right : nonEventRight;

            return (
              <section
                key={group.type}
                className={`home-section${isEventSection ? ' home-section-grow' : ''}`}
              >
                <h2 className="section-head">
                  <Link to={group.to}>{group.title}</Link>
                </h2>
                {isEventSection && (
                  <article className="article-card article-card-next">
                    <Link to={`/articolo/${NATALE_SLUG}`} className="calendar-poster-frame">
                      <img
                        className="article-cover"
                        src={calendarPoster.posterUrl}
                        alt={
                          calendarPoster.title ||
                          'Calendario ufficiale eventi della Villa Comunale di Lecce'
                        }
                        loading="lazy"
                        decoding="async"
                      />
                    </Link>
                    {(calendarPoster.extraUrls || []).map((extraUrl, idx) => (
                      <Link
                        key={`${extraUrl}-${idx}`}
                        to={`/articolo/${NATALE_SLUG}`}
                        className="calendar-poster-frame mt-2 d-block"
                      >
                        <img
                          className="article-cover"
                          src={extraUrl}
                          alt={`${calendarPoster.title || 'Calendario ufficiale'} – Pagina ${idx + 2}`}
                          loading="lazy"
                          decoding="async"
                        />
                      </Link>
                    ))}
                    <div className="article-card-copy">
                      <span className="article-card-kicker">Calendario Ufficiale · Villa Comunale</span>
                      <div className="meta mb-1">
                        <Badge className="badge-type me-2">evento</Badge>
                      </div>
                      <h3>
                        <Link to={`/articolo/${NATALE_SLUG}`}>
                          {calendarPoster.title ||
                            'Natale in Villa · Il Calendario Completo (Dicembre 2026 – Gennaio 2027)'}
                        </Link>
                      </h3>
                      <p className="text-muted small mb-1">
                        {calendarPoster.subtitle ||
                          'Dal 5 dicembre al 9 gennaio · Mercatini di Natale, musica dal vivo, jam session, passeggiate con i pony, spettacolo con i falchi, laboratori e Holistic Yoga Walking'}
                      </p>
                      <p className="text-muted small mb-0">Villa Comunale di Lecce</p>
                    </div>
                  </article>
                )}

                {!isEventSection && gridItems.length === 1 ? (
                  <GridArticleCard
                    article={gridItems[0]}
                    forceUniformThumb={group.type !== 'attrazione'}
                    showExcerpt
                    dayStatusMap={dayStatusMap}
                    calendarEntries={calendarEntries}
                  />
                ) : (
                  <div
                    ref={isEventSection ? eventsGridRef : undefined}
                    className={`home-two-col${isEventSection ? ' home-events-two-col' : ''}`}
                  >
                    <div className="home-two-col-track home-two-col-left">
                      {leftList.map((a, idx) => (
                        <GridArticleCard
                          key={a.id}
                          article={a}
                          forceUniformThumb={!isEventSection && group.type !== 'attrazione'}
                          showExcerpt={
                            group.type === 'avviso' ||
                            (isEventSection && enrichLeftLast && idx === leftList.length - 1)
                          }
                          onRatio={isEventSection ? handleRatio : undefined}
                          dayStatusMap={dayStatusMap}
                          calendarEntries={calendarEntries}
                        />
                      ))}
                    </div>
                    <div className="home-two-col-track home-two-col-right">
                      {rightList.map((a, idx) => (
                        <GridArticleCard
                          key={a.id}
                          article={a}
                          forceUniformThumb={!isEventSection && group.type !== 'attrazione'}
                          showExcerpt={
                            group.type === 'avviso' ||
                            (isEventSection && enrichRightLast && idx === rightList.length - 1)
                          }
                          onRatio={isEventSection ? handleRatio : undefined}
                          dayStatusMap={dayStatusMap}
                          calendarEntries={calendarEntries}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </section>
            );
          })}
        </Col>

        <Col lg={4} className="home-side" ref={sideRef}>
          <div className="home-side-sticky">
            <AdSlot code="sidebar-home" variant="panel" className="mb-3" />
            {homeSidebarVideos.map((vid) => (
              <section key={vid.id} className="sidebar-block home-side-video mb-3">
                <h2 className="section-head home-side-video-title">
                  {vid.heading || `Video · ${vid.title}`}
                </h2>
                <FacebookVideo
                  url={vid.videoUrl}
                  poster={vid.posterUrl}
                  title={vid.title}
                  preload="none"
                />
              </section>
            ))}
            <p className="mb-3">
              <Link to="/foto?categoria=video" className="home-highlight-more">
                ▶ Tutti i video in Archivio
              </Link>
            </p>
            <section className="sidebar-block mb-0">
              <h2 className="section-head">In evidenza</h2>
              <ul className="list-unstyled mb-0">
                {side.slice(0, 8).map((a) => (
                  <li key={a.id} className="mb-2">
                    <div className="section-kicker mb-1">{typeLabel(a.type)}</div>
                    <Link to={`/articolo/${a.slug}`} className="fw-semibold">
                      {a.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </Col>
      </Row>
    </Container>
  );
}
