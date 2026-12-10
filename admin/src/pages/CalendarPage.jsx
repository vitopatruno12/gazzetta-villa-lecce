import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Button,
  Col,
  Form,
  Modal,
  Row,
  Spinner,
  Table,
} from 'react-bootstrap';
import { api } from '../api/client';

const CATEGORIES = [
  { id: 'presepe-contemporaneo', label: 'Presepe Contemporaneo' },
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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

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
    ])
      .then(([cals, arts]) => {
        setCalendars(Array.isArray(cals) ? cals : []);
        setArticles(
          (Array.isArray(arts) ? arts : []).filter(
            (a) => a.type === 'evento' && a.slug !== 'video-sidebar-home'
          )
        );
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

  if (loading && !calendars.length) return <Spinner animation="border" />;

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
        <div>
          <h1 className="h3 mb-1">Calendario Appuntamenti</h1>
          <p className="text-muted mb-0">
            Aggiungi, modifica o elimina periodi e date del calendario pubblico in Appuntamenti
            (`/sezione/evento`).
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
                  <td colSpan={5} className="text-muted">
                    Nessun appuntamento in questo periodo.
                  </td>
                </tr>
              )}
            </tbody>
          </Table>
        </div>
      ))}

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
                  <Form.Label>Locandina (URL)</Form.Label>
                  <Form.Control
                    value={entryForm.poster}
                    onChange={(e) => setEntryForm((f) => ({ ...f, poster: e.target.value }))}
                    placeholder="/eventi/.../locandina.jpg"
                  />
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
