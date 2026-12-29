import { useEffect, useState } from 'react';
import { Container, Spinner } from 'react-bootstrap';
import { Link, Navigate, useNavigate } from 'react-router-dom';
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
      navigate('/eliminazione-account?completato=1');
    } catch (err) {
      setError(err.message || 'Errore durante l’eliminazione dell’account.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Container className="py-4">
      <SeoHead title="Pagina Personale – Il tuo profilo" noindex />
      <div className="info-page">
        <div className="section-kicker">Area Cliente · Pagina Personale</div>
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
            Esci dalla sessione
          </button>
        </div>

        <hr className="my-4" />

        {/* Sezione dedicata "Eliminazione account" visibile subito dopo Registrazione e dopo Login */}
        <section
          id="eliminazione-account"
          aria-label="Eliminazione account e gestione dati personali"
          className="p-3 p-md-4 border rounded bg-light"
        >
          <div className="section-kicker text-danger">Privacy &amp; Gestione Dati GDPR</div>
          <h2 className="h4 fw-bold mt-1 mb-2">Eliminazione account</h2>
          <p className="text-muted small mb-3">
            Da questa sezione della tua pagina personale puoi richiedere ed eseguire in qualsiasi
            momento la cancellazione definitiva del tuo account registrato su{' '}
            <strong>villacomunalelecce.it</strong> e sull’app{' '}
            <strong>«La Villa Comunale»</strong>.
          </p>

          <div className="row g-3 mb-3">
            <div className="col-md-6">
              <div className="p-3 border bg-white rounded h-100">
                <h3 className="h6 fw-bold mb-1">Come richiedere la cancellazione</h3>
                <p className="small text-muted mb-0">
                  Clicca su <strong>«Elimina il mio account»</strong> qui sotto e conferma per
                  cancellarlo istantaneamente, oppure usa la pagina pubblica{' '}
                  <Link to="/eliminazione-account">villacomunalelecce.it/eliminazione-account</Link>{' '}
                  o scrivi a{' '}
                  <a href="mailto:info@villacomunalelecce.it">info@villacomunalelecce.it</a>.
                </p>
              </div>
            </div>

            <div className="col-md-6">
              <div className="p-3 border bg-white rounded h-100">
                <h3 className="h6 fw-bold mb-1">Quali dati vengono eliminati</h3>
                <p className="small text-muted mb-0">
                  Vengono cancellati subito dal database attivo: email, password cifrata, nome,
                  cognome, ragione sociale, P.IVA, città, indirizzo, comunicazione di registrazione,
                  richieste di collaborazione e recensioni associate alla tua email.
                </p>
              </div>
            </div>

            <div className="col-md-6">
              <div className="p-3 border bg-white rounded h-100">
                <h3 className="h6 fw-bold mb-1">
                  Quali dati vengono conservati e per quanto tempo
                </h3>
                <p className="small text-muted mb-0">
                  Nel database attivo non resta alcun dato del profilo (<strong>0 giorni</strong>).
                  Eventuali backup tecnici cifrati si sovrascrivono entro <strong>30 giorni</strong>{' '}
                  e i log di sicurezza entro <strong>90 giorni</strong>. Eventuali documenti
                  contabili/fiscali obbligatori sono conservati solo se previsti per legge (fino a{' '}
                  <strong>10 anni</strong>, art. 2220 c.c.).
                </p>
              </div>
            </div>

            <div className="col-md-6">
              <div className="p-3 border bg-white rounded h-100">
                <h3 className="h6 fw-bold mb-1">Come contattare l’assistenza</h3>
                <p className="small text-muted mb-0">
                  Per supporto o richieste manuali scrivi a{' '}
                  <a
                    href="mailto:info@villacomunalelecce.it?subject=Assistenza%20Eliminazione%20Account"
                    className="fw-bold"
                  >
                    info@villacomunalelecce.it
                  </a>{' '}
                  (Titolare: <strong>Andiamo S.r.l.s.</strong> – Lecce, risposta entro 48h ed
                  evasione entro 7 giorni lavorativi) o visita la pagina{' '}
                  <Link to="/contatti">Contatti</Link>.
                </p>
              </div>
            </div>
          </div>

          {!confirmDelete ? (
            <div className="d-flex flex-wrap gap-2 align-items-center">
              <button
                type="button"
                className="btn btn-danger btn-sm fw-bold text-uppercase"
                onClick={() => setConfirmDelete(true)}
              >
                Elimina il mio account
              </button>
              <Link to="/eliminazione-account" className="btn btn-outline-dark btn-sm">
                Informativa completa sull’eliminazione account →
              </Link>
            </div>
          ) : (
            <div className="p-3 border border-danger bg-white rounded">
              <p className="mb-3 small fw-semibold">
                Confermi l’eliminazione definitiva e immediata dell’account{' '}
                <strong>{profile?.email || user.email}</strong>? Tutti i dati del profilo verranno
                rimossi e l’operazione è irreversibile.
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
