import { useState } from 'react';
import { Col, Container, Row } from 'react-bootstrap';
import { Link, useSearchParams } from 'react-router-dom';
import { apiAuthDelete, apiPost } from '../api/client';
import { clientToken, useClientAuth } from '../auth/ClientAuth';
import PageAside from '../components/PageAside';
import SeoHead from '../components/SeoHead';

export default function DeleteAccountPage() {
  const { user, logout } = useClientAuth();
  const [searchParams] = useSearchParams();
  const alreadyCompleted = searchParams.get('completato') === '1';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [doneMessage, setDoneMessage] = useState(
    alreadyCompleted
      ? 'Il tuo account e i dati personali associati sono stati eliminati definitivamente.'
      : ''
  );

  async function handleDeleteLoggedUser() {
    const token = clientToken();
    if (!token) return;
    setPending(true);
    setError('');
    try {
      const res = await apiAuthDelete('/api/auth/me', token);
      logout();
      setDoneMessage(
        res?.message ||
          'Il tuo account e i dati personali associati sono stati eliminati definitivamente.'
      );
    } catch (err) {
      setError(err.message || 'Impossibile completare l’eliminazione dell’account.');
    } finally {
      setPending(false);
    }
  }

  async function handleSubmitWebDeletion(e) {
    e.preventDefault();
    if (!confirmed) {
      setError('Spunta la casella di conferma per procedere con l’eliminazione definitiva.');
      return;
    }
    setPending(true);
    setError('');
    try {
      const res = await apiPost('/api/auth/delete-account', {
        email: email.trim(),
        password,
      });
      if (user) logout();
      setEmail('');
      setPassword('');
      setConfirmed(false);
      setDoneMessage(
        res?.message ||
          'Il tuo account e i dati personali associati sono stati eliminati definitivamente.'
      );
    } catch (err) {
      setError(err.message || 'Credenziali non valide o account già eliminato.');
    } finally {
      setPending(false);
    }
  }

  return (
    <Container className="py-4 sheet-section">
      <SeoHead
        title="Eliminazione Account e Dati Personali – App e Sito La Villa Comunale di Lecce"
        description="Procedura immediata per eliminare il proprio account Area Cliente e i dati personali associati dall’app mobile La Villa Comunale (it.villacomunalelecce.app) e dal sito villacomunalelecce.it, gestiti da Andiamo S.r.l.s."
        canonicalPath="/elimina-account"
      />
      <Row className="g-4 sheet-frame">
        <Col lg={8} className="sheet-main">
          <div className="info-page">
            <div className="section-kicker">
              Privacy &amp; Sicurezza Dati · App «La Villa Comunale» &amp; Sito Web
            </div>
            <h1 className="page-title">Eliminazione dell’Account e dei Dati Personali</h1>
            <p className="social-lead">
              Pagina ufficiale per la cancellazione immediata dell’account registrato sull’app mobile{' '}
              <strong>«La Villa Comunale»</strong> (<code>it.villacomunalelecce.app</code>) e sul
              portale <strong>villacomunalelecce.it</strong>, gestiti da{' '}
              <strong>Andiamo S.r.l.s.</strong>
            </p>

            {doneMessage ? (
              <div className="p-4 border border-success bg-light rounded my-4">
                <div className="fw-bold text-success text-uppercase small mb-1">
                  Operazione completata
                </div>
                <p className="mb-3">{doneMessage}</p>
                <Link to="/" className="paper-button text-decoration-none">
                  Torna alla Home
                </Link>
              </div>
            ) : user && user.role === 'cliente' ? (
              <div className="p-4 border border-danger bg-light rounded my-4">
                <div className="section-kicker text-danger mb-1">Sessione attiva rilevata</div>
                <h2 className="h5 fw-bold">
                  Elimina subito il tuo account ({user.email})
                </h2>
                <p className="small text-muted mb-3">
                  Sei attualmente autenticato. Cliccando il pulsante qui sotto il tuo account e i
                  dati personali associati verranno rimossi immediatamente e in modo definitivo.
                </p>
                {error && <p className="paper-form-error">{error}</p>}
                <button
                  type="button"
                  className="btn btn-danger fw-bold"
                  disabled={pending}
                  onClick={handleDeleteLoggedUser}
                >
                  {pending
                    ? 'Eliminazione in corso…'
                    : 'Elimina definitivamente il mio account adesso'}
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleSubmitWebDeletion}
                className="paper-form p-3 p-md-4 border bg-white my-4"
              >
                <h2 className="h5 fw-bold mb-2">
                  Elimina il tuo account direttamente dal Web (senza aprire l’app)
                </h2>
                <p className="small text-muted mb-3">
                  Inserisci l’indirizzo email e la password del tuo profilo{' '}
                  <strong>Area Cliente</strong> per cancellare subito il tuo account e i dati
                  associati dal nostro database.
                </p>

                <label htmlFor="del-email">Email dell’account *</label>
                <input
                  id="del-email"
                  type="email"
                  required
                  autoComplete="email"
                  className="form-control"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nome@azienda.it"
                />

                <label htmlFor="del-password">Password *</label>
                <input
                  id="del-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  className="form-control"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                />

                <div className="form-check mb-3">
                  <input
                    id="del-confirm"
                    type="checkbox"
                    className="form-check-input"
                    checked={confirmed}
                    onChange={(e) => setConfirmed(e.target.checked)}
                  />
                  <label className="form-check-label small" htmlFor="del-confirm">
                    Confermo di voler eliminare in modo definitivo e irreversibile il mio account e
                    i dati personali associati.
                  </label>
                </div>

                {error && <p className="paper-form-error">{error}</p>}

                <button type="submit" className="btn btn-danger fw-bold" disabled={pending}>
                  {pending ? 'Eliminazione in corso…' : 'Elimina definitivamente l’account'}
                </button>
              </form>
            )}

            <section className="mt-4">
              <h2 className="h5 fw-bold">Come eliminare l’account direttamente dall’App Mobile</h2>
              <ol className="small text-muted ps-3">
                <li className="mb-1">
                  Apri l’app <strong>«La Villa Comunale»</strong> su iOS o Android.
                </li>
                <li className="mb-1">
                  Tocca il menu <strong>☰</strong> in alto a sinistra e apri{' '}
                  <strong>Area Cliente → Il tuo profilo</strong> (effettuando il login se non sei
                  già connesso).
                </li>
                <li className="mb-1">
                  Scorri fino alla sezione <strong>Privacy &amp; Cancellazione Account</strong>,
                  tocca <strong>«Elimina il mio account»</strong> e conferma con{' '}
                  <strong>«Conferma eliminazione»</strong>.
                </li>
              </ol>
            </section>

            <section className="mt-4">
              <h2 className="h5 fw-bold">Quali dati vengono eliminati e tempi di conservazione</h2>
              <ul className="small text-muted ps-3">
                <li className="mb-1">
                  <strong>Dati cancellati immediatamente:</strong> credenziali di accesso, nome e
                  cognome, ragione sociale, partita IVA, città, indirizzo, email, comunicazioni
                  inviate in fase di registrazione, eventuali richieste di collaborazione e
                  recensioni associate allo stesso indirizzo email.
                </li>
                <li className="mb-1">
                  <strong>Tempi di cancellazione:</strong> la rimozione dal database attivo di
                  produzione avviene <strong>istantaneamente</strong> al momento della conferma.
                </li>
                <li className="mb-1">
                  <strong>Hai smarrito la password?</strong> Se non ricordi la password puoi
                  richiedere la cancellazione manuale scrivendo dall’indirizzo email registrato a{' '}
                  <a href="mailto:info@villacomunalelecce.it">info@villacomunalelecce.it</a>{' '}
                  (Titolare del trattamento: <strong>Andiamo S.r.l.s.</strong>, Lecce — evasione
                  entro massimo 7 giorni lavorativi).
                </li>
              </ul>
            </section>
          </div>
        </Col>
        <Col lg={4} className="sheet-side">
          <PageAside activeTo="/elimina-account" />
        </Col>
      </Row>
    </Container>
  );
}
