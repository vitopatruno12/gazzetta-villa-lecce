import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiGet } from '../api/client';
import { EVENT_CATEGORIES } from '../data/eventsCalendar';
import { EXTRA_VIDEOS } from '../data/extraVideos';
import AdSlot from './AdSlot';
import FacebookVideo from './FacebookVideo';

const MENU = [
  { to: '/foto', label: 'Foto' },
  { to: '/sezione/notizia', label: 'Cronaca' },
  { to: '/sezione/evento', label: 'Eventi' },
  { to: '/sezione/avviso', label: 'Avvisi' },
  { to: '/progetto', label: 'Il progetto' },
];

const QUICK_CALENDAR = [
  { when: 'Tutti i venerdì', label: 'Yoga, Pilates & Yoga Bambini', to: '/articolo/cristiana-vergari-yoga-villa-comunale' },
  { when: 'Tutte le domeniche', label: 'Passeggiata con i Pony', to: '/articolo/passeggiata-con-i-pony' },
  { when: 'Dal 5 dicembre', label: 'Mercatini dell’Artigianato Salentino', to: '/articolo/mercatini-di-natale-in-villa' },
  { when: '5, 12, 19, 26 dic · 2 gen', label: 'Musica Live e Jam Session in Villa', to: '/articolo/musica-live-e-jam-session' },
  { when: '11 e 24 dic · 1 gen', label: 'Rapaci in Villa · Yuna Lucky Owl', to: '/articolo/spettacolo-con-i-falchi' },
  { when: '20 dicembre', label: 'RUNCORE Give More · Christmas Run', to: '/articolo/runcore-christmas-run' },
  { when: '23 – 27 dicembre', label: 'Il Villaggio di Babbo Natale', to: '/articolo/villaggio-di-babbo-natale' },
  { when: 'Dicembre – Gennaio', label: 'Villa Lab · Cartapesta e Terracotta', to: '/articolo/laboratorio-cartapesta-e-argilla' },
  { when: 'Febbraio 2027', label: 'Lecce Comic · Fumetto e Cultura Pop', to: '/articolo/lecce-comic' },
];

const TYPE_LABEL = {
  notizia: 'Cronaca',
  evento: 'Evento',
  avviso: 'Avviso',
  sponsorizzato: 'Sponsor',
};

const SPONSOR_LINKS = {
  'quarta-caffe': '/articolo/stefania-quarta-casa-quarta',
  'cristiana-vergari-academy': '/articolo/cristiana-vergari-yoga-villa-comunale',
};

