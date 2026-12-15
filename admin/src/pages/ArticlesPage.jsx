import { useEffect, useState } from 'react';
import { Badge, Button, Spinner, Table } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { api } from '../api/client';

const TYPE_LABELS = {
  notizia: 'Comunicato',
  evento: 'Evento',
  avviso: 'Avviso',
  sponsorizzato: 'Sponsorizzato',
};

export default function ArticlesPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [publishingId, setPublishingId] = useState('');
  const [filterType, setFilterType] = useState('tutti');

  const load = () =>
    api
      .get('/api/articles/admin/all')
      .then(setRows)
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
  }, []);

  const publishNow = async (id) => {
    setPublishingId(id);
    try {
      await api.put(`/api/articles/${id}`, { status: 'published' });
      await load();
    } finally {
      setPublishingId('');
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Eliminare questo contenuto?')) return;
    await api.del(`/api/articles/${id}`);
    load();
  };

  if (loading) return <Spinner animation="border" />;

  const visibleRows = rows
    .filter((r) => r.slug !== 'video-sidebar-home')
    .filter((r) => (filterType === 'tutti' ? true : r.type === filterType));

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h1 className="h3 mb-0">Articoli, Eventi & Avvisi</h1>
        <div className="d-flex flex-wrap gap-2">
          <Button as={Link} to="/articoli/nuovo?tipo=avviso" variant="warning">
            + Nuovo avviso
          </Button>
          <Button as={Link} to="/articoli/nuovo">
            + Nuovo articolo / evento
          </Button>
        </div>
      </div>

      <div className="d-flex flex-wrap gap-2 mb-3">
        {[
          { id: 'tutti', label: 'Tutti' },
          { id: 'avviso', label: 'Solo Avvisi' },
          { id: 'notizia', label: 'Comunicati / Notizie' },
          { id: 'evento', label: 'Eventi' },
        ].map((tab) => (
          <Button
            key={tab.id}
            size="sm"
            variant={filterType === tab.id ? 'dark' : 'outline-secondary'}
            onClick={() => setFilterType(tab.id)}
          >
            {tab.label}
          </Button>
        ))}
      </div>

      <Table responsive hover className="bg-white align-middle">
        <thead>
          <tr>
            <th>Titolo</th>
            <th>Tipo</th>
            <th>Stato</th>
            <th className="text-end">Azioni</th>
          </tr>
        </thead>
        <tbody>
          {visibleRows.map((r) => (
            <tr key={r.id}>
              <td>
                <Link to={`/articoli/${r.id}`}>{r.title}</Link>
                {r.is_sponsored && (
                  <Badge bg="warning" text="dark" className="ms-2">
                    Sponsor
                  </Badge>
                )}
              </td>
              <td>
                <Badge bg={r.type === 'avviso' ? 'danger' : 'secondary'}>
                  {TYPE_LABELS[r.type] || r.type}
                </Badge>
              </td>
              <td>
                {r.status === 'published' ? (
                  <Badge bg="success">Pubblicato</Badge>
                ) : r.status === 'draft' ? (
                  <Badge bg="warning" text="dark">
                    Bozza (non visibile)
                  </Badge>
                ) : (
                  <Badge bg="secondary">Archiviato</Badge>
                )}
              </td>
              <td className="text-end">
                <div className="d-inline-flex gap-2">
                  {r.status !== 'published' && (
                    <Button
                      size="sm"
                      variant="success"
                      disabled={publishingId === r.id}
                      onClick={() => publishNow(r.id)}
                    >
                      {publishingId === r.id ? 'Pubblicazione…' : 'Pubblica'}
                    </Button>
                  )}
                  <Button size="sm" variant="outline-danger" onClick={() => remove(r.id)}>
                    Elimina
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    </>
  );
}
