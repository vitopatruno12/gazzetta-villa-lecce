import { useEffect, useMemo, useState } from 'react';
import { Alert, Badge, Button, Card, Col, Form, Row, Spinner, Table } from 'react-bootstrap';
import { api } from '../api/client';

function toIsoLocal(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseLocalDay(isoDate) {
  const [y, m, d] = String(isoDate).slice(0, 10).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function normTitle(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export default function UpcomingBannerManager({
  calendarsProp = null,
  articlesProp = null,
  onDataMutated = null,
  standalone = false,
}) {
  const [localCalendars, setLocalCalendars] = useState([]);
  const [localArticles, setLocalArticles] = useState([]);
  const [cfg, setCfg] = useState({
    enabled: true,
    popupEnabled: true,
    hiddenKeys: [],
  });
  const [loading, setLoading] = useState(true);
  const [savingCfg, setSavingCfg] = useState(false);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  const calendars = calendarsProp !== null ? calendarsProp : localCalendars;
  const articles = articlesProp !== null ? articlesProp : localArticles;

  const loadBannerData = async () => {
    setError('');
    try {
      const promises = [api.get('/api/calendar/upcoming-banner').catch(() => null)];
      if (calendarsProp === null) {
        promises.push(api.get('/api/calendar/admin/all').catch(() => []));
      }
      if (articlesProp === null) {
        promises.push(api.get('/api/articles/admin/all').catch(() => []));
      }
      const results = await Promise.all(promises);
      const bannerRes = results[0];
      if (bannerRes && typeof bannerRes === 'object') {
        setCfg({
          enabled: bannerRes.enabled !== false,
          popupEnabled: bannerRes.popupEnabled !== false,
          hiddenKeys: Array.isArray(bannerRes.hiddenKeys) ? bannerRes.hiddenKeys : [],
        });
      }
      let idx = 1;
      if (calendarsProp === null) {
        setLocalCalendars(Array.isArray(results[idx]) ? results[idx] : []);
        idx += 1;
      }
      if (articlesProp === null) {
        setLocalArticles(Array.isArray(results[idx]) ? results[idx] : []);
      }
    } catch (err) {
      setError(err.message || 'Errore caricamento impostazioni banner prossimi eventi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBannerData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const allUpcomingRows = useMemo(() => {
    const now = new Date();
    const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayIso = toIsoLocal(startToday);
    const hiddenSet = new Set(Array.isArray(cfg.hiddenKeys) ? cfg.hiddenKeys : []);

    const publishedEvents = (Array.isArray(articles) ? articles : []).filter(
      (a) =>
        a &&
        a.type === 'evento' &&
        a.status === 'published' &&
        a.slug !== 'video-sidebar-home' &&
        a.slug !== 'trh-this'
    );
    const publishedBySlug = new Map(publishedEvents.map((a) => [a.slug, a]));

    const matchArticleForEntry = (entry) => {
      if (entry.slug && publishedBySlug.has(entry.slug)) {
        return publishedBySlug.get(entry.slug);
      }
      const entryNorm = normTitle(entry.title);
      if (!entryNorm) return null;
      for (const art of publishedEvents) {
        if (art.slug === 'un-natale-in-villa') continue;
        const artNorm = normTitle(art.title);
        if (!artNorm) continue;
        if (
          artNorm === entryNorm ||
          (entryNorm.length >= 8 && artNorm.includes(entryNorm)) ||
          (artNorm.length >= 8 && entryNorm.includes(artNorm))
        ) {
          return art;
        }
      }
      return null;
    };

    const rows = [];
    const coveredSlugs = new Set(['un-natale-in-villa']);
    const coveredNormTitlesByDate = new Set();

    const flatEntries = Array.isArray(calendars)
      ? calendars.flatMap((b) =>
          (Array.isArray(b?.entries) ? b.entries : []).map((e) => ({
            ...e,
            periodLabel: b.period,
          }))
        )
      : [];

    for (const entry of flatEntries) {
      const iso = String(entry.isoDate || '').slice(0, 10);
      if (!iso || iso < todayIso) continue;
      if (entry.slug && !publishedBySlug.has(entry.slug)) continue;

      const calKey = `cal-${entry.id}`;
      const matchedArt = matchArticleForEntry(entry);
      if (matchedArt?.slug) coveredSlugs.add(matchedArt.slug);
      coveredNormTitlesByDate.add(`${iso}::${normTitle(entry.title)}`);

      const isHidden =
        hiddenSet.has(calKey) ||
        (matchedArt?.slug && hiddenSet.has(`slug:${matchedArt.slug}`)) ||
        (matchedArt?.id && hiddenSet.has(`ev-${matchedArt.id}`));

      rows.push({
        id: calKey,
        hideKey: calKey,
        extraKeysToClear: [
          calKey,
          matchedArt?.slug ? `slug:${matchedArt.slug}` : null,
          matchedArt?.id ? `ev-${matchedArt.id}` : null,
        ].filter(Boolean),
        calendarEntryId: entry.id,
        articleId: matchedArt?.id || null,
        date: iso,
        datesLabel: entry.dates || iso,
        timeBadge: entry.timeBadge || '',
        hasDedicatedEvent: Boolean(matchedArt || entry.poster || entry.timeBadge),
        title: entry.title,
        source: 'Calendario',
        slug: matchedArt?.slug || entry.slug || '',
        isHidden,
      });
    }

    for (const art of publishedEvents) {
      if (!art.event_start || coveredSlugs.has(art.slug)) continue;
      const startIso = String(art.event_start).slice(0, 10);
      const endIso = art.event_end ? String(art.event_end).slice(0, 10) : startIso;
      if (parseLocalDay(endIso) < startToday) continue;
      const displayDate = parseLocalDay(startIso) < startToday ? todayIso : startIso;
      if (coveredNormTitlesByDate.has(`${displayDate}::${normTitle(art.title)}`)) continue;

      const evKey = `ev-${art.id}`;
      const isHidden = hiddenSet.has(evKey) || hiddenSet.has(`slug:${art.slug}`);

      rows.push({
        id: evKey,
        hideKey: evKey,
        extraKeysToClear: [evKey, `slug:${art.slug}`],
        calendarEntryId: null,
        articleId: art.id,
        date: displayDate,
        datesLabel: displayDate,
        timeBadge: '',
        hasDedicatedEvent: true,
        title: art.title,
        source: 'Scheda Evento',
        slug: art.slug,
        isHidden,
      });
    }

    rows.sort((a, b) => {
      const byDate = a.date.localeCompare(b.date);
      if (byDate !== 0) return byDate;
      if (a.hasDedicatedEvent !== b.hasDedicatedEvent) {
        return a.hasDedicatedEvent ? -1 : 1;
      }
      return 0;
    });

    let visibleRank = 0;
    return rows.map((r) => {
      if (!r.isHidden && cfg.enabled) {
        visibleRank += 1;
        return { ...r, visibleRank };
      }
      return { ...r, visibleRank: null };
    });
  }, [calendars, articles, cfg]);

  async function saveBannerConfig(nextCfg, feedback) {
    setSavingCfg(true);
    setError('');
    setMsg('');
    try {
      const saved = await api.put('/api/calendar/upcoming-banner', nextCfg);
      setCfg({
        enabled: saved.enabled !== false,
        popupEnabled: saved.popupEnabled !== false,
        hiddenKeys: Array.isArray(saved.hiddenKeys) ? saved.hiddenKeys : [],
      });
      if (feedback) setMsg(feedback);
    } catch (err) {
      setError(err.message || 'Errore salvataggio banner prossimi eventi.');
    } finally {
      setSavingCfg(false);
    }
  }

  function handleToggleGlobalEnabled(checked) {
    saveBannerConfig(
      { ...cfg, enabled: checked },
      checked
        ? 'Banner e striscia "Prossimi Eventi" attivati sul sito e sull’app!'
        : 'Banner e striscia "Prossimi Eventi" disattivati su tutto il sito!'
    );
  }

  function handleTogglePopupEnabled(checked) {
    saveBannerConfig(
      { ...cfg, popupEnabled: checked },
      checked
        ? 'Apertura automatica del popup all’ingresso riattivata!'
        : 'Popup automatico all’ingresso disattivato (resta solo la striscia in alto).'
    );
  }

  function handleToggleItemHidden(row) {
    const current = new Set(cfg.hiddenKeys || []);
    if (row.isHidden) {
      for (const k of row.extraKeysToClear) current.delete(k);
      saveBannerConfig(
        { ...cfg, hiddenKeys: [...current] },
        `«${row.title}» riattivato nei Prossimi Eventi!`
      );
    } else {
      current.add(row.hideKey);
      saveBannerConfig(
        { ...cfg, hiddenKeys: [...current] },
        `«${row.title}» annullato / nascosto dal banner Prossimi Eventi!`
      );
    }
  }

  function handleRestoreAllHidden() {
    saveBannerConfig(
      { ...cfg, hiddenKeys: [] },
      'Tutti gli appuntamenti futuri sono stati riattivati nel banner!'
    );
  }

  async function handleDeletePermanently(row) {
    const confirmText = row.calendarEntryId
      ? `Eliminare definitivamente «${row.title}» (${row.date}) dal Calendario e dai Prossimi Eventi?`
      : `Eliminare definitivamente la scheda evento «${row.title}» dal sito, dal Calendario e dai Prossimi Eventi?`;
    if (!window.confirm(confirmText)) return;

    setSavingCfg(true);
    setError('');
    setMsg('');
    try {
      if (row.calendarEntryId) {
        await api.del(`/api/calendar/entries/${row.calendarEntryId}`);
      } else if (row.articleId) {
        await api.del(`/api/articles/${row.articleId}`);
      }
      if (onDataMutated) {
        await onDataMutated();
      } else {
        await loadBannerData();
      }
      setMsg(`«${row.title}» eliminato definitivamente da Calendario e Prossimi Eventi.`);
    } catch (err) {
      setError(err.message || 'Errore durante l’eliminazione.');
    } finally {
      setSavingCfg(false);
    }
  }

  if (loading && standalone) return <Spinner animation="border" />;

  const hiddenCount = allUpcomingRows.filter((r) => r.isHidden).length;

  return (
    <Card id="banner-prossimi" className="mb-4 shadow-sm border-danger">
      <Card.Body>
        <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
          <div>
            <div className="text-uppercase small fw-bold text-danger mb-1">
              Sincronizzato in automatico con Calendario &amp; Eventi · Sito Web + App Mobile
            </div>
            <h2 className={standalone ? 'h3 mb-1' : 'h5 mb-1'}>
              Banner &laquo;I Prossimi Eventi a Breve&raquo; (Popup + Striscia in alto)
            </h2>
            <p className="text-muted small mb-0">
              Quando elimini una data dal Calendario o cancelli un Evento, sparisce{' '}
              <strong>subito in automatico</strong> anche dai Prossimi Eventi. Da qui puoi anche{' '}
              <strong>annullare / nascondere dal banner</strong> singoli appuntamenti con un clic o
              disattivare il popup all’ingresso.
            </p>
          </div>
          {hiddenCount > 0 && (
            <Button
              size="sm"
              variant="outline-secondary"
              disabled={savingCfg}
              onClick={handleRestoreAllHidden}
            >
              Riattiva tutti i nascosti ({hiddenCount})
            </Button>
          )}
        </div>

        {error && (
          <Alert variant="danger" dismissible onClose={() => setError('')} className="mt-2 mb-2">
            {error}
          </Alert>
        )}
        {msg && (
          <Alert variant="success" dismissible onClose={() => setMsg('')} className="mt-2 mb-2">
            {msg}
          </Alert>
        )}

        <Row className="g-3 my-2 p-2 bg-light rounded border mx-0">
          <Col md={6}>
            <Form.Check
              type="switch"
              id="switch-banner-enabled"
              checked={cfg.enabled}
              disabled={savingCfg}
              onChange={(e) => handleToggleGlobalEnabled(e.target.checked)}
              label={
                <span className="fw-semibold">
                  Mostra striscia e banner &laquo;Prossimi Eventi&raquo; sul sito e sull’app
                </span>
              }
            />
          </Col>
          <Col md={6}>
            <Form.Check
              type="switch"
              id="switch-popup-enabled"
              checked={cfg.popupEnabled}
              disabled={savingCfg || !cfg.enabled}
              onChange={(e) => handleTogglePopupEnabled(e.target.checked)}
              label={
                <span className="fw-semibold">
                  Apri automaticamente la finestra popup all’ingresso sul sito
                </span>
              }
            />
          </Col>
        </Row>

        {allUpcomingRows.length === 0 ? (
          <Alert variant="secondary" className="mb-0 mt-3">
            Nessun evento in programma da oggi in poi nel Calendario o nelle Schede Evento.
          </Alert>
        ) : (
          <Table responsive hover size="sm" className="mb-0 mt-3 align-middle">
            <thead>
              <tr>
                <th>Stato nel Banner</th>
                <th>Data / Orario</th>
                <th>Evento nei Prossimi Eventi</th>
                <th>Origine</th>
                <th className="text-end">Azioni rapide</th>
              </tr>
            </thead>
            <tbody>
              {allUpcomingRows.map((row) => (
                <tr
                  key={row.id}
                  className={row.isHidden || !cfg.enabled ? 'table-light text-muted' : ''}
                >
                  <td className="text-nowrap">
                    {!cfg.enabled ? (
                      <Badge bg="secondary">Banner spento</Badge>
                    ) : row.isHidden ? (
                      <Badge bg="danger">Annullato / Nascosto</Badge>
                    ) : row.visibleRank === 1 ? (
                      <Badge bg="success">#1 In primo piano</Badge>
                    ) : row.visibleRank <= 5 ? (
                      <Badge bg="dark">Nel popup (#{row.visibleRank})</Badge>
                    ) : (
                      <Badge bg="light" text="dark" className="border">
                        In coda (#{row.visibleRank})
                      </Badge>
                    )}
                  </td>
                  <td className="text-nowrap">
                    <div className="fw-semibold">{row.date}</div>
                    {row.timeBadge && <div className="small text-danger">{row.timeBadge}</div>}
                  </td>
                  <td>
                    <div
                      className={
                        row.isHidden ? 'text-decoration-line-through fw-semibold' : 'fw-semibold'
                      }
                    >
                      {row.title}
                    </div>
                    {row.slug && <div className="small text-muted">/articolo/{row.slug}</div>}
                  </td>
                  <td className="small text-nowrap">{row.source}</td>
                  <td className="text-end text-nowrap">
                    <Button
                      size="sm"
                      variant={row.isHidden ? 'success' : 'warning'}
                      className="me-1"
                      disabled={savingCfg}
                      onClick={() => handleToggleItemHidden(row)}
                    >
                      {row.isHidden ? '✓ Riattiva nel banner' : '🚫 Annulla dal banner'}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline-danger"
                      disabled={savingCfg}
                      onClick={() => handleDeletePermanently(row)}
                    >
                      🗑 Elimina
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card.Body>
    </Card>
  );
}
