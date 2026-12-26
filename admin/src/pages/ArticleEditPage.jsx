import { useEffect, useState } from 'react';
import { Alert, Button, Col, Form, Row, Spinner } from 'react-bootstrap';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api, uploadFile } from '../api/client';

function parseArrayField(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.filter(Boolean);
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
  } catch {
    return [];
  }
}

function posterFileName(src, idx) {
  try {
    const path = String(src || '').split('?')[0];
    const base = decodeURIComponent(path.split('/').pop() || '');
    if (base && /\.(jpe?g|png|webp|gif|avif)$/i.test(base)) return base;
  } catch {
    /* ignore malformed URL */
  }
  return `locandina-${idx + 1}.jpg`;
}

async function downloadPoster(src, idx) {
  const filename = posterFileName(src, idx);
  try {
    const res = await fetch(src);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  } catch {
    window.open(src, '_blank', 'noopener,noreferrer');
  }
}

const VALID_TYPES = ['notizia', 'evento', 'attrazione', 'avviso', 'sponsorizzato'];

const empty = {
  title: '',
  subtitle: '',
  body: '',
  type: 'notizia',
  status: 'published',
  location: 'Villa Comunale di Lecce',
  event_start: '',
  event_end: '',
  is_sponsored: false,
  company_id: '',
  cover_url: '',
  covers_list: [],
  video_url: '',
  gallery_list: [],
  videos_list: [],
};

