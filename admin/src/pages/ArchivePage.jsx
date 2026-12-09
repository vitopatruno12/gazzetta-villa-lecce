import { useEffect, useMemo, useState } from 'react';
import { Alert, Badge, Button, Card, Col, Form, Row, Spinner } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { api } from '../api/client';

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

function mediaCounts(row) {
  const photos = parseArrayField(row.gallery_urls);
  const videos = [
    row.video_url,
    ...parseArrayField(row.video_urls),
  ].filter(Boolean);
  return {
    photos: photos.length,
    videos: [...new Set(videos)].length,
  };
}

export default function ArchivePage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');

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
    const list = rows.filter((r) => r.type === 'evento' && r.slug !== 'video-sidebar-home');
    const needle = q.trim().toLowerCase();
    if (!needle) return list;
    return list.filter(
      (r) =>
        String(r.title || '')
          .toLowerCase()
          .includes(needle) ||
        String(r.slug || '')
          .toLowerCase()
          .includes(needle)
    );
  }, [rows, q]);

  if (loading) return <Spinner animation="border" />;

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h1 className="h3 mb-1">Archivio · Foto e Video</h1>
          <p className="text-muted mb-0">
            Gestisci le sezioni dell’Archivio pubblico: carica foto delle serate, video e crea nuove
            sezioni evento se mancano.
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

      {error && <Alert variant="danger">{error}</Alert>}

      <Form.Control
        className="mb-3"
        placeholder="Cerca sezione / evento…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />

      {!events.length ? (
        <Alert variant="light" className="border">
          Nessuna sezione evento trovata.{' '}
          <Link to="/articoli/nuovo?sezione=archivio">Crea la prima sezione Archivio</Link>.
        </Alert>
      ) : (
        <Row className="g-3">
          {events.map((ev) => {
            const counts = mediaCounts(ev);
            return (
              <Col key={ev.id} md={6} xl={4}>
                <Card className="h-100 shadow-sm">
                  {ev.cover_url ? (
                    <Card.Img
                      variant="top"
                      src={ev.cover_url}
                      alt={ev.title}
                      style={{ height: 160, objectFit: 'cover' }}
                    />
                  ) : (
                    <div
                      className="bg-light d-flex align-items-center justify-content-center text-muted"
                      style={{ height: 160 }}
                    >
                      Nessuna locandina
                    </div>
                  )}
                  <Card.Body>
                    <div className="d-flex flex-wrap gap-1 mb-2">
                      <Badge bg={ev.status === 'published' ? 'success' : 'secondary'}>
                        {ev.status}
                      </Badge>
                      <Badge bg="dark">{counts.photos} foto</Badge>
                      <Badge bg="dark">{counts.videos} video</Badge>
                    </div>
                    <Card.Title className="h6">{ev.title}</Card.Title>
                    <Card.Text className="small text-muted mb-3">/{ev.slug}</Card.Text>
                    <div className="d-flex flex-wrap gap-2">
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
