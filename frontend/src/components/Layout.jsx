import { useCallback, useEffect, useRef, useState } from 'react';
import { Container, Nav, Navbar } from 'react-bootstrap';
import { flushSync } from 'react-dom';
import { Link, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import SideMenu from './SideMenu';
import SocialIcon from './SocialIcon';
import UpcomingEventsBanner from './UpcomingEventsBanner';
import CollaboratePopup, { openCollaboratePopup } from './CollaboratePopup';
import WeatherBadge from './WeatherBadge';
import { apiGet } from '../api/client';
import { useClientAuth } from '../auth/ClientAuth';
import { EVENT_CATEGORIES, FEATURED_DROPDOWN_EVENTS } from '../data/eventsCalendar';
import { BROADCASTS, SOCIALS } from '../data/social';

const FOOTER_COLUMNS = [
  {
    title: 'Sezioni',
    links: [
      { to: '/', label: 'Home' },
      { to: '/chi-siamo', label: 'Chi siamo' },
      { to: '/progetto', label: 'Il progetto · Giardini Garibaldi' },
      { to: '/progetto/foto', label: 'Foto del progetto' },
      { to: '/foto', label: 'Archivio' },
      { to: '/sezione/notizia', label: 'Notizie' },
      { to: '/sezione/evento', label: 'Appuntamenti' },
      { to: '/sezione/attrazione', label: 'Attrazioni & Divertimento (Giostre)' },
      { to: '/sezione/evento?categoria=presepe-contemporaneo', label: 'Presepe Contemporaneo' },
      { to: '/foto?categoria=sport-e-crescita', label: 'Sport e Crescita' },
      { to: '/recensioni', label: 'Recensioni eventi' },
      { to: '/sezione/avviso', label: 'Avvisi' },
      { to: '/contatti', label: 'Contatti' },
      { to: '/sponsor', label: 'Partner' },
    ],
  },
  {
    title: 'Informazioni & Privacy',
    links: [
      { to: '/fai-pubblicita', label: 'Fai pubblicità' },
      { to: '/lavora-con-noi', label: 'Lavora con noi' },
      { href: 'mailto:info@villacomunalelecce.it', label: 'info@villacomunalelecce.it' },
      { to: '/privacy', label: 'Informativa Privacy (Sito & App)' },
      {
        href: 'https://www.iubenda.com/privacy-policy/97911711',
        className: 'iubenda-white iubenda-noiframe iubenda-embed',
        title: 'Privacy Policy ',
        iubendaEmbed: true,
        label: 'Privacy Policy',
      },
      {
        href: 'https://www.iubenda.com/privacy-policy/97911711/cookie-policy',
        className: 'iubenda-white iubenda-noiframe iubenda-embed',
        title: 'Cookie Policy ',
        iubendaEmbed: true,
        label: 'Cookie Policy',
      },
      { href: '#', className: 'iubenda-cs-preferences-link', label: 'Preferenze Cookie' },
      { to: '/eliminazione-account', label: 'Eliminazione account' },
    ],
  },
];

function todayLabel() {
  return new Date().toLocaleDateString('it-IT', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function SearchLens() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [q, setQ] = useState(params.get('q') || '');

  useEffect(() => {
    setQ(params.get('q') || '');
  }, [params]);

  function onSubmit(event) {
    event.preventDefault();
    const query = q.trim();
    if (!query) return;
    navigate(`/cerca?q=${encodeURIComponent(query)}`);
  }

  return (
    <form className="top-search" onSubmit={onSubmit} role="search">
      <input
        value={q}
        onChange={(event) => setQ(event.target.value)}
        aria-label="Cerca su Villa Comunale"
        placeholder="Cerca"
      />
      <button type="submit" aria-label="Cerca">
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
          <circle cx="10.5" cy="10.5" r="6.25" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="M15.2 15.2 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </button>
    </form>
  );
}

function usePageTurn() {
  const navigate = useNavigate();
  const location = useLocation();
  const firstKey = useRef(location.key);
  const turnedByView = useRef(false);

  useEffect(() => {
    const onClick = (event) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = event.target.closest('a[href]');
      if (!anchor || anchor.hasAttribute('download')) return;
      if (anchor.target && anchor.target !== '_self') return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      if (typeof document.startViewTransition !== 'function') return;

      event.preventDefault();
      event.stopPropagation();
      const next = `${url.pathname}${url.search}${url.hash}`;
      turnedByView.current = true;
      try {
        document.startViewTransition(() => {
          flushSync(() => {
            navigate(next);
            window.scrollTo(0, 0);
          });
        })
          .finished.catch(() => {})
          .finally(() => {
            turnedByView.current = false;
            window.scrollTo(0, 0);
          });
      } catch {
        turnedByView.current = false;
        navigate(next);
        window.scrollTo(0, 0);
      }
    };

    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [navigate]);

  return {
    location,
    cssTurn: location.key !== firstKey.current && !turnedByView.current,
  };
}

const DEFAULT_MASTHEAD_LOGO = '/assets/logo-villa-comunale.png?v=20261203c';
const SITE_LOGO_CACHE_KEY = 'villa_site_logo_url';
const SITE_LOGO_SHAPE_CACHE_KEY = 'villa_site_logo_shape';

export default function Layout() {
  const { location, cssTurn } = usePageTurn();
  const { user } = useClientAuth();
  const client = user?.role === 'cliente' ? user : null;
  const [siteLogoUrl, setSiteLogoUrl] = useState(() => {
    try {
      return localStorage.getItem(SITE_LOGO_CACHE_KEY) || DEFAULT_MASTHEAD_LOGO;
    } catch {
      return DEFAULT_MASTHEAD_LOGO;
    }
  });
  const [siteLogoShape, setSiteLogoShape] = useState(() => {
    try {
      return localStorage.getItem(SITE_LOGO_SHAPE_CACHE_KEY) === 'free' ? 'free' : 'circle';
    } catch {
      return 'circle';
    }
  });
  const [menuOpen, setMenuOpen] = useState(false);
  const [hoverMenu, setHoverMenu] = useState(null);
  const [pinnedMenu, setPinnedMenu] = useState(null);
  const openDropdown = pinnedMenu || hoverMenu;
  const navLinksRef = useRef(null);
  const closeAllDropdowns = useCallback(() => {
    setHoverMenu(null);
    setPinnedMenu(null);
  }, []);
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  useEffect(() => {
    closeMenu();
    closeAllDropdowns();
  }, [location.pathname, location.search, location.hash, closeMenu, closeAllDropdowns]);

  useEffect(() => {
    if (!openDropdown) return undefined;
    const onOutside = (event) => {
      if (navLinksRef.current && !navLinksRef.current.contains(event.target)) {
        closeAllDropdowns();
      }
    };
    const onEscape = (event) => {
      if (event.key === 'Escape') closeAllDropdowns();
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEscape);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEscape);
    };
  }, [openDropdown, closeAllDropdowns]);

  useEffect(() => {
    let alive = true;
    apiGet('/api/site-logo')
      .then((cfg) => {
        if (!alive || !cfg) return;
        const nextShape = cfg.shape === 'free' ? 'free' : 'circle';
        setSiteLogoShape(nextShape);
        try {
          localStorage.setItem(SITE_LOGO_SHAPE_CACHE_KEY, nextShape);
        } catch {
          /* ignore */
        }

        if (cfg.isCustom && cfg.logoUrl) {
          const resolved = cfg.updatedAt
            ? `${cfg.logoUrl}${cfg.logoUrl.includes('?') ? '&' : '?'}t=${encodeURIComponent(cfg.updatedAt)}`
            : cfg.logoUrl;
          setSiteLogoUrl(resolved);
          try {
            localStorage.setItem(SITE_LOGO_CACHE_KEY, resolved);
          } catch {
            /* ignore */
          }
          document
            .querySelectorAll('link[rel="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"]')
            .forEach((linkEl) => {
              linkEl.setAttribute('href', resolved);
            });
        } else {
          setSiteLogoUrl(DEFAULT_MASTHEAD_LOGO);
          try {
            localStorage.removeItem(SITE_LOGO_CACHE_KEY);
          } catch {
            /* ignore */
          }
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [location.pathname]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname, location.search, location.key]);

  useEffect(() => {
    const existing = document.querySelectorAll('script[data-iubenda-loader="true"]');
    existing.forEach((node) => node.remove());

    const script = document.createElement('script');
    script.type = 'text/javascript';
    script.src = 'https://cdn.iubenda.com/iubenda.js';
    script.async = true;
    script.dataset.iubendaLoader = 'true';

    const firstScript = document.getElementsByTagName('script')[0];
    if (firstScript && firstScript.parentNode) {
      firstScript.parentNode.insertBefore(script, firstScript);
    } else {
      document.body.appendChild(script);
    }
  }, [location.key]);

  return (
    <div
      className={cssTurn ? 'newspaper-sheet newspaper-sheet-fallback' : 'newspaper-sheet'}
      key={location.key}
    >
      <div className="top-bar">
        <Container>
          <div className="inner">
            <div className="top-lead">
            <button
              type="button"
              className={`nav-burger${menuOpen ? ' is-open' : ''}`}
              aria-label={menuOpen ? 'Chiudi menu' : 'Apri menu'}
              aria-expanded={menuOpen}
              aria-controls="side-menu"
              onClick={() => setMenuOpen((value) => !value)}
            >
              <span />
              <span />
              <span />
            </button>
            <div className="top-place">
              <span>{todayLabel()}</span>
              <span>Lecce</span>
            </div>
            </div>
            <div className="top-tools">
              <SearchLens />
              <button
                type="button"
                className="top-collab-btn"
                onClick={() => openCollaboratePopup()}
              >
                Collabora
              </button>
              {client ? (
                <Link className="top-login" to="/profilo">
                  {client.first_name || 'Profilo'}
                </Link>
              ) : (
                <Link className="top-login" to="/accedi">
                  Login
                </Link>
              )}
            </div>
          </div>
        </Container>
      </div>

      <header className="site-masthead">
        <Container>
          <Link to="/" className="masthead-brand">
            <span className="masthead-text masthead-text-left">LA VILLA</span>
            <img
              className={
                siteLogoShape === 'free' ? 'stemma-lecce stemma-lecce-free' : 'stemma-lecce'
              }
              src={siteLogoUrl}
              alt="La Villa Comunale di Lecce"
              width="132"
              height="132"
              onError={(e) => {
                if (e.currentTarget.src && !e.currentTarget.src.includes('logo-villa-comunale.png')) {
                  setSiteLogoUrl(DEFAULT_MASTHEAD_LOGO);
                }
              }}
            />
            <span className="masthead-text masthead-text-right">
              <span className="masthead-villa">COMUNALE</span>
            </span>
            <span className="masthead-rule masthead-rule-left" aria-hidden="true" />
            <span className="masthead-rule masthead-rule-right" aria-hidden="true" />
          </Link>
          <p className="site-tagline">Notizie · Eventi · Vita cittadina</p>
          <WeatherBadge />
        </Container>
      </header>

      <Navbar className="site-nav sticky-top">
        <Container className="site-nav-inner">
          <Nav ref={navLinksRef} className="site-nav-links">
            <Nav.Link as={NavLink} to="/" end>
              Home
            </Nav.Link>
            <Nav.Link as={NavLink} to="/chi-siamo">
              Chi siamo
            </Nav.Link>

            <div
              className={`nav-events-dropdown${openDropdown === 'progetto' ? ' is-open' : ''}`}
              onPointerEnter={(e) => {
                if (e.pointerType === 'mouse') setHoverMenu('progetto');
              }}
              onPointerLeave={(e) => {
                if (e.pointerType === 'mouse') {
                  setHoverMenu((curr) => (curr === 'progetto' ? null : curr));
                }
              }}
            >
              <div className="nav-events-trigger">
                <Nav.Link as={NavLink} to="/progetto">
                  Il progetto
                </Nav.Link>
                <button
                  type="button"
                  className="nav-events-caret"
                  aria-label="Apri menu Il progetto"
                  aria-expanded={openDropdown === 'progetto'}
                  onClick={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    setPinnedMenu((curr) => (curr === 'progetto' ? null : 'progetto'));
                  }}
                >
                  <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true">
                    <path d="M2.2 4.2 6 8l3.8-3.8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </div>
              <div
                className="nav-events-menu nav-events-menu-single"
                role="menu"
                aria-label="Il progetto e foto del progetto"
              >
                <div className="nav-events-col">
                  <div className="nav-events-heading">Giardini Giuseppe Garibaldi</div>
                  <Link
                    to="/progetto"
                    className="nav-events-link nav-events-link-strong"
                    onClick={closeAllDropdowns}
                  >
                    Il progetto di riqualificazione
                  </Link>
                  <Link
                    to="/progetto/foto"
                    className="nav-events-link"
                    onClick={closeAllDropdowns}
                  >
                    Foto e tavole del progetto
                  </Link>
                </div>
              </div>
            </div>

            <div
              className={`nav-events-dropdown${openDropdown === 'foto' ? ' is-open' : ''}`}
              onPointerEnter={(e) => {
                if (e.pointerType === 'mouse') setHoverMenu('foto');
              }}
              onPointerLeave={(e) => {
                if (e.pointerType === 'mouse') {
                  setHoverMenu((curr) => (curr === 'foto' ? null : curr));
                }
              }}
            >
              <div className="nav-events-trigger">
                <Nav.Link as={NavLink} to="/foto">
                  Archivio
                </Nav.Link>
                <button
                  type="button"
                  className="nav-events-caret"
                  aria-label="Apri archivio foto e video"
                  aria-expanded={openDropdown === 'foto'}
                  onClick={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    setPinnedMenu((curr) => (curr === 'foto' ? null : 'foto'));
                  }}
                >
                  <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true">
                    <path d="M2.2 4.2 6 8l3.8-3.8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </div>
              <div
                className="nav-events-menu nav-events-menu-single"
                role="menu"
                aria-label="Galleria eventi e video"
              >
                <div className="nav-events-col">
                  <div className="nav-events-heading">Archivio · Foto & Video</div>
                  <Link
                    to="/foto"
                    className="nav-events-link nav-events-link-strong"
                    onClick={closeAllDropdowns}
                  >
                    Tutto l’archivio
                  </Link>
                  <Link
                    to="/foto?categoria=video"
                    className="nav-events-link"
                    onClick={closeAllDropdowns}
                  >
                    ▶ Video dell’archivio e della Villa
                  </Link>
                  <Link
                    to="/foto?categoria=giostre"
                    className="nav-events-link"
                    onClick={closeAllDropdowns}
                  >
                    🎠 Attrazioni &amp; Divertimento (Giostre)
                  </Link>
                  {EVENT_CATEGORIES.filter((cat) => cat.id !== 'tutti').map((cat) => (
                    <Link
                      key={cat.id}
                      to={`/foto?categoria=${cat.id}`}
                      className="nav-events-link"
                      onClick={closeAllDropdowns}
                    >
                      {cat.label}
                    </Link>
                  ))}
                </div>
              </div>
            </div>

            <Nav.Link as={NavLink} to="/sezione/notizia">
              Notizie
            </Nav.Link>

            <div
              className={`nav-events-dropdown${openDropdown === 'eventi' ? ' is-open' : ''}`}
              onPointerEnter={(e) => {
                if (e.pointerType === 'mouse') setHoverMenu('eventi');
              }}
              onPointerLeave={(e) => {
                if (e.pointerType === 'mouse') {
                  setHoverMenu((curr) => (curr === 'eventi' ? null : curr));
                }
              }}
            >
              <div className="nav-events-trigger">
                <Nav.Link as={NavLink} to="/sezione/evento">
                  Appuntamenti
                </Nav.Link>
                <button
                  type="button"
                  className="nav-events-caret"
                  aria-label="Apri appuntamenti e programma"
                  aria-expanded={openDropdown === 'eventi'}
                  onClick={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    setPinnedMenu((curr) => (curr === 'eventi' ? null : 'eventi'));
                  }}
                >
                  <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true">
                    <path d="M2.2 4.2 6 8l3.8-3.8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </div>
              <div
                className="nav-events-menu nav-events-menu-single nav-events-menu-stacked"
                role="menu"
                aria-label="Appuntamenti e programma"
              >
                <div className="nav-events-col">
                  <div className="nav-events-heading">Calendario degli eventi</div>
                  <Link
                    to="/sezione/evento#calendario"
                    className="nav-events-link nav-events-link-strong"
                    onClick={closeAllDropdowns}
                  >
                    Calendari degli eventi (Dic 2026 – Gen 2027)
                  </Link>
                  {EVENT_CATEGORIES.map((cat) => (
                    <Link
                      key={cat.id}
                      to={cat.id === 'tutti' ? '/sezione/evento' : `/sezione/evento?categoria=${cat.id}`}
                      className="nav-events-link"
                      onClick={closeAllDropdowns}
                    >
                      {cat.label}
                    </Link>
                  ))}
                </div>
                <div className="nav-events-col nav-events-col-featured">
                  <div className="nav-events-heading">In programma</div>
                  {FEATURED_DROPDOWN_EVENTS.map((item) => (
                    <Link
                      key={item.slug}
                      to={`/articolo/${item.toSlug || item.slug}`}
                      className="nav-events-feature"
                      onClick={closeAllDropdowns}
                    >
                      <span className="nav-events-when">{item.when}</span>
                      <span className="nav-events-title">{item.label}</span>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
            <Nav.Link as={NavLink} to="/sezione/avviso">
              Avvisi
            </Nav.Link>
            <Nav.Link as={NavLink} to="/sezione/attrazione">
              Attrazioni
            </Nav.Link>
            <Nav.Link as={NavLink} to="/recensioni">
              Recensioni
            </Nav.Link>
            <Nav.Link as={NavLink} to="/contatti">
              Contatti
            </Nav.Link>
            <Nav.Link as={NavLink} to="/sponsor">
              Partner
            </Nav.Link>
          </Nav>
        </Container>
      </Navbar>

      <UpcomingEventsBanner />

      <SideMenu open={menuOpen} onClose={closeMenu} />

      <main className="page-shell">
        <Outlet />
      </main>

      <CollaboratePopup />

      <footer className="site-footer">
        <Container>
          {BROADCASTS.length > 0 && (
            <>
              <p className="footer-kicker">In diretta</p>
              <div className="footer-media">
                {BROADCASTS.map((item) => (
                  <a
                    key={item.id}
                    className={`footer-media-item footer-media-${item.id}`}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {item.logo ? (
                      <img className="media-logo" src={item.logo} alt={item.name} />
                    ) : (
                      <span className="media-mark">
                        <span className="media-mark-kicker">{item.kicker}</span>
                        <span className="media-mark-name">{item.mark}</span>
                      </span>
                    )}
                    <span className="footer-media-caption">{item.caption}</span>
                  </a>
                ))}
              </div>
            </>
          )}

          <div className="footer-brand-row">
            <p className="footer-brand">LA VILLA COMUNALE</p>
            <div className="footer-social">
              {SOCIALS.map((item) => {
                const external = /^https?:\/\//i.test(item.href);
                return (
                  <a
                    key={item.id}
                    className={`social-${item.id}`}
                    href={item.href}
                    target={external ? '_blank' : undefined}
                    rel={external ? 'noopener noreferrer' : undefined}
                    aria-label={item.name}
                  >
                    <SocialIcon id={item.id} />
                  </a>
                );
              })}
            </div>
          </div>

          <div className="footer-columns">
            {FOOTER_COLUMNS.map((column) => (
              <nav key={column.title} aria-label={column.title}>
                <h2>{column.title}</h2>
                <ul>
                  {column.links.map((link) => (
                    <li key={link.label}>
                      {link.itemOnly ? (
                        <span className="footer-item-text">{link.label}</span>
                      ) : link.to ? (
                        <Link to={link.to}>{link.label}</Link>
                      ) : link.iubendaEmbed ? (
                        <a
                          href={link.href}
                          className={link.className}
                          title={link.title}
                        >
                          {link.label}
                        </a>
                      ) : (
                        <a
                          href={link.href}
                          className={link.className}
                          target={/^https?:\/\//i.test(link.href) ? '_blank' : undefined}
                          rel={/^https?:\/\//i.test(link.href) ? 'noopener noreferrer' : undefined}
                        >
                          {link.label}
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>

          <p className="footer-legal">
            © {new Date().getFullYear()} La Villa Comunale di Lecce. I contenuti sponsorizzati sono
            sempre etichettati.
          </p>
        </Container>
      </footer>
    </div>
  );
}
