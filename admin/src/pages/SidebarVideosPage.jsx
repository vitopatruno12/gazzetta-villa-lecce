import { useEffect, useState } from 'react';
import { Alert, Button, Spinner } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api/client';

export const SIDEBAR_VIDEOS_SLUG = 'video-sidebar-home';

export default function SidebarVideosPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [row, setRow] = useState(null);
  const [creating, setCreating] = useState(false);

  const load = () =>
    api
      .get('/api/articles/admin/all')
      .then((rows) => {
        const found = (Array.isArray(rows) ? rows : []).find((r) => r.slug === SIDEBAR_VIDEOS_SLUG);
        setRow(found || null);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
  }, []);

  async function createSection() {
    setCreating(true);
    setError('');
    try {
      const created = await api.post('/api/articles', {
        slug: SIDEBAR_VIDEOS_SLUG,
        title: 'Video sidebar Home',
        subtitle: 'Video in evidenza nella colonna destra della Home',
        body: 'Sezione tecnica per i video della sidebar Home. Gestisci solo foto/video da questa scheda.',
        type: 'evento',
        status: 'published',
        location: 'Villa Comunale di Lecce',
        cover_url: '',
        video_url: '',
        gallery_urls: [],
        video_urls: [],
      });
      navigate(`/articoli/${created.id}?sezione=archivio`);
    } catch (e) {
      // Se esiste già (conflitto slug), ricarica e apri la scheda
      try {
        const rows = await api.get('/api/articles/admin/all');
        const found = (Array.isArray(rows) ? rows : []).find((r) => r.slug === SIDEBAR_VIDEOS_SLUG);
        if (found?.id) {
          navigate(`/articoli/${found.id}?sezione=archivio`);
          return;
        }
        setError(e.message || 'Impossibile creare la sezione.');
      } catch {
        setError(e.message);
      }
    } finally {
      setCreating(false);
    }
  }

  if (loading) return <Spinner animation="border" />;

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h1 className="h3 mb-1">Video sidebar Home</h1>
          <p className="text-muted mb-0">
            Crea e gestisci i video che appaiono nella colonna destra della Home. Se la sezione non
            esiste, creala qui e poi carica i video.
          </p>
        </div>
        <Button as={Link} to="/archivio" variant="outline-secondary" size="sm">
          ← Archivio
        </Button>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      {row ? (
        <Alert variant="success" className="d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div>
            <strong>Sezione attiva:</strong> {row.title}
            <div className="small text-muted">/{row.slug}</div>
          </div>
          <Button as={Link} to={`/articoli/${row.id}?sezione=archivio`} variant="dark">
            Gestisci video sidebar
          </Button>
        </Alert>
      ) : (
        <Alert variant="warning">
          <p className="mb-2">
            La sezione <strong>Video sidebar Home</strong> non esiste ancora.
          </p>
          <Button variant="dark" disabled={creating} onClick={createSection}>
            {creating ? 'Creazione…' : '+ Crea sezione video sidebar'}
          </Button>
        </Alert>
      )}

      <p className="text-muted small mt-3 mb-0">
        Dopo il caricamento dei video, premi sempre <strong>Salva</strong>. I video di questa sezione
        non compaiono come album nell’Archivio pubblico: servono solo per la sidebar della Home.
      </p>
    </>
  );
}
