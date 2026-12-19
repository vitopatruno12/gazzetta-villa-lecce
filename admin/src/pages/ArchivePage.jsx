import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  ButtonGroup,
  Card,
  Col,
  Form,
  Modal,
  Row,
  Spinner,
} from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { api, uploadFile } from '../api/client';

function rowTimestamp(r) {
  const raw = r.event_start || r.published_at || r.updated_at || r.created_at || '';
  const ts = Date.parse(raw);
  return Number.isNaN(ts) ? 0 : ts;
}

function formatRowDate(r) {
  const ts = rowTimestamp(r);
  if (!ts) return '';
  return new Date(ts).toLocaleDateString('it-IT', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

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

export default function ArchivePage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [q, setQ] = useState('');
  const [sortOrder, setSortOrder] = useState('newest');
  const [slideIdxById, setSlideIdxById] = useState({});
  const [uploadingRowId, setUploadingRowId] = useState(null);

  // Stato modal "Unisci duplicato"
  const [mergeSource, setMergeSource] = useState(null);
  const [mergeTargetId, setMergeTargetId] = useState('');
  const [merging, setMerging] = useState(false);

  const load = () =>
    api
      .get('/api/articles/admin/all')
      .then(setRows)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
  }, []);

  const events = useMemo(() => {
    const list = rows.filter(
      (r) => (r.type === 'evento' || r.type === 'attrazione') && r.slug !== 'video-sidebar-home'
    );
    const needle = q.trim().toLowerCase();
    const filtered = !needle
      ? list
      : list.filter(
          (r) =>
            String(r.title || '')
              .toLowerCase()
              .includes(needle) ||
            String(r.slug || '')
              .toLowerCase()
              .includes(needle)
        );
    return [...filtered].sort((a, b) => {
      const ta = rowTimestamp(a);
      const tb = rowTimestamp(b);
      return sortOrder === 'oldest' ? ta - tb : tb - ta;
    });
  }, [rows, q, sortOrder]);

  const allEventOptions = useMemo(
    () =>
      rows
        .filter(
          (r) => (r.type === 'evento' || r.type === 'attrazione') && r.slug !== 'video-sidebar-home'
        )
        .sort((a, b) => String(a.title || '').localeCompare(String(b.title || ''), 'it')),
    [rows]
  );

  async function handleQuickAddPosters(ev, e) {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    setError('');
    setMsg('');
    setUploadingRowId(ev.id);
    try {
      const uploadedUrls = [];
      for (const file of files) {
        const res = await uploadFile(file);
        if (res?.url) uploadedUrls.push(res.url);
      }
      if (!uploadedUrls.length) return;
      const prevPosters = postersOfRow(ev);
      const nextPosters = [
        ...uploadedUrls,
        ...prevPosters.filter((u) => !uploadedUrls.includes(u)),
      ];
      await api.put(`/api/articles/${ev.id}`, {
        cover_url: nextPosters[0],
        cover_urls: nextPosters,
      });
      setSlideIdxById((prev) => ({ ...prev, [ev.id]: 0 }));
      await load();
      setMsg(
        `Aggiunta nuova locandina al carosello di «${ev.title}» (${nextPosters.length} locandine totali)!`
      );
    } catch (err) {
      setError(err.message || 'Errore caricamento nuova locandina.');
    } finally {
      setUploadingRowId(null);
    }
  }

  function openMergeModal(ev) {
    setMergeSource(ev);
    const firstCandidate = allEventOptions.find((x) => x.id !== ev.id);
    setMergeTargetId(firstCandidate ? firstCandidate.id : '');
  }

  async function handleConfirmMerge(e) {
    e.preventDefault();
    if (!mergeSource || !mergeTargetId) return;
    setMerging(true);
    setError('');
    setMsg('');
    try {
      const targetObj = allEventOptions.find((x) => String(x.id) === String(mergeTargetId));
      await api.post(`/api/articles/${mergeTargetId}/merge`, { sourceId: mergeSource.id });
      setMergeSource(null);
      await load();
      setMsg(
        `Sezione «${mergeSource.title}» unita dentro «${targetObj?.title || 'sezione scelta'}»: locandine, foto e video sono ora in un unico carosello!`
      );
    } catch (err) {
      setError(err.message || 'Errore durante l’unione delle due sezioni.');
    } finally {
      setMerging(false);
    }
  }

  if (loading) return <Spinner animation="border" />;

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h1 className="h3 mb-1">Archivio · Foto, Video e Carosello Locandine</h1>
          <p className="text-muted mb-0">
            Per uno stesso artista o evento con date diverse, clicca{' '}
            <strong>«+ Nuova locandina»</strong> sulla sua card per aggiungere la locandina al
            carosello senza creare sezioni duplicate.
          </p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <Button as={Link} to="/video-sidebar" variant="outline-dark">
            Video sidebar Home
          </Button>
          <Button as={Link} to="/articoli/nuovo?sezione=archivio" variant="dark">
            + Nuova sezione Archivio
          </Button>
        </div>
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
          style={{ maxWidth: 420 }}
          placeholder="Cerca sezione / evento…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <ButtonGroup size="sm">
          <Button
            variant={sortOrder === 'newest' ? 'dark' : 'outline-dark'}
            onClick={() => setSortOrder('newest')}
          >
            ⬇ Più recente → Meno recente
          </Button>
          <Button
            variant={sortOrder === 'oldest' ? 'dark' : 'outline-dark'}
            onClick={() => setSortOrder('oldest')}
          >
            ⬆ Meno recente → Più recente
          </Button>
        </ButtonGroup>
      </div>

      {!events.length ? (
        <Alert variant="light" className="border">
          Nessuna sezione evento trovata.{' '}
          <Link to="/articoli/nuovo?sezione=archivio">Crea la prima sezione Archivio</Link>.
        </Alert>
      ) : (
        <Row className="g-3">
          {events.map((ev) => {
            const posters = postersOfRow(ev);
            const counts = mediaCounts(ev);
            const activeSlide = posters.length
              ? (slideIdxById[ev.id] || 0) % posters.length
              : 0;
            const currentPoster = posters[activeSlide] || '';

            return (
              <Col key={ev.id} md={6} xl={4}>
                <Card className="h-100 shadow-sm">
                  {currentPoster ? (
                    <div
                      className="position-relative bg-dark d-flex align-items-center justify-content-center"
                      style={{ height: 190, overflow: 'hidden' }}
                    >
                      <img
                        src={currentPoster}
                        alt={ev.title}
                        style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                      />
                      {posters.length >= 1 && (
                        <>
                          <button
                            type="button"
                            className={`btn btn-sm btn-dark position-absolute top-50 start-0 translate-middle-y ms-1 py-0 px-2${posters.length > 1 ? ' opacity-75' : ' opacity-50'}`}
                            disabled={posters.length <= 1}
                            onClick={() =>
                              setSlideIdxById((prev) => ({
                                ...prev,
                                [ev.id]: (activeSlide - 1 + posters.length) % posters.length,
                              }))
                            }
                            aria-label="Locandina precedente"
                          >
                            ‹
                          </button>
                          <button
                            type="button"
                            className={`btn btn-sm btn-dark position-absolute top-50 end-0 translate-middle-y me-1 py-0 px-2${posters.length > 1 ? ' opacity-75' : ' opacity-50'}`}
                            disabled={posters.length <= 1}
                            onClick={() =>
                              setSlideIdxById((prev) => ({
                                ...prev,
                                [ev.id]: (activeSlide + 1) % posters.length,
                              }))
                            }
                            aria-label="Locandina successiva"
                          >
                            ›
                          </button>
                          <span className="badge text-bg-danger position-absolute bottom-0 end-0 m-2">
                            Locandina {activeSlide + 1}/{posters.length}
                          </span>
                        </>
                      )}
                    </div>
                  ) : (
                    <div
                      className="bg-light d-flex align-items-center justify-content-center text-muted"
                      style={{ height: 190 }}
                    >
                      Nessuna locandina
                    </div>
                  )}
                  <Card.Body className="d-flex flex-column">
                    <div className="d-flex flex-wrap gap-1 mb-2">
                      <Badge bg={ev.status === 'published' ? 'success' : 'secondary'}>
                        {ev.status}
                      </Badge>
                      {formatRowDate(ev) && (
                        <Badge bg="light" text="dark" className="border">
                          {formatRowDate(ev)}
                        </Badge>
                      )}
                      <Badge bg={counts.posters > 1 ? 'danger' : 'secondary'}>
                        {counts.posters} {counts.posters === 1 ? 'locandina' : 'locandine'}
                      </Badge>
                      <Badge bg="dark">{counts.photos} foto</Badge>
                      <Badge bg="dark">{counts.videos} video</Badge>
                    </div>
                    <Card.Title className="h6">{ev.title}</Card.Title>
                    <Card.Text className="small text-muted mb-3">/{ev.slug}</Card.Text>
                    <div className="d-flex flex-wrap gap-2 mt-auto">
                      <Form.Label
                        className={`btn btn-sm btn-danger mb-0${uploadingRowId === ev.id ? ' disabled' : ''}`}
                        style={
                          uploadingRowId === ev.id ? { pointerEvents: 'none', opacity: 0.65 } : undefined
                        }
                      >
                        {uploadingRowId === ev.id ? 'Caricamento…' : '📷 + Nuova locandina'}
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          hidden
                          disabled={uploadingRowId === ev.id}
                          onChange={(e) => handleQuickAddPosters(ev, e)}
                        />
                      </Form.Label>
                      <Button
                        as={Link}
                        to={`/articoli/${ev.id}?sezione=archivio`}
                        size="sm"
                        variant="primary"
                      >
                        Gestisci foto e video
                      </Button>
                      <Button as={Link} to={`/articoli/${ev.id}`} size="sm" variant="outline-secondary">
                        Modifica scheda
                      </Button>
                      {allEventOptions.length > 1 && (
                        <Button
                          size="sm"
                          variant="outline-dark"
                          title="Unisci questa sezione dentro un'altra sezione dello stesso artista/evento"
                          onClick={() => openMergeModal(ev)}
                        >
                          ⇄ Unisci duplicato
                        </Button>
                      )}
                    </div>
                  </Card.Body>
                </Card>
              </Col>
            );
          })}
        </Row>
      )}

      <Modal show={Boolean(mergeSource)} onHide={() => setMergeSource(null)} centered>
        <Form onSubmit={handleConfirmMerge}>
          <Modal.Header closeButton>
            <Modal.Title className="h6">
              Unisci sezione duplicata nel carosello di un’altra sezione
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <p className="small text-muted">
              Tutte le locandine, le foto e i video di{' '}
              <strong>«{mergeSource?.title}»</strong> verranno spostati nel carosello della sezione
              che scegli qui sotto, eliminando il duplicato:
            </p>
            <Form.Group>
              <Form.Label className="fw-semibold">Sezione principale da mantenere</Form.Label>
              <Form.Select
                required
                value={mergeTargetId}
                onChange={(e) => setMergeTargetId(e.target.value)}
              >
                {allEventOptions
                  .filter((opt) => opt.id !== mergeSource?.id)
                  .map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.title}
                    </option>
                  ))}
              </Form.Select>
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="outline-secondary" onClick={() => setMergeSource(null)}>
              Annulla
            </Button>
            <Button type="submit" variant="danger" disabled={merging || !mergeTargetId}>
              {merging ? 'Unione in corso…' : 'Unisci in un’unica sezione col carosello'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </>
  );
}
