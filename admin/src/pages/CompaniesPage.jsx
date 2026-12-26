import { useEffect, useState } from 'react';
import { Alert, Button, Form, Spinner, Table } from 'react-bootstrap';
import { api, uploadFile } from '../api/client';

const EMPTY_FORM = {
  name: '',
  city: 'Lecce',
  website: '',
  email: '',
  logo_url: '',
  active: true,
};

export default function CompaniesPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const load = () =>
    api
      .get('/api/companies/admin/all')
      .then(setRows)
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const onUploadLogo = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const res = await uploadFile(file);
      if (!res?.url) throw new Error('Upload completato ma senza URL');
      setForm((f) => ({ ...f, logo_url: res.url }));
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (!form.name.trim()) {
      setError('Inserisci il nome del partner');
      return;
    }
    if (!form.logo_url.trim()) {
      setError('Carica il logo: senza logo il partner non compare in sidebar e pubblicità');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        city: form.city.trim() || 'Lecce',
        website: form.website.trim(),
        email: form.email.trim(),
        logo_url: form.logo_url.trim(),
        active: Boolean(form.active),
      };
      if (editingId) {
        await api.put(`/api/companies/${editingId}`, payload);
        setNotice('Partner aggiornato. Logo visibile in Partner, Pubblicità e sidebar.');
      } else {
        await api.post('/api/companies', payload);
        setNotice('Partner aggiunto. Logo visibile in Partner, Pubblicità e sidebar.');
      }
      resetForm();
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const onEdit = (company) => {
    setEditingId(company.id);
    setForm({
      name: company.name || '',
      city: company.city || '',
      website: company.website || '',
      email: company.email || '',
      logo_url: company.logo_url || '',
      active: company.active !== false,
    });
    setNotice('');
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const onToggleActive = async (company) => {
    setError('');
    try {
      await api.put(`/api/companies/${company.id}`, { active: !company.active });
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const onDelete = async (company) => {
    const ok = window.confirm(`Eliminare «${company.name}» da partner e pubblicità?`);
    if (!ok) return;
    setError('');
    try {
      await api.del(`/api/companies/${company.id}`);
      if (editingId === company.id) resetForm();
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <Spinner animation="border" />;

  const partners = rows.filter((r) => r.logo_url);
  const others = rows.filter((r) => !r.logo_url);

  return (
    <>
      <h1 className="h3 mb-2">Partner</h1>
      <p className="text-muted mb-3">
        Aggiungi un partner con il logo: compare nella pagina Partner, nella riga Pubblicità in home,
        nella griglia Partner della Villa in sidebar e nel banner pubblicitario della sidebar.
      </p>
      {error && <Alert variant="danger">{error}</Alert>}
      {notice && <Alert variant="success">{notice}</Alert>}

      <Form onSubmit={onSubmit} className="bg-white p-3 rounded shadow-sm mb-4">
        <h2 className="h6 mb-3">{editingId ? 'Modifica partner' : 'Nuovo partner'}</h2>
        <div className="row g-2">
          <div className="col-md-4">
            <Form.Label>Nome</Form.Label>
            <Form.Control
              placeholder="Es. BPPB · Banca Popolare"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </div>
          <div className="col-md-3">
            <Form.Label>Città</Form.Label>
            <Form.Control
              placeholder="Lecce"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
            />
          </div>
          <div className="col-md-5">
            <Form.Label>Sito web</Form.Label>
            <Form.Control
              placeholder="https://..."
              value={form.website}
              onChange={(e) => setForm({ ...form, website: e.target.value })}
            />
          </div>
          <div className="col-md-4">
            <Form.Label>Email</Form.Label>
            <Form.Control
              placeholder="info@..."
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div className="col-md-5">
            <Form.Label>Logo</Form.Label>
            <div className="d-flex gap-2">
              <Form.Control
                placeholder="/uploads/... oppure /pubblicita/..."
                value={form.logo_url}
                onChange={(e) => setForm({ ...form, logo_url: e.target.value })}
              />
              <Form.Label className="btn btn-outline-secondary mb-0 text-nowrap">
                {uploading ? 'Carico…' : 'Carica logo'}
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={onUploadLogo}
                  disabled={uploading}
                />
              </Form.Label>
            </div>
          </div>
          <div className="col-md-3 d-flex align-items-end">
            <Form.Check
              type="switch"
              id="partner-active"
              label="Visibile sul sito"
              checked={form.active}
              onChange={(e) => setForm({ ...form, active: e.target.checked })}
            />
          </div>
        </div>
        {form.logo_url && (
          <div className="mt-3 p-2 border rounded bg-light d-inline-block">
            <img
              src={form.logo_url}
              alt="Anteprima logo"
              style={{ maxHeight: 72, maxWidth: 220, objectFit: 'contain' }}
            />
          </div>
        )}
        <div className="mt-3 d-flex gap-2">
          <Button type="submit" disabled={saving || uploading}>
            {saving ? 'Salvataggio…' : editingId ? 'Salva modifiche' : 'Aggiungi partner'}
          </Button>
          {editingId && (
            <Button type="button" variant="outline-secondary" onClick={resetForm}>
              Annulla
            </Button>
          )}
        </div>
      </Form>

      <h2 className="h5">Partner pubblicati ({partners.length})</h2>
      <Table responsive hover className="bg-white mb-4">
        <thead>
          <tr>
            <th>Logo</th>
            <th>Nome</th>
            <th>Città</th>
            <th>Sito</th>
            <th>Visibile</th>
            <th style={{ width: '16rem' }} />
          </tr>
        </thead>
        <tbody>
          {partners.map((r) => (
            <tr key={r.id}>
              <td>
                <img
                  src={r.logo_url}
                  alt=""
                  style={{ height: 40, maxWidth: 90, objectFit: 'contain' }}
                />
              </td>
              <td>{r.name}</td>
              <td>{r.city}</td>
              <td className="small">{r.website || '—'}</td>
              <td>{r.active ? 'Sì' : 'No'}</td>
              <td className="text-end">
                <Button variant="outline-dark" size="sm" className="me-1" onClick={() => onEdit(r)}>
                  Modifica
                </Button>
                <Button
                  variant="outline-secondary"
                  size="sm"
                  className="me-1"
                  onClick={() => onToggleActive(r)}
                >
                  {r.active ? 'Nascondi' : 'Mostra'}
                </Button>
                <Button variant="outline-danger" size="sm" onClick={() => onDelete(r)}>
                  Elimina
                </Button>
              </td>
            </tr>
          ))}
          {!partners.length && (
            <tr>
              <td colSpan={6} className="text-muted">
                Nessun partner con logo.
              </td>
            </tr>
          )}
        </tbody>
      </Table>

      {others.length > 0 && (
        <>
          <h2 className="h6 text-muted">Altre aziende senza logo</h2>
          <Table responsive hover size="sm" className="bg-white">
            <tbody>
              {others.map((r) => (
                <tr key={r.id}>
                  <td>{r.name}</td>
                  <td className="text-end">
                    <Button variant="outline-dark" size="sm" className="me-1" onClick={() => onEdit(r)}>
                      Aggiungi logo
                    </Button>
                    <Button variant="outline-danger" size="sm" onClick={() => onDelete(r)}>
                      Elimina
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </>
      )}
    </>
  );
}
