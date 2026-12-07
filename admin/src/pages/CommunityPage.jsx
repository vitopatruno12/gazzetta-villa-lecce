import { useEffect, useState } from 'react';
import { Badge, Button, Card, Nav, Spinner, Table } from 'react-bootstrap';
import { api } from '../api/client';

export default function CommunityPage() {
  const [tab, setTab] = useState('recensioni');
  const [reviews, setReviews] = useState([]);
  const [collabs, setCollabs] = useState([]);
  const [loading, setLoading] = useState(true);

  async function loadAll() {
    setLoading(true);
    try {
      const [revList, colList] = await Promise.all([
        api.get('/api/reviews/admin'),
        api.get('/api/collaborations'),
      ]);
      setReviews(Array.isArray(revList) ? revList : []);
      setCollabs(Array.isArray(colList) ? colList : []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function toggleReviewStatus(rev) {
    const nextStatus = rev.status === 'approved' ? 'hidden' : 'approved';
    await api.patch(`/api/reviews/${rev.id}`, { status: nextStatus });
    loadAll();
  }

  async function deleteReview(id) {
    if (!window.confirm('Eliminare definitivamente questa recensione?')) return;
    await api.del(`/api/reviews/${id}`);
    loadAll();
  }

  async function markCollab(item, status) {
    await api.patch(`/api/collaborations/${item.id}`, { status });
    loadAll();
  }

  async function deleteCollab(id) {
    if (!window.confirm('Eliminare questa richiesta di collaborazione?')) return;
    await api.del(`/api/collaborations/${id}`);
    loadAll();
  }

  return (
    <div className="py-3">
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-3">
        <h2 className="h4 mb-0">Recensioni Eventi & Collaborazioni</h2>
        <Button size="sm" variant="outline-secondary" onClick={loadAll}>
          Aggiorna
        </Button>
      </div>

      <Nav variant="tabs" className="mb-3">
        <Nav.Item>
          <Nav.Link active={tab === 'recensioni'} onClick={() => setTab('recensioni')}>
            Recensioni eventi ({reviews.length})
          </Nav.Link>
        </Nav.Item>
        <Nav.Item>
          <Nav.Link active={tab === 'collaborazioni'} onClick={() => setTab('collaborazioni')}>
            Richieste collaborazione ({collabs.length})
          </Nav.Link>
        </Nav.Item>
      </Nav>

      {loading ? (
        <div className="py-4 text-center">
          <Spinner animation="border" />
        </div>
      ) : tab === 'recensioni' ? (
        <Card>
          <Card.Body className="p-0">
            {reviews.length === 0 ? (
              <p className="text-muted p-4 mb-0">Nessuna recensione presente.</p>
            ) : (
              <Table responsive hover className="mb-0 align-middle">
                <thead>
                  <tr>
                    <th>Data</th>
                    <th>Evento</th>
                    <th>Autore</th>
                    <th>Voto</th>
                    <th>Commento</th>
                    <th>Stato</th>
                    <th className="text-end">Azioni</th>
                  </tr>
                </thead>
                <tbody>
                  {reviews.map((r) => (
                    <tr key={r.id}>
                      <td className="small text-nowrap">
                        {new Date(r.created_at).toLocaleDateString('it-IT')}
                      </td>
                      <td className="small fw-semibold">{r.event_title || r.article_slug}</td>
                      <td>
                        <div className="fw-semibold">{r.author_name}</div>
                        {r.author_email && <div className="small text-muted">{r.author_email}</div>}
                      </td>
                      <td className="fw-bold text-warning text-nowrap">{'★'.repeat(r.rating)}</td>
                      <td style={{ maxWidth: 340 }}>
                        {r.title && <div className="fw-bold small">{r.title}</div>}
                        <div className="small">{r.comment}</div>
                      </td>
                      <td>
                        <Badge bg={r.status === 'approved' ? 'success' : 'secondary'}>
                          {r.status === 'approved' ? 'Visibile' : 'Nascosta'}
                        </Badge>
                      </td>
                      <td className="text-end text-nowrap">
                        <Button
                          size="sm"
                          variant="outline-primary"
                          className="me-1"
                          onClick={() => toggleReviewStatus(r)}
                        >
                          {r.status === 'approved' ? 'Nascondi' : 'Approva'}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline-danger"
                          onClick={() => deleteReview(r.id)}
                        >
                          Elimina
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </Card.Body>
        </Card>
      ) : (
        <Card>
          <Card.Body className="p-0">
            {collabs.length === 0 ? (
              <p className="text-muted p-4 mb-0">Nessuna richiesta di collaborazione ricevuta.</p>
            ) : (
              <Table responsive hover className="mb-0 align-middle">
                <thead>
                  <tr>
                    <th>Data</th>
                    <th>Ambito</th>
                    <th>Contatto</th>
                    <th>Proposta</th>
                    <th>Stato</th>
                    <th className="text-end">Azioni</th>
                  </tr>
                </thead>
                <tbody>
                  {collabs.map((c) => (
                    <tr key={c.id}>
                      <td className="small text-nowrap">
                        {new Date(c.created_at).toLocaleDateString('it-IT')}
                      </td>
                      <td className="small fw-semibold">{c.category}</td>
                      <td>
                        <div className="fw-semibold">{c.full_name}</div>
                        {c.organization && <div className="small text-muted">{c.organization}</div>}
                        <div className="small">
                          <a href={`mailto:${c.email}`}>{c.email}</a>
                          {c.phone ? ` · ${c.phone}` : ''}
                        </div>
                      </td>
                      <td style={{ maxWidth: 360 }} className="small">
                        {c.message}
                      </td>
                      <td>
                        <Badge
                          bg={
                            c.status === 'new'
                              ? 'danger'
                              : c.status === 'read'
                                ? 'success'
                                : 'secondary'
                          }
                        >
                          {c.status === 'new'
                            ? 'Nuova'
                            : c.status === 'read'
                              ? 'Letta'
                              : 'Archiviata'}
                        </Badge>
                      </td>
                      <td className="text-end text-nowrap">
                        {c.status !== 'read' && (
                          <Button
                            size="sm"
                            variant="outline-success"
                            className="me-1"
                            onClick={() => markCollab(c, 'read')}
                          >
                            Segna letta
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline-danger"
                          onClick={() => deleteCollab(c.id)}
                        >
                          Elimina
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </Card.Body>
        </Card>
      )}
    </div>
  );
}
