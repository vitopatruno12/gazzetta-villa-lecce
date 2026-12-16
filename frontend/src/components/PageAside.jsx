import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiGet } from '../api/client';
import { EVENT_CATEGORIES } from '../data/eventsCalendar';
import { STAFF_CONTACTS } from '../data/social';
import AdSlot from './AdSlot';
import FacebookVideo from './FacebookVideo';

const MENU = [
  { to: '/chi-siamo', label: 'Chi siamo' },
  { to: '/foto', label: 'Archivio' },
  { to: '/sezione/notizia', label: 'Notizie' },
  { to: '/sezione/evento', label: 'Appuntamenti' },
  { to: '/sezione/avviso', label: 'Avvisi' },
  { to: '/contatti', label: 'Contatti' },
  { to: '/progetto', label: 'Il progetto' },
];

function localIsoToday() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function buildQuickCalendar(calendars) {
  const today = localIsoToday();
  const flat = [];
  for (const block of calendars || []) {
    for (const en of block.entries || []) {
      if (!en.isoDate || en.isoDate < today) continue;
      flat.push({
        when: [en.dates, en.timeBadge].filter(Boolean).join(' · '),
        label: en.title,
        to: en.slug ? `/articolo/${en.slug}` : '/sezione/evento#calendario',
      });
    }
  }
  return flat.slice(0, 8);
}

const PROJECT_SLIDE_GROUPS = [
  {
    key: 'proj-1',
    kicker: 'Tavole del Progetto · Visione Generale',
    title: 'Planimetrie e viali storici',
    slides: [
      { src: '/progetto/thumbs/slide-02.jpg', label: 'Inquadramento storico' },
      { src: '/progetto/thumbs/slide-06.jpg', label: 'Masterplan generale' },
      { src: '/progetto/thumbs/slide-07.jpg', label: 'Assi monumentali' },
      { src: '/progetto/thumbs/slide-11.jpg', label: 'Tempietto e piazzale' },
    ],
  },
  {
    key: 'proj-2',
    kicker: 'Tavole del Progetto · Spazi e Attività',
    title: 'Aree eventi, mercatini e ludoteca',
    slides: [
      { src: '/progetto/thumbs/slide-12.jpg', label: 'Area spettacoli' },
      { src: '/progetto/thumbs/slide-15.jpg', label: 'Percorsi espositivi' },
      { src: '/progetto/thumbs/slide-18.jpg', label: 'Spazi per famiglie' },
      { src: '/progetto/thumbs/slide-21.jpg', label: 'Aree gioco e verde' },
    ],
  },
  {
    key: 'proj-3',
    kicker: 'Tavole del Progetto · Architettura & Natura',
    title: 'Botanica, accoglienza e ristoro',
    slides: [
      { src: '/progetto/thumbs/slide-25.jpg', label: 'Patrimonio arboreo' },
      { src: '/progetto/thumbs/slide-28.jpg', label: 'Chioschi e servizi' },
      { src: '/progetto/thumbs/slide-31.jpg', label: 'Illuminazione artistica' },
      { src: '/progetto/thumbs/slide-34.jpg', label: 'Fruizione sostenibile' },
    ],
  },
];

const TYPE_LABEL = {
  notizia: 'comunicato',
  evento: 'Evento',
  avviso: 'Avviso',
  sponsorizzato: 'Sponsor',
};

const SPONSOR_LINKS = {
  'quarta-caffe': '/articolo/stefania-quarta-casa-quarta',
  'cristiana-vergari-academy': '/articolo/cristiana-vergari-yoga-villa-comunale',
};

const BASE_BLOCK_GAP = 22;

function parseGallery(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.filter(Boolean);
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
  } catch {
    return [];
  }
}

function chunkArray(arr, size) {
  const out = [];
  for (let i = 0; i < arr.length; i += size) {
    out.push(arr.slice(i, i + size));
  }
  return out;
}

function measureMainInnerHeight(mainCol) {
  if (!mainCol || !mainCol.children.length) return 0;
  const firstTop = mainCol.firstElementChild.getBoundingClientRect().top;
  let maxBottom = firstTop;
  for (const child of mainCol.children) {
    const r = child.getBoundingClientRect();
    if (r.height > 0 && r.bottom > maxBottom) {
      maxBottom = r.bottom;
    }
  }
  return Math.max(0, maxBottom - firstTop);
}

