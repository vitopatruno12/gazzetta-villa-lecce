import { Container } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { openCollaboratePopup } from '../components/CollaboratePopup';
import SeoHead from '../components/SeoHead';

export default function AdvertisePage() {
  return (
    <Container className="py-4">
      <SeoHead
        title="Fai Pubblicità e Diventa Partner – La Villa Comunale di Lecce"
        description="Promuovi la tua attività su La Villa Comunale di Lecce: spazi pubblicitari, visibilità e partnership ufficiali per gli eventi della Villa Comunale Giuseppe Garibaldi."
        keywords="pubblicità Villa Comunale Lecce, diventa sponsor eventi Lecce, visibilità aziende Lecce, partner eventi della Villa Comunale Lecce"
        canonicalPath="/fai-pubblicita"
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Fai Pubblicità', path: '/fai-pubblicita' },
        ]}
      />
      <div className="info-page">
        <div className="section-kicker">Pubblicità</div>
        <h1 className="page-title">Fai pubblicità</h1>
        <p className="social-lead">
          Porta la tua attività su La Villa Comunale di Lecce.
        </p>
        <p>
          I banner con il logo compaiono in homepage. Nella pagina Partner restano le schede delle
          società sponsor: BPPB Banca Popolare di Puglia e Basilicata, Gazza Ladra, Le Mani in Pasta,
          Le Mucche Volanti, Quarta Stefania – Casa Quarta, Cristiana Vergari Academy, Bein Partner e
          Caffè Izzo.
        </p>
        <p>
          Per info e richieste compila il modulo diretto qui sotto (inviato a{' '}
          <a className="social-link" href="mailto:info@villacomunalelecce.it">
            info@villacomunalelecce.it
          </a>
          ) oppure scrivici via email.
        </p>
        <div className="d-flex flex-wrap gap-3 align-items-center mt-3">
          <button
            type="button"
            className="paper-button"
            onClick={() => openCollaboratePopup('Partner & Sponsorizzazioni')}
          >
            Richiedi informazioni partner & pubblicità →
          </button>
          <Link to="/sponsor" className="social-link">
            Vedi i partner →
          </Link>
        </div>
      </div>
    </Container>
  );
}
