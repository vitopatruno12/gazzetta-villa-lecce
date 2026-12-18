import { useEffect, useState } from 'react';
import { Container, Spinner } from 'react-bootstrap';
import { Navigate, useNavigate } from 'react-router-dom';
import { apiAuthDelete, apiAuthGet } from '../api/client';
import { clientToken, useClientAuth } from '../auth/ClientAuth';
import SeoHead from '../components/SeoHead';

const FIELDS = [
  ['first_name', 'Nome'],
  ['last_name', 'Cognome'],
  ['company_name', 'Ragione sociale'],
  ['vat_number', 'Partita IVA'],
  ['city', 'Città'],
  ['address', 'Indirizzo'],
  ['email', 'Email'],
  ['communication', 'Comunicazione inviata'],
];

export default function ProfilePage() {
  const { user, logout } = useClientAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(user);
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const token = clientToken();
    if (!token) return;
    apiAuthGet('/api/auth/me', token)
      .then(setProfile)
      .catch(() => setError('Non riesco a leggere il profilo.'));
  }, []);

  if (!user || user.role !== 'cliente') return <Navigate to="/accedi" replace />;

  function onLogout() {
    logout();
    navigate('/');
  }

  async function onDeleteAccount() {
    const token = clientToken();
    if (!token) return;
    setDeleting(true);
    setError('');
    try {
      await apiAuthDelete('/api/auth/me', token);
      logout();
      navigate('/elimina-account?completato=1');
    } catch (err) {
      setError(err.message || 'Errore durante l’eliminazione dell’account.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Container className="py-4">
      <SeoHead title="Il tuo profilo" noindex />
      <div className="info-page">
        <div className="section-kicker">Cliente</div>
        <h1 className="page-title">Il tuo profilo</h1>
        <p className="social-lead">
          {profile?.first_name} {profile?.last_name}
        </p>
        {error && <p className="paper-form-error">{error}</p>}
        {profile ? (
          <dl className="profile-sheet">
            {FIELDS.map(([key, label]) => (
              <div key={key}>
                <dt>{label}</dt>
                <dd>{profile[key] || '—'}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <Spinner animation="border" />
        )}

        <div className="d-flex flex-wrap gap-3 align-items-center mt-3">
          <button className="paper-button" type="button" onClick={onLogout} disabled={deleting}>
            Esci
          </button>
        </div>

        <hr className="my-4" />

        <section aria-label="Cancellazione account e dati personali">
          <div className="section-kicker text-danger">Privacy &amp; Dati Personali</div>
          <h2 className="h5 fw-bold mt-1">Eliminazione dell’account</h2>
          <p className="text-muted small mb-3">
            Puoi eliminare in qualsiasi momento il tuo account Area Cliente e cancellare
            definitivamente i dati personali associati al profilo.
          </p>

          {!confirmDelete ? (
            <button
              type="button"
              className="btn btn-outline-danger btn-sm fw-bold text-uppercase"
              onClick={() => setConfirmDelete(true)}
            >
              Elimina il mio account
            </button>
          ) : (
            <div className="p-3 border border-danger bg-light rounded">
              <p className="mb-3 small fw-semibold">
                Confermi l’eliminazione definitiva e immediata dell’account{' '}
                <strong>{profile?.email || user.email}</strong>? L’operazione è irreversibile.
              </p>
              <div className="d-flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn btn-outline-dark btn-sm"
                  disabled={deleting}
                  onClick={() => setConfirmDelete(false)}
                >
                  Annulla
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-sm fw-bold"
                  disabled={deleting}
                  onClick={onDeleteAccount}
                >
                  {deleting ? 'Eliminazione in corso…' : 'Conferma eliminazione definitiva'}
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </Container>
  );
}
