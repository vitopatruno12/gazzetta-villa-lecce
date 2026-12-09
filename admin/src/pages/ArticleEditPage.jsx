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

const empty = {
  title: '',
  subtitle: '',
  body: '',
  type: 'notizia',
  status: 'draft',
  location: '',
  event_start: '',
  event_end: '',
  is_sponsored: false,
  company_id: '',
  cover_url: '',
  video_url: '',
  gallery_list: [],
  videos_list: [],
};

export default function ArticleEditPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const isNew = !id || id === 'nuovo';
  const archiveMode = searchParams.get('sezione') === 'archivio';
  const navigate = useNavigate();
  const [form, setForm] = useState(() =>
    archiveMode
      ? {
          ...empty,
          type: 'evento',
          status: 'published',
          location: 'Villa Comunale di Lecce',
        }
      : empty
  );
  const [companies, setCompanies] = useState([]);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [newVideoLink, setNewVideoLink] = useState('');
  const [loading, setLoading] = useState(!isNew);

  useEffect(() => {
    api.get('/api/companies/admin/all').then(setCompanies).catch(() => {});
    if (!isNew) {
      api
        .get(`/api/articles/admin/${id}`)
        .then((a) =>
          setForm({
            ...empty,
            ...a,
            company_id: a.company_id || '',
            event_start: a.event_start ? String(a.event_start).slice(0, 10) : '',
            event_end: a.event_end ? String(a.event_end).slice(0, 10) : '',
            gallery_list: parseArrayField(a.gallery_urls),
            videos_list: parseArrayField(a.video_urls),
          })
        )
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

  async function onUploadCover(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadProgress(0);
    setError('');
    try {
      const url = await uploadSingleFile(file);
      setForm((f) => ({ ...f, cover_url: url }));
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
      setUploadProgress(0);
      e.target.value = '';
    }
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
      setForm((f) => ({ ...f, gallery_list: [...f.gallery_list, ...uploaded] }));
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
      setUploadProgress(0);
      e.target.value = '';
    }
  }

  async function onUploadSerataVideos(e) {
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
      setForm((f) => ({
        ...f,
        video_url: f.video_url || uploaded[0] || '',
        videos_list: [...f.videos_list, ...uploaded],
      }));
    } catch (err) {
      setError(err.message || 'Upload video fallito');
    } finally {
      setUploading(false);
      setUploadProgress(0);
      e.target.value = '';
    }
  }

  function addVideoLink() {
    const clean = newVideoLink.trim();
    if (!clean) return;
    setForm((f) => ({
      ...f,
      video_url: f.video_url || clean,
      videos_list: [...f.videos_list, clean],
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

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const uniqueVideos = [
      ...new Set(
        [form.video_url, ...form.videos_list]
          .map((v) => String(v || '').trim())
          .filter(Boolean)
      ),
    ];
    const payload = {
      ...form,
      company_id: form.company_id || null,
      event_start: form.event_start || null,
      event_end: form.event_end || null,
      video_url: uniqueVideos[0] || '',
      gallery_urls: form.gallery_list,
      video_urls: uniqueVideos,
    };
    try {
      if (isNew) {
        const created = await api.post('/api/articles', payload);
        navigate(
          archiveMode
            ? `/articoli/${created.id}?sezione=archivio`
            : `/articoli/${created.id}`
        );
      } else {
        await api.put(`/api/articles/${id}`, payload);
        navigate(archiveMode ? '/archivio' : '/articoli');
      }
    } catch (err) {
      setError(err.message);
    }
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
              ? 'Nuovo articolo / evento'
              : 'Modifica articolo / evento'}
        </h1>
        {(archiveMode || form.type === 'evento') && (
          <Button as={Link} to="/archivio" variant="outline-secondary" size="sm">
            ← Torna all’Archivio
          </Button>
        )}
      </div>
      {archiveMode && (
        <Alert variant="info">
          Crea o aggiorna una sezione evento per l’Archivio pubblico: carica la locandina, le foto
          della serata e i video. Con stato <strong>Pubblicato</strong> compare subito in Archivio.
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
              <Form.Label>Data inizio evento</Form.Label>
              <Form.Control type="date" value={form.event_start || ''} onChange={set('event_start')} />
            </Form.Group>
          </Col>
          <Col md={6}>
            <Form.Group className="mb-3">
              <Form.Label>Data fine evento</Form.Label>
              <Form.Control type="date" value={form.event_end || ''} onChange={set('event_end')} />
            </Form.Group>
          </Col>
        </Row>

        <Form.Group className="mb-3">
          <Form.Label>Locandina / Copertina</Form.Label>
          <div className="d-flex gap-2 mb-2">
            <Form.Control
              value={form.cover_url || ''}
              onChange={set('cover_url')}
              placeholder="/uploads/... oppure /eventi/..."
            />
            <Form.Label className="btn btn-outline-secondary mb-0 text-nowrap">
              Carica immagine
              <input type="file" accept="image/*" hidden onChange={onUploadCover} disabled={uploading} />
            </Form.Label>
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

        <Form.Group className="mb-3 p-3 border rounded bg-light">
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
                accept="video/mp4,video/webm,video/quicktime"
                multiple
                hidden
                onChange={onUploadSerataVideos}
                disabled={uploading}
              />
            </Form.Label>
          </div>
          {uploading && (
            <div className="progress mb-2" style={{ height: 8 }}>
              <div
                className="progress-bar"
                role="progressbar"
                style={{ width: `${Math.max(uploadProgress, 2)}%` }}
                aria-valuenow={uploadProgress}
                aria-valuemin={0}
                aria-valuemax={100}
              />
            </div>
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
          {form.videos_list.length > 0 && (
            <ul className="list-unstyled small mb-0">
              {form.videos_list.map((v, idx) => (
                <li key={`${v}-${idx}`} className="d-flex justify-content-between align-items-center py-1 border-bottom">
                  <span className="text-truncate me-2">{v}</span>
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
          )}
          <p className="text-muted small mt-2 mb-0">
            Dopo aver caricato o rimosso foto/video, premi <strong>Salva</strong> per aggiornare
            l’Archivio pubblico.
          </p>
        </Form.Group>

        <Button type="submit" disabled={uploading}>
          {uploading ? `Caricamento file… ${uploadProgress}%` : 'Salva'}
        </Button>
      </Form>
    </>
  );
}
