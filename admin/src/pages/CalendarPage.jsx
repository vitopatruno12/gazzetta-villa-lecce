import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Col,
  Form,
  Modal,
  ProgressBar,
  Row,
  Spinner,
  Table,
} from 'react-bootstrap';
import { api } from '../api/client';
import UpcomingBannerManager from '../components/UpcomingBannerManager';

const DEFAULT_POSTER_URL = '/eventi/natale-in-villa/calendario-natale-ufficiale.jpg';

const CATEGORIES = [
  { id: 'presepe-contemporaneo', label: 'Presepe Contemporaneo' },
  { id: 'sport-e-crescita', label: 'Sport e Crescita' },
  { id: 'villaggio', label: 'Villaggio Babbo Natale' },
  { id: 'yoga', label: 'Yoga & Benessere' },
  { id: 'mercatini', label: 'Mercatini' },
  { id: 'laboratori', label: 'Laboratori' },
  { id: 'musica', label: 'Musica & Live' },
  { id: 'famiglie', label: 'Famiglie & Natura' },
];

const EMPTY_ENTRY = {
  id: null,
  periodId: '',
  isoDate: '',
  dates: '',
  title: '',
  detail: '',
  timeBadge: '',
  poster: '',
  category: 'musica',
  extraCategories: [],
  slug: '',
};

