import { useEffect, useMemo, useState } from 'react';
import { Container } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { apiGet } from '../api/client';
import {
  formatFullItalianDate,
  formatRelativeWhen,
  formatShortItalianDate,
  getUpcomingVillaEvents,
} from '../data/upcomingEvents';
import { mapDayStatusRows, statusForDate, statusLabel } from '../data/eventDayStatus';
import LocandinaStamp from './LocandinaStamp';

const SESSION_SEEN_KEY = 'villa_upcoming_banner_seen_v1';

export default function UpcomingEventsBanner() {
  const [articles, setArticles] = useState([]);
  const [calendars, setCalendars] = useState([]);
  const [bannerCfg, setBannerCfg] = useState({
    enabled: true,
    popupEnabled: true,
    hiddenKeys: [],
  });
  const [loaded, setLoaded] = useState(false);
  const [dayStatusMap, setDayStatusMap] = useState({});
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      apiGet('/api/articles?type=evento&limit=120').catch(() => []),
      apiGet('/api/calendar').catch(() => []),
      apiGet('/api/calendar/upcoming-banner').catch(() => ({
        enabled: true,
        popupEnabled: true,
        hiddenKeys: [],
      })),
      apiGet('/api/calendar/day-status').catch(() => []),
    ]).then(([artRows, calRows, cfg, statusRows]) => {
      if (cancelled) return;
      setArticles(Array.isArray(artRows) ? artRows : []);
      setCalendars(Array.isArray(calRows) ? calRows : []);
      if (cfg && typeof cfg === 'object') {
        setBannerCfg({
          enabled: cfg.enabled !== false,
          popupEnabled: cfg.popupEnabled !== false,
          hiddenKeys: Array.isArray(cfg.hiddenKeys) ? cfg.hiddenKeys : [],
        });
      }
      setDayStatusMap(mapDayStatusRows(statusRows));
      setLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const upcomingList = useMemo(
    () => (loaded ? getUpcomingVillaEvents(articles, calendars, bannerCfg) : []),
    [loaded, articles, calendars, bannerCfg]
  );
  const nextEvent = upcomingList[0] || null;
  const followingEvents = upcomingList.slice(1, 5);

  // Apertura automatica all'ingresso sul sito (una volta per sessione, solo se popupEnabled è attivo)
  useEffect(() => {
    if (!nextEvent || !bannerCfg.popupEnabled) return undefined;
    const seenKey = `${SESSION_SEEN_KEY}_${nextEvent.id}`;
    let alreadySeen = false;
    try {
      alreadySeen = sessionStorage.getItem(seenKey) === '1';
    } catch {
      alreadySeen = false;
    }
    if (alreadySeen) return undefined;

    const timer = setTimeout(() => {
      setOpen(true);
      try {
        sessionStorage.setItem(seenKey, '1');
      } catch {
        // ignore storage restrictions
      }
    }, 450);

    return () => clearTimeout(timer);
  }, [nextEvent, bannerCfg.popupEnabled]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  if (!nextEvent) return null;

  const rel = formatRelativeWhen(nextEvent.date);
  const fullDate = formatFullItalianDate(nextEvent.date);
  const heroHref =
    nextEvent.to || (nextEvent.slug ? `/articolo/${nextEvent.slug}` : '/sezione/evento#calendario');
  const heroCtaLabel = nextEvent.slug ? 'Scopri l’evento →' : 'Vedi nel calendario →';
  const nextStatus = statusForDate(dayStatusMap, nextEvent.date);

  return (
    <>
      {/* Striscia fissa sotto il menu: mostra sempre il prossimo evento e permette di riaprire il banner */}
      <div className="upcoming-strip" role="region" aria-label="Prossimo evento in Villa Comunale">
        <Container className="upcoming-strip-inner">
          <div className="upcoming-strip-main">
            <span className={`upcoming-pill${rel.isToday ? ' is-today' : ''}`}>
              <span className="upcoming-dot" aria-hidden="true" />
              {rel.isToday ? 'Oggi in Villa' : `Prossimo evento · ${rel.label}`}
            </span>
            <span className="upcoming-strip-date">{fullDate}:</span>
            <Link to={heroHref} className="upcoming-strip-title">
              {nextEvent.title}
              {nextStatus ? ` · ${statusLabel(nextStatus)}` : ''}
            </Link>
          </div>
          <div className="upcoming-strip-actions">
            <button
              type="button"
              className="upcoming-open-btn"
              onClick={() => setOpen(true)}
              aria-expanded={open}
            >
              Prossimi eventi ({Math.min(upcomingList.length, 5)}) ▾
            </button>
          </div>
        </Container>
      </div>

      {/* Banner che si apre sul sito con il prossimo evento in primo piano e le date successive */}
      {open && (
        <div
          className="upcoming-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Prossimi eventi nella Villa Comunale di Lecce"
          onClick={() => setOpen(false)}
        >
          <div className="upcoming-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="upcoming-modal-header">
              <div>
                <div className="upcoming-modal-kicker">
                  In arrivo nella Villa Comunale di Lecce · Giardini Giuseppe Garibaldi
                </div>
                <h2 className="upcoming-modal-heading">I Prossimi Eventi a Breve</h2>
              </div>
              <button
                type="button"
                className="upcoming-modal-close"
                aria-label="Chiudi banner prossimi eventi"
                onClick={() => setOpen(false)}
              >
                ×
              </button>
            </div>

            <div className="upcoming-modal-body">
              <article className="upcoming-hero-card">
                {nextEvent.image && (
                  <Link
                    to={heroHref}
                    className="upcoming-hero-media"
                    onClick={() => setOpen(false)}
                  >
                    <LocandinaStamp status={nextStatus}>
                      <img src={nextEvent.image} alt={nextEvent.title} decoding="async" />
                    </LocandinaStamp>
                  </Link>
                )}
                <div className="upcoming-hero-copy">
                  <div className="upcoming-hero-badges">
                    <span className={`upcoming-pill${rel.isToday ? ' is-today' : ''}`}>
                      <span className="upcoming-dot" aria-hidden="true" />
                      {rel.label}
                    </span>
                    <span className="upcoming-hero-tag">{nextEvent.tag}</span>
                  </div>
                  <div className="upcoming-hero-when">{fullDate}</div>
                  <h3 className="upcoming-hero-title">
                    <Link to={heroHref} onClick={() => setOpen(false)}>
                      {nextEvent.title}
                    </Link>
                  </h3>
                  <p className="upcoming-hero-summary">{nextEvent.summary}</p>
                  <div className="upcoming-hero-links">
                    <Link
                      to={heroHref}
                      className="upcoming-cta-primary"
                      onClick={() => setOpen(false)}
                    >
                      {heroCtaLabel}
                    </Link>
                    {nextEvent.secondarySlug && (
                      <Link
                        to={`/articolo/${nextEvent.secondarySlug}`}
                        className="upcoming-cta-secondary"
                        onClick={() => setOpen(false)}
                      >
                        {nextEvent.secondaryLabel || 'Approfondisci →'}
                      </Link>
                    )}
                  </div>
                </div>
              </article>

              {followingEvents.length > 0 && (
                <div className="upcoming-next-section">
                  <div className="upcoming-next-label">A seguire nei prossimi giorni</div>
                  <div className="upcoming-next-grid">
                    {followingEvents.map((ev) => {
                      const evRel = formatRelativeWhen(ev.date);
                      const evHref =
                        ev.to || (ev.slug ? `/articolo/${ev.slug}` : '/sezione/evento#calendario');
                      return (
                        <Link
                          key={ev.id}
                          to={evHref}
                          className="upcoming-next-item"
                          onClick={() => setOpen(false)}
                        >
                          {ev.image && (
                            <span className="upcoming-next-thumb">
                              <LocandinaStamp status={statusForDate(dayStatusMap, ev.date)}>
                                <img src={ev.image} alt={ev.title} loading="lazy" decoding="async" />
                              </LocandinaStamp>
                            </span>
                          )}
                          <span className="upcoming-next-info">
                            <span className="upcoming-next-meta">
                              <strong>{formatShortItalianDate(ev.date)}</strong> · {evRel.label}
                            </span>
                            <span className="upcoming-next-title">{ev.title}</span>
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="upcoming-modal-footer">
              <Link
                to="/sezione/evento#calendario"
                className="upcoming-all-calendar-link"
                onClick={() => setOpen(false)}
              >
                Vedi tutto il calendario completo →
              </Link>
              <button
                type="button"
                className="upcoming-dismiss-btn"
                onClick={() => setOpen(false)}
              >
                Continua sul sito
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
