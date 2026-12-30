import { Container } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { openCollaboratePopup } from '../components/CollaboratePopup';
import { CONTACT_EMAIL, STAFF_CONTACTS } from '../data/social';
import SeoHead from '../components/SeoHead';

const SPIRAL_EVENTS = [
  {
    src: '/eventi/natale-in-villa/locandina-natale-ufficiale.jpg',
    to: '/articolo/un-natale-in-villa',
    label: 'Natale in Villa',
  },
  {
    src: '/eventi/villaggio-babbo-natale/locandina.jpg',
    to: '/articolo/villaggio-di-babbo-natale',
    label: 'Villaggio di Babbo Natale',
  },
  {
    src: '/eventi/passeggiata-pony/locandina-pony.png',
    to: '/articolo/passeggiata-con-i-pony',
    label: 'Passeggiata con i Pony',
  },
  {
    src: '/eventi/yoga-cristiana-vergari/locandina-holistic-yoga-walking.jpg',
    to: '/articolo/cristiana-vergari-yoga-villa-comunale',
    label: 'Yoga e benessere',
  },
  {
    src: '/eventi/jam-session-in-villa/locandina.jpg',
    to: '/articolo/musica-live-e-jam-session',
    label: 'Jam Session',
  },
  {
    src: '/eventi/nitecity/locandina-nitecity.jpg',
    to: '/articolo/nitecity',
    label: 'Nitecity',
  },
  {
    src: '/eventi/villa-lab/locandina.jpg',
    to: '/articolo/laboratorio-cartapesta-e-argilla',
    label: 'Villa Lab',
  },
  {
    src: '/eventi/runcore-christmas-run/locandina.png',
    to: '/articolo/runcore-christmas-run',
    label: 'Christmas Run',
  },
  {
    src: '/eventi/metropolitan-trio/locandina.jpg',
    to: '/articolo/metropolitan-trio-christmas',
    label: 'Metropolitan Trio',
  },
  {
    src: '/eventi/the-dytt/locandina.jpg',
    to: '/articolo/the-dytt',
    label: 'The Dytt Live',
  },
  {
    src: '/eventi/spettacolo-falchi/falco-pellegrino.jpg',
    to: '/articolo/spettacolo-con-i-falchi',
    label: 'Rapaci in Villa',
  },
  {
    src: '/eventi/mercatini-artigianato/logo-mercatini.jpg',
    to: '/articolo/mercatini-di-natale-in-villa',
    label: 'Mercatini di Natale',
  },
];

export default function ContactsPage() {
  return (
    <Container className="py-4">
      <SeoHead
        title="Contatti e Numeri Staff – Villa Comunale di Lecce"
        description="Contatti della Villa Comunale Giuseppe Garibaldi di Lecce: email redazione e numeri di telefono dello staff per yoga, pony, laboratori creativi, mercatini e live coach Simona Quarta."
        keywords="contatti Villa Comunale Lecce, telefono staff Villa Comunale Lecce, numeri Natale in Villa, Simona Quarta telefono, info@villacomunalelecce.it"
        canonicalPath="/contatti"
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Contatti', path: '/contatti' },
        ]}
      />
      <div className="info-page contacts-page">
        <div className="contacts-layout">
          <div className="contacts-copy">
            <div className="section-kicker">Contatti</div>
            <h1 className="page-title">Contatti</h1>
            <p className="social-lead">
              Scrivi alla redazione o chiama lo staff delle attività in Villa.
            </p>

            <section className="contacts-block" aria-labelledby="contacts-email">
              <h2 id="contacts-email" className="contacts-subhead">
                Email
              </h2>
              <a className="social-link contacts-email" href={`mailto:${CONTACT_EMAIL}`}>
                {CONTACT_EMAIL}
              </a>
            </section>

            <section className="contacts-block" aria-labelledby="contacts-staff">
              <h2 id="contacts-staff" className="contacts-subhead">
                Contatti di telefono
              </h2>
              <ul className="list-unstyled contacts-staff-list">
                {STAFF_CONTACTS.map((c) => (
                  <li key={c.id}>
                    <a href={`tel:+39${c.phone}`} className="contacts-staff-row">
                      <span className="contacts-staff-label">
                        {c.area} · {c.name}
                      </span>
                      <span className="contacts-staff-phone">{c.display}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>

            <section className="contacts-block mt-4" aria-labelledby="contacts-collab">
              <h2 id="contacts-collab" className="contacts-subhead">
                Informazioni, proposte ed eventi
              </h2>
              <p className="small text-muted mb-2">
                Tutte le richieste di informazioni, partnership e proposte di collaborazione arrivano direttamente a{' '}
                <strong>{CONTACT_EMAIL}</strong>.
              </p>
              <div className="d-flex flex-wrap gap-2">
                <button
                  type="button"
                  className="paper-button"
                  onClick={() => openCollaboratePopup('Richiesta Informazioni')}
                >
                  Richiedi informazioni →
                </button>
                <button
                  type="button"
                  className="upcoming-dismiss-btn"
                  onClick={() => openCollaboratePopup('Musica Live · Band & Artisti')}
                >
                  Proponi collaborazione →
                </button>
              </div>
            </section>
          </div>

          <aside className="contacts-spiral-wrap" aria-label="Locandine degli eventi">
            <div className="contacts-spiral">
              <p className="contacts-spiral-live" aria-hidden="true">
                Villa comunale
                <span>live</span>
              </p>
              {SPIRAL_EVENTS.map((ev, index) => (
                <Link
                  key={`${ev.to}-${index}`}
                  to={ev.to}
                  className={`contacts-spiral-tile contacts-spiral-tile-${index + 1}`}
                  title={ev.label}
                >
                  <img src={ev.src} alt={ev.label} decoding="async" />
                </Link>
              ))}
            </div>
          </aside>
        </div>
      </div>
    </Container>
  );
}