export default function PageAside({ excludeSlug = '', activeTo = '', skipType = '' }) {
  const [articles, setArticles] = useState([]);
  const [companies, setCompanies] = useState([]);

  useEffect(() => {
    apiGet('/api/articles?limit=36')
      .then((rows) => setArticles(Array.isArray(rows) ? rows : []))
      .catch(() => setArticles([]));
    apiGet('/api/companies')
      .then((rows) => setCompanies(Array.isArray(rows) ? rows.filter((c) => c.logo_url) : []))
      .catch(() => setCompanies([]));
  }, []);

  const isLongSection = activeTo === '/sezione/evento' || activeTo === '/foto';

  const others = articles.filter((article) => article.slug !== excludeSlug);
  const preferred = skipType ? others.filter((article) => article.type !== skipType) : others;
  const filler = others.filter((article) => !preferred.some((item) => item.slug === article.slug));
  const ordered = [...preferred, ...filler];

  const featuredVideos = useMemo(() => {
    const list = [];
    const seen = new Set();
    for (const extra of EXTRA_VIDEOS) {
      if (!extra.videoUrl || seen.has(extra.videoUrl)) continue;
      seen.add(extra.videoUrl);
      list.push({
        id: extra.id,
        title: extra.title,
        subtitle: extra.subtitle,
        videoUrl: extra.videoUrl,
        posterUrl: extra.posterUrl,
        to: extra.to,
      });
    }
    for (const art of ordered) {
      if (!art.video_url || seen.has(art.video_url)) continue;
      seen.add(art.video_url);
      list.push({
        id: `art-${art.id}`,
        title: art.title,
        subtitle: art.subtitle,
        videoUrl: art.video_url,
        posterUrl: undefined,
        to: `/articolo/${art.slug}`,
      });
    }
    return list.slice(0, isLongSection ? 3 : 1);
  }, [ordered, isLongSection]);

  const photoHighlights = useMemo(() => {
    const items = [];
    const seen = new Set();
    for (const art of others) {
      if (!art.cover_url || seen.has(art.cover_url)) continue;
      if (art.cover_url.includes('logo')) continue;
      seen.add(art.cover_url);
      items.push({
        slug: art.slug,
        title: art.title,
        src: art.cover_url,
      });
      if (items.length >= 6) break;
    }
    return items;
  }, [others]);

  const news = ordered.slice(0, isLongSection ? 16 : 12);

  return (
    <aside className="page-aside">
      <nav className="aside-menu" aria-label="Sezioni">
        {MENU.map((item) => (
          <Link key={item.to} to={item.to} className={item.to === activeTo ? 'is-active' : undefined}>
            {item.label}
          </Link>
        ))}
      </nav>

      <AdSlot code="sidebar-home" variant="panel" className="mb-4" />

      <section className="sidebar-block aside-editorial-box">
        <div className="section-kicker mb-1">Giardini Giuseppe Garibaldi</div>
        <h3 className="aside-box-title">La Villa Comunale vive tutto l’anno</h3>
        <p className="aside-box-text">
          Polmone verde storico nel cuore di Lecce, i Giardini pubblici Giuseppe Garibaldi sono da
          oltre un secolo il luogo d’incontro privilegiato della città: tra viali alberati
          monumentali, sculture storiche e l’iconico tempietto armonico, il parco accoglie
          famiglie, bambini, giovani e visitatori con un calendario continuo di mercatini
          dell’artigianato salentino, laboratori creativi di cartapesta e creta, concerti dal vivo,
          educazione ambientale e attività dedicate al benessere psicofisico all’aria aperta.
        </p>
        <Link to="/progetto" className="aside-box-link">
          Scopri il progetto di riqualificazione →
        </Link>
      </section>

      {featuredVideos.map((vid, idx) => (
        <section key={vid.id} className="sidebar-block">
          <h2 className="section-head">{idx === 0 ? 'Video in evidenza' : 'Video dalla Villa'}</h2>
          <Link to={vid.to} className="aside-title mb-1">
            {vid.title}
          </Link>
          {vid.subtitle && <p className="aside-video-caption">{vid.subtitle}</p>}
          <FacebookVideo url={vid.videoUrl} poster={vid.posterUrl} title={vid.title} />
        </section>
      ))}

      <section className="sidebar-block">
        <h2 className="section-head">Appuntamenti chiave</h2>
        <ul className="list-unstyled mb-0">
          {QUICK_CALENDAR.filter((item) => !item.to.endsWith(`/${excludeSlug}`)).map((item) => (
            <li key={item.to}>
              <div className="section-kicker mb-1">{item.when}</div>
              <Link to={item.to} className="aside-title">
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {photoHighlights.length > 0 && (
        <section className="sidebar-block">
          <h2 className="section-head">Scatti dagli eventi</h2>
          <div className="aside-photo-grid">
            {photoHighlights.map((item) => (
              <Link key={item.slug} to={`/articolo/${item.slug}`} className="aside-photo-tile" title={item.title}>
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
      )}

      {news.length > 0 && (
        <section className="sidebar-block">
          <h2 className="section-head"> Approfondimenti & Schede</h2>
          <ul className="list-unstyled mb-0">
            {news.map((article) => (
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
      )}

      <section className="sidebar-block aside-project-card">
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

      <div className="page-aside-sticky">
        <section className="sidebar-block">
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

        {companies.length > 0 && (
          <section className="sidebar-block">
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
        )}

        <section className="sidebar-block">
          <h2 className="section-head">In diretta & Contatti</h2>
          <ul className="list-unstyled mb-0 aside-live">
            <li>
              <a href="https://radionorba.it/" target="_blank" rel="noopener noreferrer">
                Radio Norba · Diretta radio
              </a>
            </li>
            <li>
              <a href="https://telenorba.it/" target="_blank" rel="noopener noreferrer">
                Tele Norba · Diretta TV
              </a>
            </li>
            <li>
              <a
                href="https://www.instagram.com/lavillacomunale_lecce/"
                target="_blank"
                rel="noopener noreferrer"
              >
                Instagram · @lavillacomunale_lecce
              </a>
            </li>
            <li>
              <a href="mailto:andiamo.lavilla@gmail.com">
                Scrivici · andiamo.lavilla@gmail.com
              </a>
            </li>
          </ul>
        </section>

        <section className="sidebar-block aside-editorial-box mb-0">
          <div className="section-kicker mb-1">Ingresso Libero · Lecce Centro</div>
          <h3 className="aside-box-title">Vieni a vivere la Villa Comunale</h3>
          <p className="aside-box-text">
            Giardini pubblici Giuseppe Garibaldi · Via XXV Luglio, a due passi da Piazza
            Sant’Oronzo (73100 Lecce). Scopri ogni settimana mercatini artigianali, musica dal vivo,
            laboratori per bambini, benessere nel verde e incontri culturali aperti a tutta la
            città.
          </p>
          <div className="d-flex flex-wrap justify-content-between gap-2">
            <Link to="/sezione/evento#calendario" className="aside-box-link">
              Calendario completo →
            </Link>
            <Link to="/lavora-con-noi" className="aside-box-link">
              Collabora con noi →
            </Link>
          </div>
        </section>
      </div>
    </aside>
  );
}