export default function ArticleEditPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const isNew = !id || id === 'nuovo';
  const archiveMode = searchParams.get('sezione') === 'archivio';
  const requestedType = searchParams.get('tipo') || '';
  const initialType = archiveMode
    ? 'evento'
    : VALID_TYPES.includes(requestedType)
      ? requestedType
      : 'notizia';
  const navigate = useNavigate();
  const [form, setForm] = useState(() => ({
    ...empty,
    type: initialType,
    status: 'published',
    location: 'Villa Comunale di Lecce',
  }));
  const [companies, setCompanies] = useState([]);
  const [error, setError] = useState('');
  const [videoNotice, setVideoNotice] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadLabel, setUploadLabel] = useState('');
  const [posterNotice, setPosterNotice] = useState('');
  const [newPosterLink, setNewPosterLink] = useState('');
  const [newVideoLink, setNewVideoLink] = useState('');
  const [loading, setLoading] = useState(!isNew);

  useEffect(() => {
    api.get('/api/companies/admin/all').then(setCompanies).catch(() => {});
    if (!isNew) {
      api
        .get(`/api/articles/admin/${id}`)
        .then((a) => {
          const parsedCovers = [
            ...new Set([...parseArrayField(a.cover_urls), a.cover_url].filter(Boolean)),
          ];
          const parsedGallery = parseArrayField(a.gallery_urls).filter(
            (u) => !parsedCovers.includes(u)
          );
          setForm({
            ...empty,
            ...a,
            company_id: a.company_id || '',
            event_start: a.event_start ? String(a.event_start).slice(0, 10) : '',
            event_end: a.event_end ? String(a.event_end).slice(0, 10) : '',
            cover_url: parsedCovers[0] || a.cover_url || '',
            covers_list: parsedCovers,
            gallery_list: parsedGallery,
            videos_list: parseArrayField(a.video_urls),
          });
        })
        .catch((e) => setError(e.message))
        .finally(() => setLoading(false));
    }
  }, [id, isNew]);

  const set = (key) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [key]: value }));
  };

  async function uploadSingleFile(file, fileIndex = 0, fileTotal = 1) {
    const res = await uploadFile(file, {
      onProgress: (pct) => {
        // Media progresso tra più file
        const base = (fileIndex / fileTotal) * 100;
        const span = 100 / fileTotal;
        setUploadProgress(Math.round(base + (pct * span) / 100));
      },
    });
    if (!res?.url) throw new Error('Upload completato ma senza URL');
    return res.url;
  }

  async function persistCoverFields(nextCovers) {
    if (isNew || !id) return;
    const cleanCovers = [...new Set((nextCovers || []).map((u) => String(u || '').trim()).filter(Boolean))];
    const uniqueVideos = [
      ...new Set([form.video_url, ...form.videos_list].map((v) => String(v || '').trim()).filter(Boolean)),
    ];
    await api.put(`/api/articles/${id}`, {
      title: form.title,
      subtitle: form.subtitle,
      body: form.body,
      type: form.type,
      status: form.status,
      location: form.location,
      event_start: form.event_start || null,
      event_end: form.event_end || null,
      cover_url: cleanCovers[0] || form.gallery_list[0] || '',
      cover_urls: cleanCovers,
      gallery_urls: form.gallery_list,
      video_url: uniqueVideos[0] || '',
      video_urls: uniqueVideos,
      is_sponsored: form.is_sponsored,
      company_id: form.company_id || null,
    });
  }

  async function onUploadPosters(e) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploading(true);
    setUploadProgress(0);
    setError('');
    setPosterNotice('');
    try {
      const uploaded = [];
      for (let i = 0; i < files.length; i += 1) {
        setUploadLabel(`Locandina ${i + 1}/${files.length}: ${files[i].name}`);
        const url = await uploadSingleFile(files[i], i, files.length);
        uploaded.push(url);
      }
      const nextCovers = [
        ...uploaded,
        ...(form.covers_list || []).filter((u) => !uploaded.includes(u)),
      ];
      setForm((f) => ({
        ...f,
        cover_url: nextCovers[0] || '',
        covers_list: nextCovers,
      }));
      if (!isNew && id) {
        await persistCoverFields(nextCovers);
        setPosterNotice(
          uploaded.length > 1
            ? `${uploaded.length} locandine aggiunte al carosello e salvate subito sul sito!`
            : 'Nuova locandina aggiunta in 1ª posizione nel carosello e salvata subito sul sito!'
        );
      } else {
        setPosterNotice('Locandina caricata nel carosello! Premi «Salva e pubblica» in fondo.');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
      setUploadLabel('');
      setUploadProgress(0);
      e.target.value = '';
    }
  }

  async function updateCoversOrder(nextCovers, feedbackMsg) {
    const clean = [...new Set((nextCovers || []).map((u) => String(u || '').trim()).filter(Boolean))];
    setForm((f) => ({
      ...f,
      cover_url: clean[0] || '',
      covers_list: clean,
    }));
    if (!isNew && id) {
      try {
        await persistCoverFields(clean);
        if (feedbackMsg) setPosterNotice(feedbackMsg);
      } catch (err) {
        setError(err.message);
      }
    }
  }

  function movePoster(idx, dir) {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= form.covers_list.length) return;
    const copy = [...form.covers_list];
    const [moved] = copy.splice(idx, 1);
    copy.splice(targetIdx, 0, moved);
    updateCoversOrder(copy, 'Ordine delle locandine nel carosello aggiornato!');
  }

  function makePosterPrimary(idx) {
    if (idx <= 0 || idx >= form.covers_list.length) return;
    const chosen = form.covers_list[idx];
    const next = [chosen, ...form.covers_list.filter((_, i) => i !== idx)];
    updateCoversOrder(next, 'Locandina impostata come 1ª principale del carosello!');
  }

  function removePosterAt(idx) {
    const next = form.covers_list.filter((_, i) => i !== idx);
    updateCoversOrder(next, 'Locandina rimossa dal carosello.');
  }

  function addPosterUrlManual() {
    const clean = newPosterLink.trim();
    if (!clean) return;
    const next = [clean, ...(form.covers_list || []).filter((u) => u !== clean)];
    setNewPosterLink('');
    updateCoversOrder(next, 'URL locandina aggiunto al carosello!');
  }

  async function onUploadGalleryPhotos(e) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploading(true);
    setUploadProgress(0);
    setError('');
    try {
      const uploaded = [];
      for (let i = 0; i < files.length; i += 1) {
        const url = await uploadSingleFile(files[i], i, files.length);
        uploaded.push(url);
      }
      setForm((f) => {
        const gallery_list = [...f.gallery_list, ...uploaded];
        return {
          ...f,
          gallery_list,
          // Se manca la locandina, la prima foto diventa copertina (visibile in Home)
          cover_url: f.cover_url || gallery_list[0] || '',
        };
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
      setUploadProgress(0);
      e.target.value = '';
    }
  }

  async function persistVideoFields(nextMain, nextList) {
    if (isNew || !id) return;
    const uniqueVideos = [...new Set([nextMain, ...nextList].map((v) => String(v || '').trim()).filter(Boolean))];
    const cleanCovers = [
      ...new Set((form.covers_list?.length ? form.covers_list : [form.cover_url]).filter(Boolean)),
    ];
    await api.put(`/api/articles/${id}`, {
      video_url: uniqueVideos[0] || '',
      video_urls: uniqueVideos,
      gallery_urls: form.gallery_list,
      title: form.title,
      subtitle: form.subtitle,
      body: form.body,
      type: form.type,
      status: form.status,
      location: form.location,
      event_start: form.event_start || null,
      event_end: form.event_end || null,
      cover_url: cleanCovers[0] || form.cover_url || '',
      cover_urls: cleanCovers,
      is_sponsored: form.is_sponsored,
      company_id: form.company_id || null,
    });
  }

  async function onUploadSerataVideos(e) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploading(true);
    setUploadProgress(0);
    setError('');
    setVideoNotice('');
    const uploaded = [];
    try {
      for (let i = 0; i < files.length; i += 1) {
        const file = files[i];
        const mb = (file.size / (1024 * 1024)).toFixed(1);
        setUploadLabel(`${file.name} (${mb} MB) · ${i + 1}/${files.length}`);
        const url = await uploadSingleFile(file, i, files.length);
        uploaded.push(url);
        // Aggiorna subito la lista (i nuovi video vanno in testa così i più recenti restano primi e i vecchi scendono)
        setForm((f) => {
          const nextList = [url, ...f.videos_list.filter((u) => u !== url)];
          return { ...f, video_url: url, videos_list: nextList };
        });
      }
      if (!uploaded.length) {
        throw new Error('Nessun video caricato');
      }
      const newestFirstUploaded = [...uploaded].reverse();
      const deterministicList = [
        ...newestFirstUploaded,
        ...(form.videos_list || []).filter((u) => !newestFirstUploaded.includes(u)),
      ];
      const deterministicMain = deterministicList[0] || uploaded[uploaded.length - 1];
      setForm((f) => ({
        ...f,
        video_url: deterministicMain,
        videos_list: deterministicList,
      }));
      try {
        await persistVideoFields(deterministicMain, deterministicList);
        setVideoNotice(
          `${uploaded.length} video caricato/i e salvato/i. Li vedi nell’elenco qui sotto (✓).`
        );
      } catch (saveErr) {
        setVideoNotice(
          `Video in elenco, ma salvataggio automatico fallito: ${saveErr.message}. Premi Salva.`
        );
      }
      setUploadProgress(100);
    } catch (err) {
      const msg = err.message || 'Upload video fallito';
      setError(msg);
      setVideoNotice(
        uploaded.length
          ? `Upload interrotto: ${msg}. ${uploaded.length} file già in elenco — premi Salva.`
          : `Upload fallito: ${msg}`
      );
    } finally {
      setUploading(false);
      setUploadLabel('');
      e.target.value = '';
      window.setTimeout(() => setUploadProgress(0), 800);
    }
  }

  function addVideoLink() {
    const clean = newVideoLink.trim();
    if (!clean) return;
    setForm((f) => ({
      ...f,
      video_url: clean,
      videos_list: [clean, ...f.videos_list.filter((u) => u !== clean)],
    }));
    setNewVideoLink('');
  }

  function removeVideoAt(idx) {
    setForm((f) => {
      const removed = f.videos_list[idx];
      const nextList = f.videos_list.filter((_, i) => i !== idx);
      const nextMain =
        f.video_url && removed && f.video_url === removed
          ? nextList[0] || ''
          : f.video_url;
      return { ...f, videos_list: nextList, video_url: nextMain };
    });
  }

  useEffect(() => {
    if (isNew) {
      setForm((f) => ({
        ...f,
        type: initialType,
        status: 'published',
      }));
    }
  }, [isNew, initialType]);

  const saveArticle = async (overrideStatus) => {
    setError('');
    const effectiveStatus = overrideStatus || form.status || 'published';
    const uniqueVideos = [
      ...new Set(
        [form.video_url, ...form.videos_list]
          .map((v) => String(v || '').trim())
          .filter(Boolean)
      ),
    ];
    const cleanCovers = [
      ...new Set(
        (form.covers_list?.length ? form.covers_list : [form.cover_url])
          .map((u) => String(u || '').trim())
          .filter(Boolean)
      ),
    ];
    const payload = {
      ...form,
      status: effectiveStatus,
      company_id: form.company_id || null,
      event_start: form.event_start || null,
      event_end: form.event_end || null,
      video_url: uniqueVideos[0] || '',
      gallery_urls: form.gallery_list,
      video_urls: uniqueVideos,
      cover_url: cleanCovers[0] || form.gallery_list[0] || '',
      cover_urls: cleanCovers,
    };
    try {
      if (isNew) {
        const created = await api.post('/api/articles', payload);
        navigate(
          archiveMode
            ? `/articoli/${created.id}?sezione=archivio`
            : payload.type === 'attrazione'
              ? '/attrazioni'
              : '/articoli'
        );
      } else {
        await api.put(`/api/articles/${id}`, payload);
        navigate(
          archiveMode
            ? '/archivio'
            : payload.type === 'attrazione'
              ? '/attrazioni'
              : '/articoli'
        );
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    await saveArticle();
  };

  if (loading) return <Spinner animation="border" />;

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h1 className="h3 mb-0">
          {archiveMode
            ? isNew
              ? 'Nuova sezione Archivio'
              : 'Gestisci foto e video Archivio'
            : isNew
              ? form.type === 'avviso'
                ? 'Nuovo avviso'
                : form.type === 'attrazione'
                  ? 'Nuova Giostra / Attrazione'
                  : 'Nuovo articolo / evento / avviso'
              : form.type === 'avviso'
                ? 'Modifica avviso'
                : form.type === 'attrazione'
                  ? 'Modifica Giostra / Attrazione'
                  : 'Modifica articolo / evento'}
        </h1>
        <div className="d-flex flex-wrap gap-2">
          {form.type === 'attrazione' && (
            <Button as={Link} to="/attrazioni" variant="outline-success" size="sm">
              ← Torna ad Attrazioni &amp; Divertimento
            </Button>
          )}
          {(archiveMode || form.type === 'evento' || form.type === 'attrazione') && (
            <Button as={Link} to="/archivio" variant="outline-secondary" size="sm">
              ← Torna all’Archivio
            </Button>
          )}
        </div>
      </div>
      {form.status !== 'published' && (
        <Alert variant="warning" className="d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div>
            Questo contenuto è in stato <strong>{form.status === 'draft' ? 'Bozza' : 'Archiviato'}</strong> e{' '}
            <strong>non è ancora visibile sul sito pubblico</strong>.
          </div>
          <Button
            type="button"
            variant="success"
            size="sm"
            disabled={uploading}
            onClick={() => saveArticle('published')}
          >
            Pubblica subito sul sito
          </Button>
        </Alert>
      )}
      {archiveMode && (
        <Alert variant="info">
          Crea o aggiorna una sezione evento per l’Archivio pubblico: carica la locandina, le foto
          della serata e i video. Con stato <strong>Pubblicato</strong> compare subito in Archivio.
        </Alert>
      )}
      {!archiveMode && form.type === 'attrazione' && (
        <Alert variant="success">
          <strong>Sezione Attrazioni &amp; Divertimento (Giostre):</strong> dedicata alle giostre e
          alle attrazioni presenti per un periodo lungo o continuativo in Villa Comunale. Le date
          qui sotto sono <strong>facoltative</strong> (lasciale vuote se l’attrazione è attiva
          stabilmente per un lungo periodo).
        </Alert>
      )}
      {error && <Alert variant="danger">{error}</Alert>}
      <Form onSubmit={onSubmit} className="bg-white p-3 rounded shadow-sm">
        <Form.Group className="mb-3">
          <Form.Label>Titolo</Form.Label>
          <Form.Control value={form.title} onChange={set('title')} required />
        </Form.Group>
        <Form.Group className="mb-3">
          <Form.Label>Sottotitolo</Form.Label>
          <Form.Control value={form.subtitle || ''} onChange={set('subtitle')} />
        </Form.Group>
        <Form.Group className="mb-3">
          <Form.Label>Testo</Form.Label>
          <Form.Control as="textarea" rows={10} value={form.body} onChange={set('body')} />
        </Form.Group>
        <Row>
          <Col md={4}>
            <Form.Group className="mb-3">
              <Form.Label>Tipo</Form.Label>
              <Form.Select value={form.type} onChange={set('type')}>
                <option value="notizia">Comunicato</option>
                <option value="evento">Evento</option>
                <option value="attrazione">Attrazione &amp; Divertimento (Giostre)</option>
                <option value="avviso">Avviso</option>
                <option value="sponsorizzato">Sponsorizzato</option>
              </Form.Select>
            </Form.Group>
          </Col>
          <Col md={4}>
            <Form.Group className="mb-3">
              <Form.Label>Stato</Form.Label>
              <Form.Select value={form.status} onChange={set('status')}>
                <option value="draft">Bozza</option>
                <option value="published">Pubblicato</option>
                <option value="archived">Archiviato</option>
              </Form.Select>
            </Form.Group>
          </Col>
          <Col md={4}>
            <Form.Group className="mb-3">
              <Form.Label>Azienda (opzionale)</Form.Label>
              <Form.Select value={form.company_id || ''} onChange={set('company_id')}>
                <option value="">—</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Form.Select>
            </Form.Group>
          </Col>
        </Row>
        <Form.Group className="mb-3">
          <Form.Check
            type="checkbox"
            label="Contenuto sponsorizzato"
            checked={Boolean(form.is_sponsored)}
            onChange={set('is_sponsored')}
          />
        </Form.Group>
        <Form.Group className="mb-3">
          <Form.Label>Luogo</Form.Label>
          <Form.Control value={form.location || ''} onChange={set('location')} />
        </Form.Group>
        <Row>
          <Col md={6}>
            <Form.Group className="mb-3">
              <Form.Label>
                {form.type === 'attrazione'
                  ? 'Data inizio permanenza (opzionale — lascia vuoto se attiva stabilmente)'
                  : 'Data inizio evento'}
              </Form.Label>
              <Form.Control type="date" value={form.event_start || ''} onChange={set('event_start')} />
            </Form.Group>
          </Col>
          <Col md={6}>
            <Form.Group className="mb-3">
              <Form.Label>
                {form.type === 'attrazione'
                  ? 'Data fine permanenza (opzionale)'
                  : 'Data fine evento'}
              </Form.Label>
              <Form.Control type="date" value={form.event_end || ''} onChange={set('event_end')} />
            </Form.Group>
          </Col>
        </Row>

        {form.type === 'avviso' && (
          <Alert variant="warning" className="mb-3">
            <div className="fw-semibold mb-2">Avviso di sospensione eventi</div>
            <p className="small mb-2">
              Imposta la data del giorno interessato, salva l’avviso, poi premi un pulsante: sulle
              locandine di quel giorno compare Sospeso o Annullato.
            </p>
            <div className="d-flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="warning"
                disabled={!form.event_start}
                onClick={async () => {
                  try {
                    await api.put(`/api/calendar/day-status/${form.event_start}`, {
                      status: 'sospeso',
                      noticeSlug: form.slug || '',
                    });
                    window.alert('Locandine del giorno segnate come SOSPESE.');
                  } catch (err) {
                    setError(err.message);
                  }
                }}
              >
                Segna locandine sospese
              </Button>
              <Button
                type="button"
                size="sm"
                variant="danger"
                disabled={!form.event_start}
                onClick={async () => {
                  try {
                    await api.put(`/api/calendar/day-status/${form.event_start}`, {
                      status: 'annullato',
                      noticeSlug: form.slug || '',
                    });
                    window.alert('Locandine del giorno segnate come ANNULLATE.');
                  } catch (err) {
                    setError(err.message);
                  }
                }}
              >
                Segna locandine annullate
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline-secondary"
                disabled={!form.event_start}
                onClick={async () => {
                  try {
                    await api.del(`/api/calendar/day-status/${form.event_start}`);
                    window.alert('Locandine del giorno ripristinate.');
                  } catch (err) {
                    setError(err.message);
                  }
                }}
              >
                Ripristina giorno
              </Button>
            </div>
          </Alert>
        )}

        <Form.Group className="mb-3 p-3 border border-dark rounded bg-light">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
            <div>
              <Form.Label className="fw-bold mb-0">
                Locandine / Copertine dell’evento · Carosello Archivio ({form.covers_list.length})
              </Form.Label>
              <div className="small text-muted">
                Se lo stesso artista o evento ha <strong>più date con locandine diverse</strong>,
                caricale tutte qui: in Archivio e nella scheda evento potrai scorrerle col{' '}
                <strong>carosello</strong> senza creare sezioni duplicate.
              </div>
            </div>
            <Form.Label
              className={`btn btn-danger mb-0 text-nowrap${uploading ? ' disabled' : ''}`}
              style={uploading ? { pointerEvents: 'none', opacity: 0.65 } : undefined}
            >
              {uploading ? `Caricamento… ${uploadProgress}%` : '📷 + Carica locandina/e'}
              <input
                type="file"
                accept="image/*"
                multiple
                hidden
                onChange={onUploadPosters}
                disabled={uploading}
              />
            </Form.Label>
          </div>

          {posterNotice && (
            <Alert
              variant="success"
              className="py-2 mb-2"
              dismissible
              onClose={() => setPosterNotice('')}
            >
              {posterNotice}
            </Alert>
          )}

          {form.covers_list.length === 0 ? (
            <p className="text-muted small mb-2">
              Nessuna locandina caricata. Clicca su «+ Carica locandina/e» per aggiungerne una o più.
            </p>
          ) : (
            <div className="d-flex flex-wrap gap-3 mb-2">
              {form.covers_list.map((src, idx) => (
                <div
                  key={`${src}-${idx}`}
                  className={`border rounded p-2 bg-white text-center shadow-sm${idx === 0 ? ' border-danger border-2' : ''}`}
                  style={{ width: 168 }}
                >
                  <div className="mb-1">
                    {idx === 0 ? (
                      <span className="badge text-bg-danger">1ª · Principale</span>
                    ) : (
                      <span className="badge text-bg-dark">Locandina #{idx + 1}</span>
                    )}
                  </div>
                  <div
                    className="bg-dark rounded d-flex align-items-center justify-content-center mb-2"
                    style={{ height: 140, overflow: 'hidden' }}
                  >
                    <img
                      src={src}
                      alt={`Locandina ${idx + 1}`}
                      style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                    />
                  </div>
                  <div className="d-flex justify-content-center gap-1 flex-wrap mb-1">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline-secondary"
                      className="px-2 py-0"
                      disabled={idx === 0}
                      title="Sposta prima"
                      onClick={() => movePoster(idx, -1)}
                    >
                      ←
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline-secondary"
                      className="px-2 py-0"
                      disabled={idx === form.covers_list.length - 1}
                      title="Sposta dopo"
                      onClick={() => movePoster(idx, 1)}
                    >
                      →
                    </Button>
                    {idx > 0 && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline-dark"
                        className="px-2 py-0"
                        title="Imposta come 1ª locandina principale"
                        onClick={() => makePosterPrimary(idx)}
                      >
                        ★ 1ª
                      </Button>
                    )}
                  </div>
                  <div className="d-flex justify-content-center gap-1">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline-primary"
                      className="px-2 py-0"
                      title="Scarica questa locandina"
                      onClick={() => downloadPoster(src, idx)}
                    >
                      Scarica
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline-danger"
                      className="px-2 py-0"
                      title="Rimuovi questa locandina"
                      onClick={() => removePosterAt(idx)}
                    >
                      ×
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="d-flex gap-2 mt-2">
            <Form.Control
              size="sm"
              value={newPosterLink}
              onChange={(e) => setNewPosterLink(e.target.value)}
              placeholder="Oppure incolla URL immagine (/uploads/... o /eventi/...)"
            />
            <Button
              type="button"
              size="sm"
              variant="outline-secondary"
              className="text-nowrap"
              onClick={addPosterUrlManual}
            >
              + Aggiungi URL
            </Button>
          </div>
        </Form.Group>

        <Form.Group className="mb-3 p-3 border rounded bg-light">
          <div className="d-flex justify-content-between align-items-center mb-2">
            <Form.Label className="fw-semibold mb-0">
              Foto della serata / Galleria evento ({form.gallery_list.length})
            </Form.Label>
            <Form.Label className="btn btn-sm btn-dark mb-0">
              + Carica foto serata
              <input
                type="file"
                accept="image/*"
                multiple
                hidden
                onChange={onUploadGalleryPhotos}
                disabled={uploading}
              />
            </Form.Label>
          </div>
          {form.gallery_list.length === 0 ? (
            <p className="text-muted small mb-0">Nessuna foto della serata caricata.</p>
          ) : (
            <div className="d-flex flex-wrap gap-2">
              {form.gallery_list.map((src, idx) => (
                <div key={`${src}-${idx}`} className="border rounded p-1 bg-white text-center" style={{ width: 110 }}>
                  <img src={src} alt="" style={{ width: '100%', height: 72, objectFit: 'cover' }} />
                  <Button
                    variant="link"
                    size="sm"
                    className="text-danger p-0 mt-1"
                    onClick={() =>
                      setForm((f) => ({
                        ...f,
                        gallery_list: f.gallery_list.filter((_, i) => i !== idx),
                      }))
                    }
                  >
                    Rimuovi
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Form.Group>

        <Form.Group className="mb-3 p-3 border rounded bg-light" id="video-upload-box">
          <div className="d-flex justify-content-between align-items-center mb-2">
            <Form.Label className="fw-semibold mb-0">
              Video principale e video della serata (
              {
                [...new Set([form.video_url, ...form.videos_list].filter(Boolean))].length
              }
              )
            </Form.Label>
            <Form.Label
              className={`btn btn-sm btn-dark mb-0${uploading ? ' disabled' : ''}`}
              style={uploading ? { pointerEvents: 'none', opacity: 0.65 } : undefined}
            >
              {uploading ? `Caricamento… ${uploadProgress}%` : '+ Carica file video'}
              <input
                type="file"
                accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
                multiple
                hidden
                onChange={onUploadSerataVideos}
                disabled={uploading}
              />
            </Form.Label>
          </div>
          {uploading && (
            <>
              {uploadLabel && <div className="small text-muted mb-1">{uploadLabel}</div>}
              <div className="progress mb-2" style={{ height: 10 }}>
                <div
                  className="progress-bar progress-bar-striped progress-bar-animated"
                  role="progressbar"
                  style={{ width: `${Math.max(uploadProgress, 3)}%` }}
                  aria-valuenow={uploadProgress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                />
              </div>
            </>
          )}
          {videoNotice && (
            <Alert
              variant={videoNotice.toLowerCase().includes('fallit') ? 'warning' : 'success'}
              className="py-2"
              dismissible
              onClose={() => setVideoNotice('')}
            >
              {videoNotice}
            </Alert>
          )}
          <Form.Control
            className="mb-2"
            value={form.video_url || ''}
            onChange={set('video_url')}
            placeholder="Video principale (MP4, YouTube o Facebook)"
          />
          <div className="d-flex gap-2 mb-2">
            <Form.Control
              value={newVideoLink}
              onChange={(e) => setNewVideoLink(e.target.value)}
              placeholder="Aggiungi ulteriore link video della serata (YouTube, Facebook o /uploads/...)"
            />
            <Button variant="outline-secondary" type="button" onClick={addVideoLink}>
              Aggiungi
            </Button>
          </div>
          {form.videos_list.length > 0 ? (
            <ul className="list-unstyled small mb-0">
              {form.videos_list.map((v, idx) => (
                <li
                  key={`${v}-${idx}`}
                  className="d-flex justify-content-between align-items-center py-1 border-bottom"
                >
                  <span className="text-truncate me-2">
                    <strong className="text-success me-1">✓</strong>
                    {v}
                  </span>
                  <Button
                    variant="link"
                    size="sm"
                    className="text-danger p-0"
                    onClick={() => removeVideoAt(idx)}
                  >
                    Rimuovi
                  </Button>
                </li>
              ))}
            </ul>
          ) : (
            !uploading && (
              <p className="small text-muted mb-0">Nessun video in elenco. Carica un MP4 (consigliato sotto 100 MB).</p>
            )
          )}
          <p className="text-muted small mt-2 mb-0">
            Preferisci <strong>MP4 H.264</strong>. Dopo l’upload il file compare qui con ✓ e viene salvato
            in automatico; puoi comunque premere <strong>Salva</strong>.
          </p>
        </Form.Group>

        <div className="d-flex flex-wrap gap-2">
          <Button type="submit" variant={form.status === 'published' ? 'success' : 'primary'} disabled={uploading}>
            {uploading
              ? `Caricamento file… ${uploadProgress}%`
              : form.status === 'published'
                ? 'Salva e pubblica'
                : 'Salva bozza'}
          </Button>
          {form.status !== 'published' && (
            <Button
              type="button"
              variant="success"
              disabled={uploading}
              onClick={() => saveArticle('published')}
            >
              Salva e pubblica subito
            </Button>
          )}
        </div>
      </Form>
    </>
  );
}