function slugifyPeriodId(label) {
  return String(label || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

export default function CalendarPage() {
  const [calendars, setCalendars] = useState([]);
  const [articles, setArticles] = useState([]);
  const [notices, setNotices] = useState([]);
  const [dayStatuses, setDayStatuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [saving, setSaving] = useState(false);
  const [statusBusy, setStatusBusy] = useState('');

  // Stato Foto / Locandina Ufficiale del Calendario
  const [posterUrl, setPosterUrl] = useState(DEFAULT_POSTER_URL);
  const [extraPosterUrls, setExtraPosterUrls] = useState([]);
  const [posterTitle, setPosterTitle] = useState('');
  const [posterSubtitle, setPosterSubtitle] = useState('');
  const [uploadingPoster, setUploadingPoster] = useState(false);
  const [posterProgress, setPosterProgress] = useState(0);
  const [savingPosterMeta, setSavingPosterMeta] = useState(false);
  const [showPosterTexts, setShowPosterTexts] = useState(false);
  const [zoomPreviewUrl, setZoomPreviewUrl] = useState('');
  const [downloadingPoster, setDownloadingPoster] = useState(false);

  const mainPosterInputRef = useRef(null);
  const extraPosterInputRef = useRef(null);
  const entryPosterInputRef = useRef(null);
  const [uploadingEntryPoster, setUploadingEntryPoster] = useState(false);

  const [periodForm, setPeriodForm] = useState({ id: '', period: '', subtitle: '' });
  const [showPeriodModal, setShowPeriodModal] = useState(false);
  const [editingPeriodId, setEditingPeriodId] = useState(null);

  const [entryForm, setEntryForm] = useState(EMPTY_ENTRY);
  const [showEntryModal, setShowEntryModal] = useState(false);
  const [extraCatsText, setExtraCatsText] = useState('');

  const load = () =>
    Promise.all([
      api.get('/api/calendar/admin/all'),
      api.get('/api/articles/admin/all').catch(() => []),
      api.get('/api/calendar/poster').catch(() => null),
      api.get('/api/calendar/day-status').catch(() => []),
    ])
      .then(([cals, arts, posterCfg, statuses]) => {
        const allArts = Array.isArray(arts) ? arts : [];
        setCalendars(Array.isArray(cals) ? cals : []);
        setArticles(
          allArts.filter((a) => a.type === 'evento' && a.slug !== 'video-sidebar-home')
        );
        if (posterCfg) {
          setPosterUrl(posterCfg.posterUrl || DEFAULT_POSTER_URL);
          setExtraPosterUrls(Array.isArray(posterCfg.extraUrls) ? posterCfg.extraUrls : []);
          setPosterTitle(posterCfg.title || '');
          setPosterSubtitle(posterCfg.subtitle || '');
        }
        setNotices(
          allArts.filter((a) => {
            if (a.type !== 'avviso' || a.status !== 'published') return false;
            const text = `${a.title || ''} ${a.subtitle || ''} ${a.body || ''}`.toLowerCase();
            return /sospes|annull|chius|allerta/.test(text);
          })
        );
        setDayStatuses(Array.isArray(statuses) ? statuses : []);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
  }, []);

  const eventSlugs = useMemo(
    () =>
      [...articles]
        .sort((a, b) => String(a.title).localeCompare(String(b.title), 'it'))
        .map((a) => ({ slug: a.slug, title: a.title })),
    [articles]
  );

  // Caricamento e salvataggio immediato nuova foto principale calendario
  async function handleUploadMainCalendarPoster(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    setSuccessMsg('');
    setUploadingPoster(true);
    setPosterProgress(5);
    try {
      const uploaded = await api.uploadFile(file, {
        onProgress: (pct) => setPosterProgress(pct),
      });
      const updated = await api.put('/api/calendar/poster', {
        posterUrl: uploaded.url,
        extraUrls: extraPosterUrls,
      });
      setPosterUrl(updated.posterUrl || uploaded.url);
      setExtraPosterUrls(Array.isArray(updated.extraUrls) ? updated.extraUrls : []);
      setSuccessMsg(
        'Nuova foto del calendario caricata e pubblicata subito su Home, Appuntamenti, Archivio e App mobile!'
      );
    } catch (err) {
      setError(err.message || 'Errore durante il caricamento della foto calendario.');
    } finally {
      setUploadingPoster(false);
      setPosterProgress(0);
    }
  }

  // Aggiunta pagina/foto extra al calendario ufficiale (opzionale)
  async function handleUploadExtraCalendarPoster(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    setSuccessMsg('');
    setUploadingPoster(true);
    setPosterProgress(5);
    try {
      const uploaded = await api.uploadFile(file, {
        onProgress: (pct) => setPosterProgress(pct),
      });
      const nextExtras = [...extraPosterUrls, uploaded.url];
      const updated = await api.put('/api/calendar/poster', {
        posterUrl,
        extraUrls: nextExtras,
      });
      setExtraPosterUrls(Array.isArray(updated.extraUrls) ? updated.extraUrls : nextExtras);
      setSuccessMsg('Pagina aggiuntiva del calendario caricata e pubblicata!');
    } catch (err) {
      setError(err.message || 'Errore upload pagina aggiuntiva.');
    } finally {
      setUploadingPoster(false);
      setPosterProgress(0);
    }
  }

  async function handleRemoveExtraPoster(urlToRemove) {
    setError('');
    setSuccessMsg('');
    try {
      const nextExtras = extraPosterUrls.filter((u) => u !== urlToRemove);
      const updated = await api.put('/api/calendar/poster', {
        posterUrl,
        extraUrls: nextExtras,
      });
      setExtraPosterUrls(Array.isArray(updated.extraUrls) ? updated.extraUrls : nextExtras);
      setSuccessMsg('Pagina aggiuntiva rimossa dal calendario.');
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSavePosterTexts(e) {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setSavingPosterMeta(true);
    try {
      const updated = await api.put('/api/calendar/poster', {
        posterUrl,
        extraUrls: extraPosterUrls,
        title: posterTitle,
        subtitle: posterSubtitle,
      });
      setPosterUrl(updated.posterUrl || posterUrl);
      setPosterTitle(updated.title || '');
      setPosterSubtitle(updated.subtitle || '');
      setSuccessMsg('Impostazioni e testi della foto calendario salvati!');
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingPosterMeta(false);
    }
  }

  async function handleDownloadCalendarImage(targetUrl, baseFileName = 'calendario-villa-comunale') {
    if (!targetUrl) return;
    setDownloadingPoster(true);
    setError('');
    try {
      const res = await fetch(targetUrl, { cache: 'no-cache' });
      if (!res.ok) throw new Error('Impossibile scaricare il file immagine.');
      const srcBlob = await res.blob();

      // Converte in PNG lossless a risoluzione piena così si apre in qualsiasi programma di grafica (anche se sul server è .webp)
      const pngBlob = await new Promise((resolve) => {
        const objUrl = URL.createObjectURL(srcBlob);
        const img = new Image();
        img.onload = () => {
          try {
            const canvas = document.createElement('canvas');
            canvas.width = img.naturalWidth || img.width;
            canvas.height = img.naturalHeight || img.height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0);
            canvas.toBlob((out) => {
              URL.revokeObjectURL(objUrl);
              resolve(out || srcBlob);
            }, 'image/png');
          } catch {
            URL.revokeObjectURL(objUrl);
            resolve(srcBlob);
          }
        };
        img.onerror = () => {
          URL.revokeObjectURL(objUrl);
          resolve(srcBlob);
        };
        img.src = objUrl;
      });

      const ext = pngBlob.type === 'image/png' ? 'png' : (srcBlob.type.split('/')[1] || 'jpg');
      const dlUrl = URL.createObjectURL(pngBlob);
      const a = document.createElement('a');
      a.href = dlUrl;
      a.download = `${baseFileName}.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(dlUrl), 2000);
    } catch (err) {
      setError(err.message || 'Errore durante il download della foto calendario.');
    } finally {
      setDownloadingPoster(false);
    }
  }

  async function handleResetDefaultPoster() {
    if (!window.confirm('Ripristinare la locandina calendario predefinita originale?')) return;
    setError('');
    setSuccessMsg('');
    try {
      const updated = await api.put('/api/calendar/poster', {
        posterUrl: DEFAULT_POSTER_URL,
        extraUrls: [],
      });
      setPosterUrl(updated.posterUrl || DEFAULT_POSTER_URL);
      setExtraPosterUrls([]);
      setSuccessMsg('Ripristinata la foto calendario predefinita.');
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleUploadEntryPoster(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingEntryPoster(true);
    setError('');
    try {
      const uploaded = await api.uploadFile(file);
      setEntryForm((f) => ({ ...f, poster: uploaded.url }));
    } catch (err) {
      setError(err.message);
    } finally {
      setUploadingEntryPoster(false);
    }
  }

  function openNewPeriod() {
    setEditingPeriodId(null);
    setPeriodForm({ id: '', period: '', subtitle: '' });
    setShowPeriodModal(true);
  }

  function openEditPeriod(block) {
    setEditingPeriodId(block.id);
    setPeriodForm({
      id: block.id,
      period: block.period || '',
      subtitle: block.subtitle || '',
    });
    setShowPeriodModal(true);
  }

  async function savePeriod(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (editingPeriodId) {
        await api.put(`/api/calendar/periods/${editingPeriodId}`, {
          period: periodForm.period,
          subtitle: periodForm.subtitle,
        });
      } else {
        const id = periodForm.id.trim() || slugifyPeriodId(periodForm.period);
        await api.post('/api/calendar/periods', {
          id,
          period: periodForm.period,
          subtitle: periodForm.subtitle,
          sort_order: calendars.length + 1,
        });
      }
      setShowPeriodModal(false);
      setLoading(true);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function removePeriod(id) {
    if (
      !window.confirm(
        'Eliminare questo periodo e tutti gli appuntamenti collegati? L’operazione non si può annullare.'
      )
    ) {
      return;
    }
    setError('');
    try {
      await api.del(`/api/calendar/periods/${id}`);
      setLoading(true);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  function openNewEntry(periodId) {
    setEntryForm({ ...EMPTY_ENTRY, periodId });
    setExtraCatsText('');
    setShowEntryModal(true);
  }

  function openEditEntry(periodId, entry) {
    setEntryForm({
      id: entry.id,
      periodId,
      isoDate: entry.isoDate || '',
      dates: entry.dates || '',
      title: entry.title || '',
      detail: entry.detail || '',
      timeBadge: entry.timeBadge || '',
      poster: entry.poster || '',
      category: entry.category || 'musica',
      extraCategories: entry.extraCategories || [],
      slug: entry.slug || '',
    });
    setExtraCatsText((entry.extraCategories || []).join(', '));
    setShowEntryModal(true);
  }

  async function saveEntry(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    const payload = {
      periodId: entryForm.periodId,
      isoDate: entryForm.isoDate,
      dates: entryForm.dates,
      title: entryForm.title,
      detail: entryForm.detail,
      timeBadge: entryForm.timeBadge,
      poster: entryForm.poster,
      category: entryForm.category,
      extraCategories: extraCatsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      slug: entryForm.slug,
    };
    try {
      if (entryForm.id) {
        await api.put(`/api/calendar/entries/${entryForm.id}`, payload);
      } else {
        await api.post('/api/calendar/entries', payload);
      }
      setShowEntryModal(false);
      setLoading(true);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function removeEntry(id) {
    if (!window.confirm('Eliminare questo appuntamento dal calendario?')) return;
    setError('');
    try {
      await api.del(`/api/calendar/entries/${id}`);
      setLoading(true);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  function isoOf(value) {
    return value ? String(value).slice(0, 10) : '';
  }

  function statusOfDate(isoDate) {
    return dayStatuses.find((row) => row.isoDate === isoDate)?.status || '';
  }

  async function applyDayStatus(isoDate, status, noticeSlug = '') {
    if (!isoDate) {
      setError('Manca la data dell’avviso: imposta la data inizio sull’avviso.');
      return;
    }
    setError('');
    setStatusBusy(`${isoDate}-${status || 'clear'}`);
    try {
      if (!status) {
        await api.del(`/api/calendar/day-status/${isoDate}`);
      } else {
        await api.put(`/api/calendar/day-status/${isoDate}`, {
          status,
          noticeSlug,
        });
      }
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setStatusBusy('');
    }
  }

  if (loading && !calendars.length) return <Spinner animation="border" />;

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
        <div>
          <h1 className="h3 mb-1">Calendario Appuntamenti</h1>
          <p className="text-muted mb-0">
            Aggiorna la foto ufficiale del calendario e gestisci periodi e date pubblicate sul sito
            e sull’app mobile.
          </p>
        </div>
        <Button variant="dark" onClick={openNewPeriod}>
          + Nuovo periodo
        </Button>
      </div>

      {error && (
        <Alert variant="danger" dismissible onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {successMsg && (
        <Alert variant="success" dismissible onClose={() => setSuccessMsg('')}>
          {successMsg}
        </Alert>
      )}

      <div className="bg-white border rounded p-3 mb-3">
        <h2 className="h5 mb-2">Sospensione o annullamento eventi</h2>
        <p className="small text-muted mb-3">
          Se c’è un avviso di sospensione, scegli la data e premi il pulsante: sulle locandine di
          quel giorno compare <strong>Sospeso</strong> o <strong>Annullato</strong>.
        </p>
        {notices.length === 0 ? (
          <p className="small text-muted mb-3">Nessun avviso di sospensione pubblicato al momento.</p>
        ) : (
          <div className="d-grid gap-2 mb-3">
            {notices.map((notice) => {
              const isoDate = isoOf(notice.event_start) || isoOf(notice.event_end);
              const current = statusOfDate(isoDate);
              return (
                <div
                  key={notice.id}
                  className="border rounded p-2 d-flex flex-wrap justify-content-between align-items-center gap-2"
                >
                  <div>
                    <div className="fw-semibold">{notice.title}</div>
                    <div className="small text-muted">
                      {isoDate || 'Data non impostata'}
                      {notice.subtitle ? ` · ${notice.subtitle}` : ''}
                      {current ? ` · ora: ${current}` : ''}
                    </div>
                  </div>
                  <div className="d-flex flex-wrap gap-1">
                    <Button
                      size="sm"
                      variant="warning"
                      disabled={!isoDate || Boolean(statusBusy)}
                      onClick={() => applyDayStatus(isoDate, 'sospeso', notice.slug)}
                    >
                      Segna sospeso
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      disabled={!isoDate || Boolean(statusBusy)}
                      onClick={() => applyDayStatus(isoDate, 'annullato', notice.slug)}
                    >
                      Segna annullato
                    </Button>
                    <Button
                      size="sm"
                      variant="outline-secondary"
                      disabled={!isoDate || !current || Boolean(statusBusy)}
                      onClick={() => applyDayStatus(isoDate, '')}
                    >
                      Ripristina
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {dayStatuses.length > 0 && (
          <div className="small">
            Giorni già segnati:{' '}
            {dayStatuses.map((row) => (
              <span key={row.isoDate} className="badge text-bg-danger me-1">
                {row.isoDate} · {row.status}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* SEZIONE DEDICATA: GESTIONE & ANNULLAMENTO EVENTI NEL BANNER "PROSSIMI EVENTI A BREVE" */}
      <UpcomingBannerManager
        calendarsProp={calendars}
        articlesProp={articles}
        onDataMutated={load}
      />

      {/* SEZIONE DEDICATA: FOTO / LOCANDINA UFFICIALE DEL CALENDARIO EVENTI */}
      <Card className="mb-4 shadow-sm border-dark">
        <Card.Body>
          <Row className="g-3 align-items-center">
            <Col md={4} lg={3} className="text-center">
              <div
                className="border rounded bg-dark p-2 d-inline-block"
                style={{ cursor: 'pointer', maxWidth: '100%' }}
                onClick={() => setZoomPreviewUrl(posterUrl)}
                title="Clicca per ingrandire l'anteprima"
              >
                <img
                  src={posterUrl}
                  alt="Foto ufficiale calendario eventi"
                  style={{
                    maxHeight: 240,
                    maxWidth: '100%',
                    objectFit: 'contain',
                    display: 'block',
                  }}
                />
              </div>
              <div className="small text-muted mt-1">Clicca sulla foto per ingrandire</div>
            </Col>

            <Col md={8} lg={9}>
              <div className="text-uppercase small fw-bold text-danger mb-1">
                Locandina / Foto Calendario Eventi (Home · Appuntamenti · Archivio · App)
              </div>
              <h2 className="h5 mb-2">Foto Ufficiale del Calendario degli Eventi</h2>
              <p className="text-muted small mb-3">
                Carica qui la nuova immagine del calendario: appena selezioni il file viene salvata e
                aggiornata automaticamente in <strong>Home</strong>, nella pagina{' '}
                <strong>Appuntamenti</strong>, nella scheda <strong>Natale in Villa</strong>, in{' '}
                <strong>Archivio</strong> e sull’<strong>App mobile</strong>.
              </p>

              <input
                ref={mainPosterInputRef}
                type="file"
                accept="image/*"
                className="d-none"
                onChange={handleUploadMainCalendarPoster}
              />
              <input
                ref={extraPosterInputRef}
                type="file"
                accept="image/*"
                className="d-none"
                onChange={handleUploadExtraCalendarPoster}
              />

              <div className="d-flex flex-wrap gap-2 mb-2">
                <Button
                  variant="danger"
                  disabled={uploadingPoster}
                  onClick={() => mainPosterInputRef.current?.click()}
                >
                  {uploadingPoster
                    ? `Caricamento in corso (${posterProgress}%)…`
                    : '📷 Carica nuova foto calendario'}
                </Button>

                <Button
                  variant="dark"
                  disabled={!posterUrl || downloadingPoster}
                  onClick={() =>
                    handleDownloadCalendarImage(posterUrl, 'calendario-eventi-villa-comunale')
                  }
                >
                  {downloadingPoster ? 'Download in corso…' : '⬇ Scarica foto calendario'}
                </Button>

                <Button
                  variant="outline-dark"
                  disabled={uploadingPoster}
                  onClick={() => extraPosterInputRef.current?.click()}
                >
                  + Aggiungi 2ª pagina calendario (opzionale)
                </Button>

                <Button
                  variant="outline-secondary"
                  onClick={() => setShowPosterTexts((v) => !v)}
                >
                  {showPosterTexts ? 'Chiudi testi e URL' : 'Modifica titolo / URL'}
                </Button>

                {posterUrl !== DEFAULT_POSTER_URL && (
                  <Button variant="outline-danger" onClick={handleResetDefaultPoster}>
                    Ripristina predefinita
                  </Button>
                )}
              </div>

              {uploadingPoster && (
                <ProgressBar
                  animated
                  now={posterProgress}
                  label={`${posterProgress}%`}
                  className="mt-2 mb-2"
                />
              )}

              {extraPosterUrls.length > 0 && (
                <div className="mt-3 pt-2 border-top">
                  <div className="small fw-semibold mb-2">
                    Pagine aggiuntive del calendario ({extraPosterUrls.length}):
                  </div>
                  <div className="d-flex flex-wrap gap-2">
                    {extraPosterUrls.map((u, idx) => (
                      <div
                        key={`${u}-${idx}`}
                        className="border rounded p-1 bg-light d-flex align-items-center gap-2"
                      >
                        <img
                          src={u}
                          alt={`Pagina extra ${idx + 2}`}
                          style={{ width: 52, height: 52, objectFit: 'cover', cursor: 'pointer' }}
                          onClick={() => setZoomPreviewUrl(u)}
                        />
                        <span className="small">Pag. {idx + 2}</span>
                        <Button
                          size="sm"
                          variant="outline-dark"
                          title={`Scarica pagina ${idx + 2}`}
                          disabled={downloadingPoster}
                          onClick={() =>
                            handleDownloadCalendarImage(
                              u,
                              `calendario-eventi-villa-comunale-pag-${idx + 2}`
                            )
                          }
                        >
                          ⬇
                        </Button>
                        <Button
                          size="sm"
                          variant="outline-danger"
                          onClick={() => handleRemoveExtraPoster(u)}
                        >
                          ×
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {showPosterTexts && (
                <Form onSubmit={handleSavePosterTexts} className="mt-3 pt-3 border-top">
                  <Row className="g-2">
                    <Col xs={12}>
                      <Form.Group>
                        <Form.Label className="small fw-semibold mb-1">
                          URL immagine calendario (puoi anche incollare un percorso manuale)
                        </Form.Label>
                        <Form.Control
                          size="sm"
                          value={posterUrl}
                          onChange={(e) => setPosterUrl(e.target.value)}
                          placeholder="/uploads/..."
                        />
                      </Form.Group>
                    </Col>
                    <Col md={6}>
                      <Form.Group>
                        <Form.Label className="small fw-semibold mb-1">
                          Titolo card calendario in Home
                        </Form.Label>
                        <Form.Control
                          size="sm"
                          value={posterTitle}
                          onChange={(e) => setPosterTitle(e.target.value)}
                        />
                      </Form.Group>
                    </Col>
                    <Col md={6}>
                      <Form.Group>
                        <Form.Label className="small fw-semibold mb-1">
                          Sottotitolo / descrizione breve
                        </Form.Label>
                        <Form.Control
                          size="sm"
                          value={posterSubtitle}
                          onChange={(e) => setPosterSubtitle(e.target.value)}
                        />
                      </Form.Group>
                    </Col>
                  </Row>
                  <div className="mt-2">
                    <Button size="sm" type="submit" variant="dark" disabled={savingPosterMeta}>
                      {savingPosterMeta ? 'Salvataggio…' : 'Salva testi e URL'}
                    </Button>
                  </div>
                </Form>
              )}
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {!calendars.length && (
        <Alert variant="warning">
          Nessun periodo in calendario. Crea il primo periodo (es. «Dicembre 2026») e poi aggiungi
          gli appuntamenti.
        </Alert>
      )}

      {calendars.map((block) => (
        <div key={block.id} className="bg-white border rounded p-3 mb-3">
          <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
            <div>
              <h2 className="h5 mb-1">{block.period}</h2>
              <div className="small text-muted">/{block.id}</div>
              {block.subtitle && <p className="small mb-0 mt-1">{block.subtitle}</p>}
            </div>
            <div className="d-flex flex-wrap gap-2">
              <Button size="sm" variant="dark" onClick={() => openNewEntry(block.id)}>
                + Appuntamento
              </Button>
              <Button size="sm" variant="outline-secondary" onClick={() => openEditPeriod(block)}>
                Modifica periodo
              </Button>
              <Button size="sm" variant="outline-danger" onClick={() => removePeriod(block.id)}>
                Elimina periodo
              </Button>
            </div>
          </div>

          <Table responsive hover size="sm" className="mb-0 align-middle">
            <thead>
              <tr>
                <th>Data</th>
                <th>Titolo</th>
                <th>Categoria</th>
                <th>Stato giorno</th>
                <th>Scheda</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {(block.entries || []).map((en) => (
                <tr key={en.id}>
                  <td className="text-nowrap">
                    <div>{en.isoDate}</div>
                    <div className="small text-muted">{en.dates}</div>
                    {en.timeBadge && <div className="small">{en.timeBadge}</div>}
                  </td>
                  <td>
                    <div className="fw-semibold">{en.title}</div>
                    {en.detail && (
                      <div className="small text-muted text-truncate" style={{ maxWidth: 360 }}>
                        {en.detail}
                      </div>
                    )}
                  </td>
                  <td>
                    <span className="badge text-bg-light border">{en.category}</span>
                    {(en.extraCategories || []).map((c) => (
                      <span key={c} className="badge text-bg-light border ms-1">
                        {c}
                      </span>
                    ))}
                  </td>
                  <td className="text-nowrap">
                    {statusOfDate(en.isoDate) ? (
                      <span className="badge text-bg-danger">{statusOfDate(en.isoDate)}</span>
                    ) : (
                      <span className="text-muted small">in programma</span>
                    )}
                    <div className="d-flex flex-wrap gap-1 mt-1">
                      <Button
                        size="sm"
                        variant="outline-warning"
                        disabled={Boolean(statusBusy)}
                        onClick={() => applyDayStatus(en.isoDate, 'sospeso')}
                      >
                        Sospeso
                      </Button>
                      <Button
                        size="sm"
                        variant="outline-danger"
                        disabled={Boolean(statusBusy)}
                        onClick={() => applyDayStatus(en.isoDate, 'annullato')}
                      >
                        Annullato
                      </Button>
                      {statusOfDate(en.isoDate) ? (
                        <Button
                          size="sm"
                          variant="outline-secondary"
                          disabled={Boolean(statusBusy)}
                          onClick={() => applyDayStatus(en.isoDate, '')}
                        >
                          Ripristina
                        </Button>
                      ) : null}
                    </div>
                  </td>
                  <td className="small">{en.slug || '—'}</td>
                  <td className="text-end text-nowrap">
                    <Button
                      size="sm"
                      variant="outline-secondary"
                      className="me-1"
                      onClick={() => openEditEntry(block.id, en)}
                    >
                      Modifica
                    </Button>
                    <Button size="sm" variant="outline-danger" onClick={() => removeEntry(en.id)}>
                      Elimina
                    </Button>
                  </td>
                </tr>
              ))}
              {!(block.entries || []).length && (
                <tr>
                  <td colSpan={6} className="text-muted">
                    Nessun appuntamento in questo periodo.
                  </td>
                </tr>
              )}
            </tbody>
          </Table>
        </div>
      ))}

      {/* Modal anteprima ingrandita foto calendario */}
      <Modal
        show={Boolean(zoomPreviewUrl)}
        onHide={() => setZoomPreviewUrl('')}
        size="lg"
        centered
      >
        <Modal.Header closeButton>
          <Modal.Title className="fs-6">Anteprima Foto Calendario Eventi</Modal.Title>
        </Modal.Header>
        <Modal.Body className="bg-dark text-center p-2">
          {zoomPreviewUrl && (
            <img
              src={zoomPreviewUrl}
              alt="Anteprima calendario"
              className="img-fluid rounded"
              style={{ maxHeight: '84vh' }}
            />
          )}
        </Modal.Body>
        <Modal.Footer className="justify-content-between">
          <Button
            variant="dark"
            size="sm"
            disabled={!zoomPreviewUrl || downloadingPoster}
            onClick={() =>
              handleDownloadCalendarImage(zoomPreviewUrl, 'calendario-eventi-villa-comunale')
            }
          >
            {downloadingPoster ? 'Download…' : '⬇ Scarica questa foto'}
          </Button>
          <Button variant="outline-secondary" size="sm" onClick={() => setZoomPreviewUrl('')}>
            Chiudi
          </Button>
        </Modal.Footer>
      </Modal>

      <Modal show={showPeriodModal} onHide={() => setShowPeriodModal(false)} centered>
        <Form onSubmit={savePeriod}>
          <Modal.Header closeButton>
            <Modal.Title>{editingPeriodId ? 'Modifica periodo' : 'Nuovo periodo'}</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            {!editingPeriodId && (
              <Form.Group className="mb-3">
                <Form.Label>ID periodo (slug)</Form.Label>
                <Form.Control
                  value={periodForm.id}
                  onChange={(e) => setPeriodForm((f) => ({ ...f, id: e.target.value }))}
                  placeholder="es. febbraio-2027 (opzionale)"
                />
                <Form.Text muted>Se lasci vuoto viene generato dal titolo.</Form.Text>
              </Form.Group>
            )}
            <Form.Group className="mb-3">
              <Form.Label>Titolo periodo</Form.Label>
              <Form.Control
                required
                value={periodForm.period}
                onChange={(e) => setPeriodForm((f) => ({ ...f, period: e.target.value }))}
                placeholder="es. Dicembre 2026"
              />
            </Form.Group>
            <Form.Group>
              <Form.Label>Sottotitolo</Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                value={periodForm.subtitle}
                onChange={(e) => setPeriodForm((f) => ({ ...f, subtitle: e.target.value }))}
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="outline-secondary" onClick={() => setShowPeriodModal(false)}>
              Annulla
            </Button>
            <Button type="submit" variant="dark" disabled={saving}>
              {saving ? 'Salvataggio…' : 'Salva periodo'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      <Modal show={showEntryModal} onHide={() => setShowEntryModal(false)} size="lg" centered>
        <Form onSubmit={saveEntry}>
          <Modal.Header closeButton>
            <Modal.Title>
              {entryForm.id ? 'Modifica appuntamento' : 'Nuovo appuntamento'}
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Row className="g-3">
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Periodo</Form.Label>
                  <Form.Select
                    required
                    value={entryForm.periodId}
                    onChange={(e) => setEntryForm((f) => ({ ...f, periodId: e.target.value }))}
                  >
                    <option value="">Seleziona…</option>
                    {calendars.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.period}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col md={3}>
                <Form.Group>
                  <Form.Label>Data (ISO)</Form.Label>
                  <Form.Control
                    type="date"
                    required
                    value={entryForm.isoDate}
                    onChange={(e) => setEntryForm((f) => ({ ...f, isoDate: e.target.value }))}
                  />
                </Form.Group>
              </Col>
              <Col md={3}>
                <Form.Group>
                  <Form.Label>Etichetta data</Form.Label>
                  <Form.Control
                    value={entryForm.dates}
                    onChange={(e) => setEntryForm((f) => ({ ...f, dates: e.target.value }))}
                    placeholder="es. 9 mercoledì"
                  />
                  <Form.Text muted>Vuoto = generata dalla data</Form.Text>
                </Form.Group>
              </Col>
              <Col md={8}>
                <Form.Group>
                  <Form.Label>Titolo</Form.Label>
                  <Form.Control
                    required
                    value={entryForm.title}
                    onChange={(e) => setEntryForm((f) => ({ ...f, title: e.target.value }))}
                  />
                </Form.Group>
              </Col>
              <Col md={4}>
                <Form.Group>
                  <Form.Label>Badge orario</Form.Label>
                  <Form.Control
                    value={entryForm.timeBadge}
                    onChange={(e) => setEntryForm((f) => ({ ...f, timeBadge: e.target.value }))}
                    placeholder="es. Ore 16:00"
                  />
                </Form.Group>
              </Col>
              <Col xs={12}>
                <Form.Group>
                  <Form.Label>Dettaglio</Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={3}
                    value={entryForm.detail}
                    onChange={(e) => setEntryForm((f) => ({ ...f, detail: e.target.value }))}
                  />
                </Form.Group>
              </Col>
              <Col md={4}>
                <Form.Group>
                  <Form.Label>Categoria principale</Form.Label>
                  <Form.Select
                    value={entryForm.category}
                    onChange={(e) => setEntryForm((f) => ({ ...f, category: e.target.value }))}
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col md={4}>
                <Form.Group>
                  <Form.Label>Categorie extra</Form.Label>
                  <Form.Control
                    value={extraCatsText}
                    onChange={(e) => setExtraCatsText(e.target.value)}
                    placeholder="mercatini, famiglie"
                  />
                  <Form.Text muted>Separate da virgola</Form.Text>
                </Form.Group>
              </Col>
              <Col md={4}>
                <Form.Group>
                  <Form.Label>Scheda evento (slug)</Form.Label>
                  <Form.Select
                    value={entryForm.slug}
                    onChange={(e) => setEntryForm((f) => ({ ...f, slug: e.target.value }))}
                  >
                    <option value="">Nessuna scheda</option>
                    {eventSlugs.map((a) => (
                      <option key={a.slug} value={a.slug}>
                        {a.title}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col xs={12}>
                <Form.Group>
                  <Form.Label>Locandina singola data (opzionale)</Form.Label>
                  <div className="d-flex gap-2">
                    <Form.Control
                      value={entryForm.poster}
                      onChange={(e) => setEntryForm((f) => ({ ...f, poster: e.target.value }))}
                      placeholder="/eventi/.../locandina.jpg oppure carica foto →"
                    />
                    <input
                      ref={entryPosterInputRef}
                      type="file"
                      accept="image/*"
                      className="d-none"
                      onChange={handleUploadEntryPoster}
                    />
                    <Button
                      type="button"
                      variant="outline-dark"
                      className="text-nowrap"
                      disabled={uploadingEntryPoster}
                      onClick={() => entryPosterInputRef.current?.click()}
                    >
                      {uploadingEntryPoster ? 'Upload…' : 'Carica foto'}
                    </Button>
                  </div>
                </Form.Group>
              </Col>
            </Row>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="outline-secondary" onClick={() => setShowEntryModal(false)}>
              Annulla
            </Button>
            <Button type="submit" variant="dark" disabled={saving}>
              {saving ? 'Salvataggio…' : 'Salva appuntamento'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </>
  );
}