export default function PageAside({ excludeSlug = '', activeTo = '', skipType = '' }) {
  const asideRef = useRef(null);
  const heightCacheRef = useRef(new Map());
  const lastWidthRef = useRef(0);
  const syncGuardRef = useRef({ targetBucket: -1, blocksCount: -1, visited: new Set() });

  const [articles, setArticles] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [calendars, setCalendars] = useState([]);
  const [visibleCount, setVisibleCount] = useState(6);

  useEffect(() => {
    apiGet('/api/articles?limit=50')
      .then((rows) => setArticles(Array.isArray(rows) ? rows : []))
      .catch(() => setArticles([]));
    apiGet('/api/companies')
      .then((rows) => setCompanies(Array.isArray(rows) ? rows.filter((c) => c.logo_url) : []))
      .catch(() => setCompanies([]));
    apiGet('/api/calendar')
      .then((rows) => setCalendars(Array.isArray(rows) ? rows : []))
      .catch(() => setCalendars([]));
  }, []);

  const quickCalendar = useMemo(() => buildQuickCalendar(calendars), [calendars]);

  const others = useMemo(
    () =>
      articles.filter(
        (article) => article.slug !== excludeSlug && article.slug !== 'video-sidebar-home'
      ),
    [articles, excludeSlug]
  );

  const ordered = useMemo(() => {
    const preferred = skipType ? others.filter((article) => article.type !== skipType) : others;
    const filler = others.filter((article) => !preferred.some((item) => item.slug === article.slug));
    return [...preferred, ...filler];
  }, [others, skipType]);

  const allVideos = useMemo(() => {
    const list = [];
    const seen = new Set();

    // Priorità: elenco gestito da admin → Video sidebar Home (dal più recente in testa a scalare)
    const sidebarArt = articles.find((a) => a.slug === 'video-sidebar-home');
    if (sidebarArt) {
      let customTitles = {};
      if (sidebarArt.body) {
        try {
          const parsedBody = JSON.parse(sidebarArt.body);
          if (parsedBody && typeof parsedBody.titles === 'object' && parsedBody.titles) {
            customTitles = parsedBody.titles;
          }
        } catch {
          /* ignore */
        }
      }
      const arrUrls = parseGallery(sidebarArt.video_urls);
      const mainUrl = sidebarArt.video_url ? String(sidebarArt.video_url).trim() : '';
      const urls = (mainUrl && !arrUrls.includes(mainUrl) ? [mainUrl, ...arrUrls] : arrUrls).filter(
        Boolean
      );
      urls.forEach((url, idx) => {
        if (seen.has(url)) return;
        seen.add(url);
        let title = customTitles[url] || '';
        if (!title) {
          const matchedEv = others.find(
            (a) => a.video_url === url || parseGallery(a.video_urls).includes(url)
          );
          if (matchedEv?.title) {
            title = String(matchedEv.title).split(/[·|—]/)[0].trim();
          }
        }
        if (!title) {
          const uploadMatch = String(url).match(/\/uploads\/(\d{10,15})-/);
          if (uploadMatch) {
            const d = new Date(Number(uploadMatch[1]));
            title = !Number.isNaN(d.getTime())
              ? `In Villa · ${d.toLocaleDateString('it-IT', { day: 'numeric', month: 'short' })}`
              : 'In Villa';
          } else {
            const parts = String(url).split('/').filter(Boolean);
            const eventiIdx = parts.indexOf('eventi');
            if (eventiIdx >= 0 && parts[eventiIdx + 1]) {
              title = parts[eventiIdx + 1]
                .replace(/-/g, ' ')
                .replace(/\b\w/g, (c) => c.toUpperCase());
            } else {
              title = `Video ${idx + 1}`;
            }
          }
        }
        list.push({
          id: `sidebar-home-vid-${idx}`,
          title,
          subtitle: 'Dalla Villa Comunale',
          videoUrl: url,
          posterUrl: undefined,
          to: '/foto?categoria=video',
        });
      });
    }

    // Se la sezione sidebar è vuota, fallback sui video delle schede
    if (!list.length) {
      for (const art of ordered) {
        const urls = [art.video_url, ...parseGallery(art.video_urls)].filter(Boolean);
        urls.forEach((url, idx) => {
          if (seen.has(url)) return;
          seen.add(url);
          list.push({
            id: `art-vid-${art.id}-${idx}`,
            title: art.title,
            subtitle: art.subtitle,
            videoUrl: url,
            posterUrl: undefined,
            to: `/articolo/${art.slug}`,
          });
        });
      }
    }
    return list;
  }, [articles, ordered]);

  const allPhotoTiles = useMemo(() => {
    const items = [];
    const seen = new Set();
    for (const art of others) {
      const urls = [art.cover_url, ...parseGallery(art.gallery_urls)].filter(Boolean);
      for (const src of urls) {
        if (seen.has(src) || src.includes('logo')) continue;
        seen.add(src);
        items.push({
          key: `${art.slug}::${src}`,
          slug: art.slug,
          title: art.title,
          src,
        });
      }
    }
    return items;
  }, [others]);

  const middleBlocks = useMemo(() => {
    const blocks = [];

    // 1. Box editoriale principale
    blocks.push({
      key: 'editorial-intro',
      node: (
        <section className="sidebar-block aside-editorial-box" data-block-key="editorial-intro">
          <div className="section-kicker mb-1">Giardini Giuseppe Garibaldi</div>
          <h3 className="aside-box-title">La Villa Comunale vive tutto l’anno</h3>
          <p className="aside-box-text">
            Polmone verde storico nel cuore di Lecce, i Giardini pubblici Giuseppe Garibaldi sono da
            oltre un secolo il luogo d’incontro privilegiato della città: tra viali alberati
            monumentali, sculture storiche e l’iconico tempietto armonico, il parco accoglie
            famiglie, bambini, giovani e visitatori con mercatini artigianali, laboratori creativi,
            concerti dal vivo e benessere all’aria aperta.
          </p>
          <Link to="/progetto" className="aside-box-link">
            Scopri il progetto di riqualificazione →
          </Link>
        </section>
      ),
    });

    // 2. Categorie Eventi
    blocks.push({
      key: 'cat-pills',
      node: (
        <section className="sidebar-block" data-block-key="cat-pills">
          <h2 className="section-head">Categorie Eventi</h2>
          <div className="aside-cat-pills">
            {EVENT_CATEGORIES.map((cat) => (
              <Link
                key={cat.id}
                to={cat.id === 'tutti' ? '/sezione/evento' : `/sezione/evento?categoria=${cat.id}`}
                className="aside-cat-pill"
              >
                {cat.shortLabel}
              </Link>
            ))}
            <Link to="/foto?categoria=video" className="aside-cat-pill">
              ▶ Video
            </Link>
          </div>
        </section>
      ),
    });

    // 3. Partner della Villa
    if (companies.length > 0) {
      blocks.push({
        key: 'partners-grid',
        node: (
          <section className="sidebar-block" data-block-key="partners-grid">
            <h2 className="section-head">Partner della Villa</h2>
            <div className="aside-partner-grid">
              {companies.slice(0, 6).map((company) => {
                const internalTo = SPONSOR_LINKS[company.slug];
                const externalHref =
                  !internalTo && company.website && !company.website.includes('example.com')
                    ? company.website
                    : null;
                if (externalHref) {
                  return (
                    <a
                      key={company.id}
                      href={externalHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="aside-partner-item"
                      title={company.name}
                    >
                      <img src={company.logo_url} alt={company.name} loading="lazy" />
                    </a>
                  );
                }
                return (
                  <Link
                    key={company.id}
                    to={internalTo || '/sponsor'}
                    className="aside-partner-item"
                    title={company.name}
                  >
                    <img src={company.logo_url} alt={company.name} loading="lazy" />
                  </Link>
                );
              })}
            </div>
            <p className="mt-2 mb-0 d-flex justify-content-between flex-wrap gap-2">
              <Link to="/sponsor" className="aside-box-link">
                Tutti i partner →
              </Link>
              <Link to="/fai-pubblicita" className="aside-box-link">
                Fai pubblicità →
              </Link>
            </p>
          </section>
        ),
      });
    }

    // 4. Appuntamenti chiave (dal calendario admin)
    const quickItems = quickCalendar.filter((item) => !item.to.endsWith(`/${excludeSlug}`));
    if (quickItems.length > 0) {
      blocks.push({
        key: 'quick-calendar',
        node: (
          <section className="sidebar-block" data-block-key="quick-calendar">
            <h2 className="section-head">Appuntamenti chiave</h2>
            <ul className="list-unstyled mb-0">
              {quickItems.map((item) => (
                <li key={`${item.to}-${item.when}-${item.label}`}>
                  <div className="section-kicker mb-1">{item.when}</div>
                  <Link to={item.to} className="aside-title">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ),
      });
    }

    // 5. Primo video in evidenza
    if (allVideos[0]) {
      const v0 = allVideos[0];
      blocks.push({
        key: `video-${v0.id}`,
        node: (
          <section className="sidebar-block" data-block-key={`video-${v0.id}`}>
            <h2 className="section-head">Video in evidenza</h2>
            <Link to={v0.to} className="aside-title mb-1">
              {v0.title}
            </Link>
            {v0.subtitle && <p className="aside-video-caption">{v0.subtitle}</p>}
            <FacebookVideo url={v0.videoUrl} poster={v0.posterUrl} title={v0.title} />
          </section>
        ),
      });
    }

    // 6. Prima griglia foto eventi
    const photoGroups = chunkArray(allPhotoTiles, 4);
    if (photoGroups[0]) {
      blocks.push({
        key: 'photos-group-0',
        node: (
          <section className="sidebar-block" data-block-key="photos-group-0">
            <h2 className="section-head">Scatti dagli eventi</h2>
            <div className="aside-photo-grid">
              {photoGroups[0].map((item) => (
                <Link key={item.key} to={`/articolo/${item.slug}`} className="aside-photo-tile" title={item.title}>
                  <img src={item.src} alt={item.title} loading="lazy" />
                  <span>{item.title}</span>
                </Link>
              ))}
            </div>
            <p className="mt-2 mb-0">
              <Link to="/foto" className="aside-box-link">
                Tutte le foto e i video →
              </Link>
            </p>
          </section>
        ),
      });
    }

    // 7. Anteprima progetto
    blocks.push({
      key: 'project-main-card',
      node: (
        <section className="sidebar-block aside-project-card" data-block-key="project-main-card">
          <div className="section-kicker mb-1">Architettura & Verde</div>
          <h3 className="aside-box-title">Il nuovo volto dei Giardini Garibaldi</h3>
          <Link to="/progetto" className="aside-project-thumb">
            <img src="/progetto/slide-01.jpg" alt="Progetto Giardini Giuseppe Garibaldi Lecce" loading="lazy" />
          </Link>
          <p className="aside-deck mb-2">
            Planimetrie, aree tematiche, ludoteca, chioschi e spazi per eventi culturali in Villa Comunale.
          </p>
          <div className="d-flex flex-wrap gap-3">
            <Link to="/progetto" className="aside-box-link">
              Il progetto →
            </Link>
            <Link to="/progetto/foto" className="aside-box-link">
              Tavole e foto →
            </Link>
          </div>
        </section>
      ),
    });

    // 8+. Alternanza equilibrata di notizie, video, gallerie fotografiche, tavole progetto e calendari
    const newsChunks = chunkArray(ordered, 4);
    const maxRounds = Math.max(
      newsChunks.length,
      allVideos.length,
      photoGroups.length,
      PROJECT_SLIDE_GROUPS.length,
      calendars.length
    );

    for (let r = 0; r < maxRounds; r += 1) {
      if (newsChunks[r]) {
        const key = `news-chunk-${r}`;
        blocks.push({
          key,
          node: (
            <section className="sidebar-block" data-block-key={key}>
              <h2 className="section-head">
                {r === 0 ? 'Altre notizie & Schede' : `Dalla Villa · Rassegna ${r + 1}`}
              </h2>
              <ul className="list-unstyled mb-0">
                {newsChunks[r].map((article) => (
                  <li key={article.id}>
                    <div className="section-kicker mb-1">{TYPE_LABEL[article.type] || article.type}</div>
                    <Link to={`/articolo/${article.slug}`} className="aside-title">
                      {article.title}
                    </Link>
                    {article.subtitle && <p className="aside-deck">{article.subtitle}</p>}
                  </li>
                ))}
              </ul>
            </section>
          ),
        });
      }

      if (r > 0 && allVideos[r]) {
        const vid = allVideos[r];
        const key = `video-${vid.id}`;
        blocks.push({
          key,
          node: (
            <section className="sidebar-block" data-block-key={key}>
              <h2 className="section-head">Video dalla Villa</h2>
              <Link to={vid.to} className="aside-title mb-1">
                {vid.title}
              </Link>
              {vid.subtitle && <p className="aside-video-caption">{vid.subtitle}</p>}
              <FacebookVideo url={vid.videoUrl} poster={vid.posterUrl} title={vid.title} />
            </section>
          ),
        });
      }

      if (r > 0 && photoGroups[r]) {
        const key = `photos-group-${r}`;
        blocks.push({
          key,
          node: (
            <section className="sidebar-block" data-block-key={key}>
              <h2 className="section-head">Galleria Eventi · Selezione {r + 1}</h2>
              <div className="aside-photo-grid">
                {photoGroups[r].map((item) => (
                  <Link key={item.key} to={`/articolo/${item.slug}`} className="aside-photo-tile" title={item.title}>
                    <img src={item.src} alt={item.title} loading="lazy" />
                    <span>{item.title}</span>
                  </Link>
                ))}
              </div>
            </section>
          ),
        });
      }

      if (PROJECT_SLIDE_GROUPS[r]) {
        const pg = PROJECT_SLIDE_GROUPS[r];
        blocks.push({
          key: pg.key,
          node: (
            <section className="sidebar-block" data-block-key={pg.key}>
              <div className="section-kicker mb-1">{pg.kicker}</div>
              <h2 className="section-head">{pg.title}</h2>
              <div className="aside-photo-grid">
                {pg.slides.map((sl) => (
                  <Link key={sl.src} to="/progetto/foto" className="aside-photo-tile" title={sl.label}>
                    <img src={sl.src} alt={sl.label} loading="lazy" />
                    <span>{sl.label}</span>
                  </Link>
                ))}
              </div>
            </section>
          ),
        });
      }

      if (calendars[r]) {
        const cal = calendars[r];
        const key = `cal-summary-${cal.id}`;
        blocks.push({
          key,
          node: (
            <section className="sidebar-block aside-editorial-box" data-block-key={key}>
              <div className="section-kicker mb-1">Programma Ufficiale</div>
              <h3 className="aside-box-title">{cal.period}</h3>
              <ul className="list-unstyled mb-0">
                {(cal.entries || []).slice(0, 4).map((en, i) => (
                  <li key={en.id || i}>
                    <div className="section-kicker mb-1">{en.dates}</div>
                    {en.slug ? (
                      <Link to={`/articolo/${en.slug}`} className="aside-title">
                        {en.title}
                      </Link>
                    ) : (
                      <span className="aside-title">{en.title}</span>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ),
        });
      }
    }

    // Schede illustrate singole per coprire anche pagine lunghissime con precisione fine
    for (const art of ordered) {
      if (!art.cover_url || art.cover_url.includes('logo')) continue;
      const key = `spotlight-card-${art.slug}`;
      blocks.push({
        key,
        node: (
          <section className="sidebar-block aside-project-card" data-block-key={key}>
            <div className="section-kicker mb-1">{TYPE_LABEL[art.type] || 'In Villa'}</div>
            <h3 className="aside-box-title">
              <Link to={`/articolo/${art.slug}`}>{art.title}</Link>
            </h3>
            <Link to={`/articolo/${art.slug}`} className="aside-project-thumb">
              <img src={art.cover_url} alt={art.title} loading="lazy" />
            </Link>
            {art.subtitle && <p className="aside-deck mb-2">{art.subtitle}</p>}
            <Link to={`/articolo/${art.slug}`} className="aside-box-link">
              Approfondisci →
            </Link>
          </section>
        ),
      });
    }

    blocks.push({
      key: 'visit-villa-box',
      node: (
        <section className="sidebar-block aside-editorial-box" data-block-key="visit-villa-box">
          <div className="section-kicker mb-1">Ingresso Libero · Lecce Centro</div>
          <h3 className="aside-box-title">Vieni a vivere la Villa Comunale</h3>
          <p className="aside-box-text mb-2">
            Giardini pubblici Giuseppe Garibaldi · Via XXV Luglio, a due passi da Piazza
            Sant’Oronzo (73100 Lecce). Eventi, mercatini, musica, laboratori e benessere nel verde.
          </p>
          <div className="d-flex flex-wrap justify-content-between gap-2">
            <Link to="/sezione/evento#calendario" className="aside-box-link">
              Calendario →
            </Link>
            <Link to="/lavora-con-noi" className="aside-box-link">
              Collabora →
            </Link>
          </div>
        </section>
      ),
    });

    return blocks;
  }, [allPhotoTiles, allVideos, calendars, companies, excludeSlug, ordered, quickCalendar]);

  useEffect(() => {
    heightCacheRef.current.clear();
    syncGuardRef.current = { targetBucket: -1, blocksCount: -1, visited: new Set() };
  }, [activeTo, excludeSlug, skipType, articles.length, companies.length]);

  const syncSidebarHeight = useCallback(() => {
    const asideEl = asideRef.current;
    if (!asideEl) return;

    if (window.innerWidth < 992) {
      setVisibleCount((prev) => (prev === 6 ? prev : 6));
      return;
    }

    const rowEl = asideEl.closest('.row');
    const mainCol = rowEl?.querySelector('.sheet-main');
    if (!mainCol) return;

    const currentWidth = Math.round(asideEl.offsetWidth || asideEl.clientWidth);
    if (lastWidthRef.current === 0) {
      lastWidthRef.current = currentWidth;
    } else if (Math.abs(currentWidth - lastWidthRef.current) > 24) {
      heightCacheRef.current.clear();
      syncGuardRef.current = { targetBucket: -1, blocksCount: -1, visited: new Set() };
      lastWidthRef.current = currentWidth;
    }

    const targetHeight = measureMainInnerHeight(mainCol);
    if (targetHeight <= 0) return;

    // Misura altezza dei figli attualmente renderizzati in asideEl
    const children = Array.from(asideEl.children);
    let fixedHeight = 0;
    const renderedMiddleHeights = [];

    for (const child of children) {
      const h = Math.max(child.getBoundingClientRect().height, child.scrollHeight || 0);
      const blockKey = child.getAttribute('data-block-key');
      if (blockKey) {
        if (h >= 60) {
          heightCacheRef.current.set(blockKey, h);
        }
        renderedMiddleHeights.push({ key: blockKey, h });
      } else {
        fixedHeight += h;
      }
    }

    // Conteggio gap base tra tutti gli elementi (2 fissi sopra + 1 fisso sotto + N centrali)
    const fixedCount = children.length - renderedMiddleHeights.length;
    const totalWithCount = (count) => {
      let sum = fixedHeight;
      for (let i = 0; i < count; i += 1) {
        const key = middleBlocks[i]?.key;
        const h =
          i < renderedMiddleHeights.length
            ? renderedMiddleHeights[i].h
            : heightCacheRef.current.get(key) ?? 380;
        sum += h;
      }
      const totalItems = fixedCount + count;
      if (totalItems > 1) {
        sum += (totalItems - 1) * BASE_BLOCK_GAP;
      }
      return sum;
    };

    const currentCount = renderedMiddleHeights.length;
    const currentNatural = totalWithCount(currentCount);

    const targetBucket = Math.round(targetHeight / 12);
    if (
      syncGuardRef.current.targetBucket !== targetBucket ||
      syncGuardRef.current.blocksCount !== middleBlocks.length
    ) {
      syncGuardRef.current = {
        targetBucket,
        blocksCount: middleBlocks.length,
        visited: new Set([currentCount]),
      };
    } else {
      syncGuardRef.current.visited.add(currentCount);
    }

    const applyNextCount = (desired) => {
      const clampedNext = Math.max(0, Math.min(desired, middleBlocks.length));
      if (clampedNext === currentCount) return;
      if (syncGuardRef.current.visited.has(clampedNext)) return;
      syncGuardRef.current.visited.add(clampedNext);
      setVisibleCount((prev) => {
        const clampedPrev = Math.max(0, Math.min(prev, middleBlocks.length));
        return clampedPrev === clampedNext ? prev : clampedNext;
      });
    };

    // Se la sidebar supera l'altezza della colonna sinistra, riduci subito al massimo che entra
    if (currentNatural > targetHeight + 6 && currentCount > 0) {
      let best = 0;
      for (let k = currentCount - 1; k >= 0; k -= 1) {
        if (totalWithCount(k) <= targetHeight + 6) {
          best = k;
          break;
        }
      }
      applyNextCount(best);
      return;
    }

    // Se la sidebar e' piu' corta della colonna sinistra, aggiungi blocchi finche' entrano senza sforare
    if (currentNatural < targetHeight - 36 && currentCount < middleBlocks.length) {
      let nextCount = currentCount;
      while (nextCount < middleBlocks.length) {
        const nextBlock = middleBlocks[nextCount];
        const knownH = heightCacheRef.current.get(nextBlock.key);
        if (knownH !== undefined) {
          if (totalWithCount(nextCount) + knownH + BASE_BLOCK_GAP <= targetHeight + 6) {
            nextCount += 1;
          } else {
            break;
          }
        } else {
          // Blocco non ancora misurato: sblocca solo se lo spazio residuo puo' contenere un blocco reale
          const deficit = targetHeight + 6 - totalWithCount(nextCount) - BASE_BLOCK_GAP;
          if (deficit < 180) {
            break;
          }
          const jump = Math.max(1, Math.min(middleBlocks.length - nextCount, Math.floor(deficit / 520)));
          nextCount += jump;
          break;
        }
      }
      applyNextCount(nextCount);
    }
  }, [middleBlocks]);

  useLayoutEffect(() => {
    syncSidebarHeight();
  }, [syncSidebarHeight, visibleCount, articles, companies]);

  useEffect(() => {
    const asideEl = asideRef.current;
    const mainCol = asideEl?.closest('.row')?.querySelector('.sheet-main');
    if (!asideEl || !mainCol) return undefined;

    let rafId = 0;
    const schedule = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(syncSidebarHeight);
    };

    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(schedule) : null;
    if (ro) {
      ro.observe(mainCol);
      for (const child of mainCol.children) ro.observe(child);
      ro.observe(asideEl);
    }

    window.addEventListener('resize', schedule);
    mainCol.addEventListener('load', schedule, true);
    asideEl.addEventListener('load', schedule, true);
    mainCol.addEventListener('loadedmetadata', schedule, true);
    asideEl.addEventListener('loadedmetadata', schedule, true);

    const t1 = setTimeout(schedule, 250);
    const t2 = setTimeout(schedule, 900);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(t1);
      clearTimeout(t2);
      if (ro) ro.disconnect();
      window.removeEventListener('resize', schedule);
      mainCol.removeEventListener('load', schedule, true);
      asideEl.removeEventListener('load', schedule, true);
      mainCol.removeEventListener('loadedmetadata', schedule, true);
      asideEl.removeEventListener('loadedmetadata', schedule, true);
    };
  }, [syncSidebarHeight, articles.length]);

  const clampedCount = Math.max(0, Math.min(visibleCount, middleBlocks.length));

  return (
    <aside ref={asideRef} className="page-aside">
      <nav className="aside-menu" aria-label="Sezioni">
        {MENU.map((item) => (
          <Link key={item.to} to={item.to} className={item.to === activeTo ? 'is-active' : undefined}>
            {item.label}
          </Link>
        ))}
      </nav>

      <AdSlot code="sidebar-home" variant="panel" className="aside-ad-fixed" />

      {middleBlocks.slice(0, clampedCount).map((block) => (
        <div key={block.key} data-block-key={block.key} className="aside-block-wrap">
          {block.node}
        </div>
      ))}

      <section className="sidebar-block aside-contacts-final mb-0">
        <h2 className="section-head">Contatti</h2>
        <ul className="list-unstyled mb-0 aside-live">
          <li>
            <a href="mailto:info@villacomunalelecce.it">
              Scrivici · info@villacomunalelecce.it
            </a>
          </li>
        </ul>
        <h3 className="aside-staff-head">
          <Link to="/contatti" className="aside-staff-head-link">
            Contatti di telefono
          </Link>
        </h3>
        <ul className="list-unstyled mb-0 aside-staff">
          {STAFF_CONTACTS.map((c) => (
            <li key={c.id}>
              <a href={`tel:+39${c.phone}`}>
                <span className="aside-staff-label">
                  {c.area} · {c.name}
                </span>
                <span className="aside-staff-phone">{c.display}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </aside>
  );
}
