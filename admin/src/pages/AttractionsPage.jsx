import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  ButtonGroup,
  Card,
  Col,
  Form,
  Row,
  Spinner,
} from 'react-bootstrap';
import { Link } from 'react-router-dom';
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

function postersOfRow(row) {
  return [...new Set([...parseArrayField(row.cover_urls), row.cover_url].filter(Boolean))];
}

function mediaCounts(row) {
  const posters = postersOfRow(row);
  const photos = parseArrayField(row.gallery_urls).filter((u) => !posters.includes(u));
  const videos = [row.video_url, ...parseArrayField(row.video_urls)].filter(Boolean);
  return {
    posters: posters.length,
    photos: photos.length,
    videos: [...new Set(videos)].length,
  };
}

function rowTimestamp(r) {
  const raw = r.updated_at || r.published_at || r.event_start || r.created_at || '';
  const ts = Date.parse(raw);
  return Number.isNaN(ts) ? 0 : ts;
}

function formatPeriod(r) {
  const fmt = (v) =>
    v
      ? new Date(v).toLocaleDateString('it-IT', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })
      : '';
  const start = fmt(r.event_start);
  const end = fmt(r.event_end);
  if (start && end && start !== end) return `Dal ${start} al ${end}`;
  if (start && !end) return `Attiva dal ${start} · Lungo periodo`;
  return 'Presente in Villa · Lungo periodo';
}

