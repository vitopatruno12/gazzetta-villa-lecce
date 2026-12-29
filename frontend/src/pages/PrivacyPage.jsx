import { Col, Container, Row } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import PageAside from '../components/PageAside';
import SeoHead from '../components/SeoHead';

export default function PrivacyPage() {
  return (
    <Container className="py-4 sheet-section">
      <SeoHead
        title="Informativa sulla Privacy (Sito Web e App Mobile) – La Villa Comunale di Lecce"
        description="Informativa ufficiale sul trattamento dei dati personali ai sensi del Regolamento UE 2016/679 (GDPR) per il portale villacomunalelecce.it e l’app mobile La Villa Comunale (it.villacomunalelecce.app), gestiti da Andiamo S.r.l.s."
        canonicalPath="/privacy"
      />
      <Row className="g-4 sheet-frame">
        <Col lg={8} className="sheet-main">
          <div className="info-page">
            <div className="section-kicker">
              GDPR · Regolamento UE 2016/679 · Sito Web &amp; App Mobile
            </div>
            <h1 className="page-title">Informativa sulla Privacy e Protezione dei Dati</h1>
            <p className="social-lead">
              Informativa sul trattamento dei dati personali per gli utenti del sito web{' '}
              <strong>villacomunalelecce.it</strong> e dell’applicazione mobile ufficiale{' '}
              <strong>«La Villa Comunale»</strong> (iOS e Android · identificativo pacchetto{' '}
              <code>it.villacomunalelecce.app</code>).
            </p>

            <section className="mt-4">
              <h2 className="h5 fw-bold">1. Titolare del Trattamento</h2>
              <p className="small text-muted mb-2">
                Il Titolare del trattamento dei dati personali è <strong>Andiamo S.r.l.s.</strong>,
                soggetto gestore della programmazione eventi e delle attività presso i Giardini
                pubblici Giuseppe Garibaldi – Villa Comunale di Lecce (73100 Lecce, Italia).
              </p>
              <p className="small text-muted mb-0">
                <strong>Contatto diretto Privacy e Dati Personali:</strong>{' '}
                <a href="mailto:info@villacomunalelecce.it">info@villacomunalelecce.it</a>
              </p>
            </section>

            <section className="mt-4">
              <h2 className="h5 fw-bold">2. Ambito di applicazione (Sito Web e App Mobile)</h2>
              <p className="small text-muted">
                La presente informativa si applica sia alla navigazione sul portale{' '}
                <strong>https://www.villacomunalelecce.it</strong> sia all’utilizzo dell’app mobile{' '}
                <strong>«La Villa Comunale»</strong> distribuita su Apple App Store e Google Play
                Store (<code>it.villacomunalelecce.app</code>). La consultazione di notizie, avvisi,
                calendari eventi, gallerie fotografiche, video e tavole del progetto è libera e non
                richiede registrazione.
              </p>
            </section>

            <section className="mt-4">
              <h2 className="h5 fw-bold">3. Tipologie di dati trattati</h2>
              <ul className="small text-muted ps-3">
                <li className="mb-2">
                  <strong>Dati forniti volontariamente dall’utente:</strong>
                  <ul className="mt-1">
                    <li>
                      <em>Registrazione e Login Area Cliente / Partner:</em> nome, cognome, ragione
                      sociale, partita IVA (opzionale), città, indirizzo, email, password (salvata
                      esclusivamente in formato cifrato con hash <code>bcrypt</code>) e messaggio di
                      presentazione.
                    </li>
                    <li>
                      <em>Modulo «Collabora / Richiedi Informazioni»:</em> nome e cognome, email,
                      recapito telefonico (opzionale), categoria di interesse e testo del messaggio.
                    </li>
                    <li>
                      <em>Modulo «Recensioni Eventi»:</em> nome visualizzato, email (utilizzata
                      esclusivamente per verifica redazionale e mai pubblicata), valutazione e
                      commento sull’evento, pubblicati solo dopo moderazione.
                    </li>
                  </ul>
                </li>
                <li className="mb-2">
                  <strong>Dati tecnici di connessione e funzionamento:</strong> durante la normale
                  consultazione vengono trasmesse in modo cifrato (HTTPS/TLS) le sole richieste
                  tecniche necessarie a caricare articoli, locandine, calendari e meteo locale di
                  Lecce (tramite interrogazione anonima con coordinate fisse della città di Lecce,{' '}
                  <strong>senza mai rilevare la posizione GPS del dispositivo</strong>).
                </li>
                <li className="mb-2">
                  <strong>Statistiche e Cookie (solo Sito Web):</strong> sul sito web sono impiegati
                  strumenti di gestione del consenso cookie (Iubenda) e misurazione aggregata
                  (Google Tag Manager / Analytics) nel rispetto delle preferenze espresse
                  dall’utente tramite il banner cookie. L’app mobile nativa{' '}
                  <strong>non utilizza SDK pubblicitari di terze parti</strong> né effettua
                  tracciamento tra app o siti di altre aziende (<em>App Tracking Transparency</em>).
                </li>
              </ul>
            </section>

            <section className="mt-4">
              <h2 className="h5 fw-bold">4. Permessi del dispositivo nell’App Mobile</h2>
              <p className="small text-muted">
                L’applicazione <strong>«La Villa Comunale»</strong> rispetta il principio di
                minimizzazione dei dati: <strong>non richiede né accede</strong> a fotocamera,
                microfono, rubrica contatti, posizione GPS, SMS, registro chiamate o libreria
                fotografica del telefono. L’unico permesso tecnico utilizzato è l’accesso a Internet
                per sincronizzare in tempo reale gli eventi e gli avvisi ufficiali della Villa
                Comunale.
              </p>
            </section>

            <section className="mt-4">
              <h2 className="h5 fw-bold">5. Finalità e Base Giuridica del Trattamento</h2>
              <ul className="small text-muted ps-3">
                <li className="mb-1">
                  <strong>Erogazione del servizio informativo ed esecuzione di richieste</strong>{' '}
                  (art. 6, par. 1, lett. b GDPR): gestione dell’account Area Cliente, risposta alle
                  proposte di collaborazione/sponsorizzazione e moderazione delle recensioni inviate
                  dall’utente.
                </li>
                <li className="mb-1">
                  <strong>Sicurezza tecnica e prevenzione abusi</strong> (art. 6, par. 1, lett. f
                  GDPR): protezione dell’infrastruttura server e moderazione anti-spam.
                </li>
                <li className="mb-1">
                  <strong>Consenso per cookie non tecnici sul sito web</strong> (art. 6, par. 1,
                  lett. a GDPR): gestibile e revocabile in qualsiasi momento tramite il link
                  «Preferenze Cookie» a piè di pagina.
                </li>
              </ul>
            </section>

            <section className="mt-4">
              <h2 className="h5 fw-bold">
                6. Conservazione dei dati ed Eliminazione immediata dell’Account
              </h2>
              <p className="small text-muted mb-2">
                I dati dell’Area Cliente sono conservati fino alla richiesta di cancellazione da
                parte dell’interessato. L’utente può eliminare autonomamente e{' '}
                <strong>con effetto immediato</strong> il proprio account e tutti i dati personali
                associati in due modi:
              </p>
              <ul className="small text-muted ps-3">
                <li className="mb-1">
                  <strong>Dall’App Mobile:</strong> aprendo <em>Menu ☰ → Area Cliente → Il tuo profilo</em>{' '}
                  e toccando <strong>«Elimina il mio account»</strong>.
                </li>
                <li className="mb-1">
                  <strong>Dal Sito Web (anche senza app installata):</strong> tramite la pagina
                  dedicata{' '}
                  <Link to="/eliminazione-account">
                    villacomunalelecce.it/eliminazione-account
                  </Link>
                  .
                </li>
              </ul>
            </section>

            <section className="mt-4">
              <h2 className="h5 fw-bold">7. Comunicazione, Sicurezza e Trasferimento dei Dati</h2>
              <p className="small text-muted">
                I dati personali <strong>non vengono mai venduti né ceduti a terzi per finalità di marketing</strong>.
                Tutte le comunicazioni tra l’app/sito e il server avvengono tramite protocollo
                cifrato <strong>HTTPS/TLS</strong> su infrastruttura cloud situata nell’Unione
                Europea.
              </p>
            </section>

            <section className="mt-4">
              <h2 className="h5 fw-bold">8. Diritti dell’Interessato (Artt. 15–22 GDPR)</h2>
              <p className="small text-muted">
                In qualsiasi momento l’utente può esercitare i diritti di accesso, rettifica,
                cancellazione («diritto all’oblio»), limitazione, portabilità e opposizione
                scrivendo a{' '}
                <a href="mailto:info@villacomunalelecce.it">info@villacomunalelecce.it</a>, nonché
                proporre reclamo all’Autorità Garante per la protezione dei dati personali (
                <a
                  href="https://www.garanteprivacy.it"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  www.garanteprivacy.it
                </a>
                ).
              </p>
            </section>

            <div className="p-3 p-md-4 border bg-light rounded mt-4">
              <div className="section-kicker mb-1">Documentazione Estesa &amp; Gestione Account</div>
              <p className="small text-muted mb-3">
                Consulta anche la documentazione integrativa sui servizi web e cookie oppure gestisci
                direttamente la cancellazione dei tuoi dati:
              </p>
              <div className="d-flex flex-wrap gap-2">
                <a
                  href="https://www.iubenda.com/privacy-policy/97911711"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-outline-dark btn-sm fw-bold"
                >
                  Privacy Policy estesa (Iubenda) ↗
                </a>
                <a
                  href="https://www.iubenda.com/privacy-policy/97911711/cookie-policy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-outline-dark btn-sm fw-bold"
                >
                  Cookie Policy ↗
                </a>
                <Link to="/eliminazione-account" className="btn btn-danger btn-sm fw-bold">
                  Eliminazione Account e Dati →
                </Link>
              </div>
            </div>

            <p className="small text-muted mt-4 mb-0">
              <em>Ultimo aggiornamento: Dicembre 2026 · Andiamo S.r.l.s. – Lecce</em>
            </p>
          </div>
        </Col>
        <Col lg={4} className="sheet-side">
          <PageAside activeTo="/privacy" />
        </Col>
      </Row>
    </Container>
  );
}
