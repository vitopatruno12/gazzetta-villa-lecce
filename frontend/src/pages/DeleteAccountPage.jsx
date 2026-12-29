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
      ? 'Il tuo account e tutti i dati personali associati sono stati eliminati definitivamente dal database attivo.'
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
          'Il tuo account e tutti i dati personali associati sono stati eliminati definitivamente.'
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
          'Il tuo account e tutti i dati personali associati sono stati eliminati definitivamente.'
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
        title="Eliminazione Account e Dati Personali – La Villa Comunale di Lecce"
        description="Informazioni ufficiali e procedura immediata per l’eliminazione dell’account Area Cliente sull’app mobile La Villa Comunale (it.villacomunalelecce.app) e sul sito villacomunalelecce.it: modalità di richiesta, dati eliminati, tempi di conservazione e contatti assistenza."
        canonicalPath="/eliminazione-account"
      />
      <Row className="g-4 sheet-frame">
        <Col lg={8} className="sheet-main">
          <div className="info-page">
            <div className="section-kicker">
              Privacy &amp; Sicurezza Dati · App «La Villa Comunale» &amp; Sito Web
            </div>
            <h1 className="page-title">Eliminazione dell’Account e dei Dati Personali</h1>
            <p className="social-lead">
              Pagina ufficiale dedicata alla richiesta e all’esecuzione immediata della cancellazione
              dell’account registrato sull’applicazione mobile{' '}
              <strong>«La Villa Comunale»</strong> (pacchetto Android/iOS{' '}
              <code>it.villacomunalelecce.app</code>) e sul portale{' '}
              <strong>villacomunalelecce.it</strong>, gestiti da <strong>Andiamo S.r.l.s.</strong>
            </p>

            {/* Modulo operativo immediato */}
            {doneMessage ? (
              <div className="p-4 border border-success bg-light rounded my-4">
                <div className="fw-bold text-success text-uppercase small mb-1">
                  Cancellazione completata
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
                  Sei attualmente autenticato con il tuo profilo Area Cliente. Cliccando il pulsante
                  qui sotto il tuo account e i dati personali associati verranno cancellati
                  immediatamente e in modo irreversibile.
                </p>
                {error && <p className="paper-form-error">{error}</p>}
                <div className="d-flex flex-wrap gap-2">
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
                  <Link to="/profilo" className="btn btn-outline-dark btn-sm d-flex align-items-center">
                    Torna alla Pagina Personale
                  </Link>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSubmitWebDeletion}
                className="paper-form p-3 p-md-4 border bg-white my-4"
              >
                <h2 className="h5 fw-bold mb-2">
                  Modulo di cancellazione immediata via Web (anche senza aprire l’app)
                </h2>
                <p className="small text-muted mb-3">
                  Inserisci l’indirizzo email e la password del tuo profilo{' '}
                  <strong>Area Cliente</strong> per eliminare istantaneamente il tuo account e i dati
                  associati dal database di <strong>La Villa Comunale</strong>.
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

            {/* 1. Come richiedere la cancellazione */}
            <section className="mt-4">
              <h2 className="h5 fw-bold">1. Come richiedere la cancellazione dell’account</h2>
              <p className="small text-muted mb-2">
                Puoi richiedere o eseguire autonomamente la cancellazione del tuo account{' '}
                <strong>La Villa Comunale</strong> in qualsiasi momento attraverso una delle seguenti
                modalità gratuite:
              </p>
              <ol className="small text-muted ps-3">
                <li className="mb-2">
                  <strong>Dalla tua Pagina Personale (dopo registrazione o dopo login):</strong>
                  <ul className="mt-1">
                    <li>
                      <strong>Sul Sito Web:</strong> effettua il <Link to="/accedi">Login</Link> (o
                      completa la <Link to="/adesione">Registrazione</Link>) per aprire la tua{' '}
                      <Link to="/profilo">Pagina Personale (/profilo)</Link>, scorri fino alla
                      sezione <strong>«Eliminazione account»</strong> e clicca su{' '}
                      <strong>«Elimina il mio account»</strong> →{' '}
                      <strong>«Conferma eliminazione definitiva»</strong>.
                    </li>
                    <li>
                      <strong>Sull’App Mobile «La Villa Comunale» (Android / iOS):</strong> apri il
                      menu <strong>☰</strong> in alto a sinistra, entra in{' '}
                      <strong>Area Cliente → Il tuo profilo</strong>, scorri fino alla sezione{' '}
                      <strong>«Eliminazione account»</strong> e tocca{' '}
                      <strong>«Elimina il mio account»</strong> →{' '}
                      <strong>«Conferma eliminazione»</strong>.
                    </li>
                  </ul>
                </li>
                <li className="mb-2">
                  <strong>Direttamente da questa pagina Web (senza app installata):</strong>{' '}
                  compilando il modulo qui sopra su{' '}
                  <code>https://villacomunalelecce.it/eliminazione-account</code> con l’email e la
                  password del tuo account.
                </li>
                <li className="mb-1">
                  <strong>Tramite richiesta all’assistenza via email (es. password smarrita):</strong>{' '}
                  se non ricordi la password o preferisci assistenza dedicata, invia un’email
                  dall’indirizzo associato all’account a{' '}
                  <a href="mailto:info@villacomunalelecce.it?subject=Richiesta%20eliminazione%20account">
                    info@villacomunalelecce.it
                  </a>{' '}
                  con oggetto <em>«Richiesta eliminazione account»</em>.
                </li>
              </ol>
            </section>

            {/* 2. Quali dati vengono eliminati */}
            <section className="mt-4">
              <h2 className="h5 fw-bold">2. Quali dati vengono eliminati</h2>
              <p className="small text-muted mb-2">
                Con la conferma della cancellazione vengono rimossi <strong>immediatamente</strong> e
                in modo definitivo dal database attivo di produzione tutti i seguenti dati:
              </p>
              <ul className="small text-muted ps-3">
                <li className="mb-1">
                  <strong>Credenziali di autenticazione:</strong> indirizzo email registrato e hash
                  cifrato della password.
                </li>
                <li className="mb-1">
                  <strong>Dati anagrafici e aziendali del profilo Area Cliente:</strong> nome,
                  cognome, ragione sociale, partita IVA, città e indirizzo.
                </li>
                <li className="mb-1">
                  <strong>Comunicazioni di adesione:</strong> il testo della comunicazione inviata in
                  fase di registrazione del profilo.
                </li>
                <li className="mb-1">
                  <strong>Richieste e contenuti collegati all’email:</strong> eventuali richieste
                  inviate tramite il modulo «Collabora / Richiedi Informazioni» e recensioni sugli
                  eventi associate allo stesso indirizzo email.
                </li>
              </ul>
            </section>

            {/* 3. Quali dati eventualmente vengono conservati e per quanto tempo */}
            <section className="mt-4">
              <h2 className="h5 fw-bold">
                3. Quali dati vengono eventualmente conservati e per quanto tempo
              </h2>
              <ul className="small text-muted ps-3">
                <li className="mb-2">
                  <strong>Database attivo dell’app e del sito (0 giorni):</strong> nessun dato
                  personale del profilo viene mantenuto nel database attivo dopo l’esecuzione della
                  cancellazione; l’account cessa immediatamente di esistere.
                </li>
                <li className="mb-2">
                  <strong>Copie di backup tecniche del server (massimo 30 giorni):</strong> per sole
                  finalità di continuità operativa e ripristino di emergenza dell’infrastruttura,
                  eventuali copie di sicurezza cifrate del database vengono sovrascritte ed eliminate
                  automaticamente entro <strong>30 giorni</strong> dalla cancellazione.
                </li>
                <li className="mb-2">
                  <strong>Log tecnici di sicurezza informatica (massimo 90 giorni):</strong> i soli
                  registri tecnici di sistema necessari alla prevenzione di frodi, attacchi
                  informatici o abusi (art. 6, par. 1, lett. f GDPR) vengono rimossi entro un massimo
                  di <strong>90 giorni</strong>.
                </li>
                <li className="mb-1">
                  <strong>Documentazione fiscale, contabile o contrattuale (fino a 10 anni, solo se applicabile):</strong>{' '}
                  qualora tra l’utente/partner e il gestore sia intercorso uno specifico rapporto
                  contrattuale o di fatturazione (es. sponsorizzazioni o concessioni spazi), i soli
                  documenti amministrativi e fiscali obbligatori per legge vengono conservati
                  separatamente per il periodo imposto dalla normativa civile e tributaria italiana
                  (fino a <strong>10 anni</strong> ai sensi dell’art. 2220 del Codice Civile), senza
                  alcun utilizzo per comunicazioni commerciali.
                </li>
              </ul>
            </section>

            {/* 4. Come contattare l'assistenza */}
            <section className="mt-4 p-3 p-md-4 border bg-light rounded">
              <h2 className="h5 fw-bold">4. Come contattare l’assistenza</h2>
              <p className="small text-muted mb-2">
                Per qualsiasi supporto sulla cancellazione dell’account, recupero accesso, verifica
                dello stato della richiesta o esercizio dei diritti previsti dagli artt. 15–22 del
                GDPR puoi contattare direttamente il Titolare del trattamento:
              </p>
              <ul className="small text-muted ps-3 mb-3">
                <li className="mb-1">
                  <strong>Titolare del trattamento:</strong> Andiamo S.r.l.s. – Gestione eventi e
                  attività presso i Giardini pubblici Giuseppe Garibaldi (Villa Comunale di Lecce,
                  73100 Lecce, Italia).
                </li>
                <li className="mb-1">
                  <strong>Email assistenza e privacy:</strong>{' '}
                  <a
                    href="mailto:info@villacomunalelecce.it?subject=Assistenza%20Eliminazione%20Account"
                    className="fw-bold"
                  >
                    info@villacomunalelecce.it
                  </a>
                </li>
                <li className="mb-1">
                  <strong>Tempi di risposta e gestione:</strong> presa in carico entro{' '}
                  <strong>48 ore lavorative</strong> ed evasione definitiva delle richieste manuali
                  via email entro massimo <strong>7 giorni lavorativi</strong>.
                </li>
              </ul>
              <div className="d-flex flex-wrap gap-2">
                <a
                  href="mailto:info@villacomunalelecce.it?subject=Assistenza%20Eliminazione%20Account"
                  className="btn btn-dark btn-sm fw-bold"
                >
                  Scrivi all’assistenza (info@villacomunalelecce.it)
                </a>
                <Link to="/contatti" className="btn btn-outline-dark btn-sm fw-bold">
                  Tutti i contatti e recapiti staff →
                </Link>
                <Link to="/privacy" className="btn btn-outline-dark btn-sm">
                  Informativa sulla Privacy →
                </Link>
              </div>
            </section>
          </div>
        </Col>
        <Col lg={4} className="sheet-side">
          <PageAside activeTo="/eliminazione-account" />
        </Col>
      </Row>
    </Container>
  );
}