export default function AttractionsPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [q, setQ] = useState('');
  const [sortOrder, setSortOrder] = useState('newest');
  const [slideIdxById, setSlideIdxById] = useState({});
  const [uploadingRowId, setUploadingRowId] = useState(null);
  const [togglingId, setTogglingId] = useState(null);

  const load = () =>
    api
      .get('/api/articles/admin/all')
      .then(setRows)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
  }, []);

  const attractions = useMemo(() => {
    const list = rows.filter((r) => r.type === 'attrazione' && r.slug !== 'video-sidebar-home');
    const needle = q.trim().toLowerCase();
    const filtered = !needle
      ? list
      : list.filter(
          (r) =>
            String(r.title || '').toLowerCase().includes(needle) ||
            String(r.subtitle || '').toLowerCase().includes(needle) ||
            String(r.location || '').toLowerCase().includes(needle)
        );
    return [...filtered].sort((a, b) => {
      const ta = rowTimestamp(a);
      const tb = rowTimestamp(b);
      return sortOrder === 'oldest' ? ta - tb : tb - ta;
    });
  }, [rows, q, sortOrder]);

  async function handleQuickAddPosters(item, e) {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    setError('');
    setMsg('');
    setUploadingRowId(item.id);
    try {
      const uploaded = [];
      for (const file of files) {
        const res = await uploadFile(file);
        if (res?.url) uploaded.push(res.url);
      }
      if (!uploaded.length) return;
      const prevPosters = postersOfRow(item);
      const nextPosters = [
        ...uploaded,
        ...prevPosters.filter((u) => !uploaded.includes(u)),
      ];
      await api.put(`/api/articles/${item.id}`, {
        cover_url: nextPosters[0],
        cover_urls: nextPosters,
      });
      await load();
      setSlideIdxById((prev) => ({ ...prev, [item.id]: 0 }));
      setMsg(
        `Caricate ${uploaded.length} foto/locandine per «${item.title}» (${nextPosters.length} nel carosello).`
      );
    } catch (err) {
      setError(err.message || 'Errore durante il caricamento immagini.');
    } finally {
      setUploadingRowId(null);
    }
  }

  async function toggleStatus(item) {
    setTogglingId(item.id);
    setError('');
    setMsg('');
    const nextStatus = item.status === 'published' ? 'draft' : 'published';
    try {
      await api.put(`/api/articles/${item.id}`, { status: nextStatus });
      await load();
      setMsg(
        nextStatus === 'published'
          ? `«${item.title}» ora è pubblicata su Sito Web e App Mobile!`
          : `«${item.title}» spostata in Bozza (nascosta al pubblico).`
      );
    } catch (err) {
      setError(err.message || 'Errore aggiornamento stato.');
    } finally {
      setTogglingId(null);
    }
  }

  async function handleDelete(item) {
    if (!window.confirm(`Eliminare definitivamente «${item.title}»?`)) return;
    setError('');
    setMsg('');
    try {
      await api.del(`/api/articles/${item.id}`);
      await load();
      setMsg(`Attrazione «${item.title}» eliminata.`);
    } catch (err) {
      setError(err.message || 'Errore durante l’eliminazione.');
    }
  }

  if (loading) return <Spinner animation="border" />;

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
        <div>
          <h1 className="h3 mb-1">🎠 Attrazioni &amp; Divertimento · Giostre</h1>
          <p className="text-muted mb-0">
            Gestisci qui le <strong>giostre</strong> e le <strong>attrazioni di divertimento</strong>{' '}
            presenti in Villa Comunale per periodi lunghi o continuativi (separate dagli eventi
            occasionali di singola serata).
          </p>
        </div>
        <Button as={Link} to="/articoli/nuovo?tipo=attrazione" variant="success">
          + Nuova Giostra / Attrazione
        </Button>
      </div>

      {error && (
        <Alert variant="danger" dismissible onClose={() => setError('')}>
          {error}
        </Alert>
      )}
      {msg && (
        <Alert variant="success" dismissible onClose={() => setMsg('')}>
          {msg}
        </Alert>
      )}

      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <Form.Control
          style={{ maxWidth: 340 }}
          placeholder="Cerca giostra o attrazione…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <ButtonGroup size="sm">
          <Button
            variant={sortOrder === 'newest' ? 'dark' : 'outline-dark'}
            onClick={() => setSortOrder('newest')}
          >
            ⬇ Più recenti
          </Button>
          <Button
            variant={sortOrder === 'oldest' ? 'dark' : 'outline-dark'}
            onClick={() => setSortOrder('oldest')}
          >
            ⬆ Meno recenti
          </Button>
        </ButtonGroup>
      </div>

      {attractions.length === 0 ? (
        <Card body className="text-center py-5 shadow-sm">
          <h2 className="h5 mb-2">Nessuna giostra o attrazione inserita ancora</h2>
          <p className="text-muted small mb-3">
            Aggiungi la prima scheda per le giostre o le aree divertimento presenti in Villa
            Comunale: potrai caricare locandine, galleria foto, video, orari e descrizione.
          </p>
          <Button as={Link} to="/articoli/nuovo?tipo=attrazione" variant="success">
            + Inserisci la prima Giostra / Attrazione
          </Button>
        </Card>
      ) : (
        <Row className="g-3">
          {attractions.map((item) => {
            const posters = postersOfRow(item);
            const counts = mediaCounts(item);
            const curIdx = posters.length ? (slideIdxById[item.id] || 0) % posters.length : 0;
            const activeCover = posters[curIdx] || '';

            return (
              <Col md={6} xl={4} key={item.id}>
                <Card className="h-100 shadow-sm">
                  <div
                    className="bg-dark position-relative d-flex align-items-center justify-content-center"
                    style={{ height: 220, overflow: 'hidden' }}
                  >
                    {activeCover ? (
                      <img
                        src={activeCover}
                        alt={item.title}
                        style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                      />
                    ) : (
                      <span className="text-white-50 small">Nessuna foto / locandina</span>
                    )}

                    <div className="position-absolute top-0 start-0 m-2 d-flex gap-1 flex-wrap">
                      <Badge bg={item.status === 'published' ? 'success' : 'warning'} text={item.status === 'published' ? 'light' : 'dark'}>
                        {item.status === 'published' ? 'Pubblicata' : 'Bozza'}
                      </Badge>
                      {posters.length > 1 && (
                        <Badge bg="danger">
                          Foto {curIdx + 1}/{posters.length}
                        </Badge>
                      )}
                    </div>

                    {posters.length > 1 && (
                      <>
                        <Button
                          size="sm"
                          variant="dark"
                          className="position-absolute start-0 top-50 translate-middle-y ms-1 py-0 px-2"
                          onClick={() =>
                            setSlideIdxById((prev) => ({
                              ...prev,
                              [item.id]: (curIdx - 1 + posters.length) % posters.length,
                            }))
                          }
                        >
                          ‹
                        </Button>
                        <Button
                          size="sm"
                          variant="dark"
                          className="position-absolute end-0 top-50 translate-middle-y me-1 py-0 px-2"
                          onClick={() =>
                            setSlideIdxById((prev) => ({
                              ...prev,
                              [item.id]: (curIdx + 1) % posters.length,
                            }))
                          }
                        >
                          ›
                        </Button>
                      </>
                    )}
                  </div>

                  <Card.Body className="d-flex flex-column">
                    <div className="small text-success fw-semibold mb-1">
                      {formatPeriod(item)}
                    </div>
                    <Card.Title className="h6 fw-bold mb-1">{item.title}</Card.Title>
                    {item.subtitle && (
                      <div className="small text-muted mb-2">{item.subtitle}</div>
                    )}
                    {item.location && (
                      <div className="small text-muted mb-2">📍 {item.location}</div>
                    )}

                    <div className="d-flex flex-wrap gap-1 mb-3">
                      <Badge bg="light" text="dark" className="border">
                        {counts.posters} copertin{counts.posters === 1 ? 'a' : 'e'}
                      </Badge>
                      <Badge bg="light" text="dark" className="border">
                        {counts.photos} foto galleria
                      </Badge>
                      <Badge bg="light" text="dark" className="border">
                        {counts.videos} video
                      </Badge>
                    </div>

                    <div className="mt-auto d-flex flex-wrap gap-2">
                      <Form.Label
                        className={`btn btn-sm btn-outline-danger mb-0${uploadingRowId === item.id ? ' disabled' : ''}`}
                        style={
                          uploadingRowId === item.id
                            ? { pointerEvents: 'none', opacity: 0.65 }
                            : undefined
                        }
                      >
                        {uploadingRowId === item.id ? 'Upload…' : '📷 + Copertina'}
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          hidden
                          disabled={uploadingRowId === item.id}
                          onChange={(e) => handleQuickAddPosters(item, e)}
                        />
                      </Form.Label>

                      <Button
                        as={Link}
                        to={`/articoli/${item.id}`}
                        size="sm"
                        variant="dark"
                      >
                        Modifica / Media
                      </Button>

                      <Button
                        size="sm"
                        variant={item.status === 'published' ? 'outline-secondary' : 'success'}
                        disabled={togglingId === item.id}
                        onClick={() => toggleStatus(item)}
                      >
                        {item.status === 'published' ? 'Sposta in bozza' : 'Pubblica'}
                      </Button>

                      <Button
                        size="sm"
                        variant="outline-danger"
                        onClick={() => handleDelete(item)}
                      >
                        Elimina
                      </Button>
                    </div>
                  </Card.Body>
                </Card>
              </Col>
            );
          })}
        </Row>
      )}
    </>
  );
}
