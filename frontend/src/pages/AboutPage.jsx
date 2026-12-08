import { Container } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import SeoHead from '../components/SeoHead';
import SideAtmosphere from '../components/SideAtmosphere';

export default function AboutPage() {
  return (
    <Container className="py-4">
      <SeoHead
        title="Chi siamo – Andiamo S.r.l.s. e la Villa Comunale di Lecce"
        description="Andiamo S.r.l.s. è la società che gestisce eventi e attività sulla Villa Comunale Giuseppe Garibaldi di Lecce, in concessione dal Comune di Lecce."
        keywords="Andiamo Srls Lecce, gestione Villa Comunale Lecce, chi siamo Villa Comunale, concessione Comune di Lecce, eventi Giardini Garibaldi"
        canonicalPath="/chi-siamo"
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Chi siamo', path: '/chi-siamo' },
        ]}
      />
      <div className="info-page-stage">
        <SideAtmosphere />
        <div className="info-page info-page-over-parade">
          <div className="section-kicker">La Villa</div>
          <h1 className="page-title">Chi siamo</h1>
          <p className="social-lead">
            Andiamo S.r.l.s. gestisce eventi e attività sulla Villa Comunale di Lecce.
          </p>
          <p>
            Andiamo S.r.l.s. è la società che si occupa della programmazione e della gestione degli
            eventi nei Giardini pubblici Giuseppe Garibaldi, la Villa Comunale di Lecce. Lo storico
            giardino è affidato in concessione dal Comune di Lecce: le iniziative si svolgono con il
            patrocinio dell’amministrazione comunale e sono pensate per famiglie, bambini, cittadini e
            visitatori.
          </p>
          <p>
            Obiettivo della gestione è riportare la Villa al centro della vita quotidiana: mercatini,
            musica, laboratori, attività per il benessere, appuntamenti culturali e cura degli spazi
            verdi, con ingresso libero al parco.
          </p>
          <p>
            Per info e collaborazioni visita la pagina{' '}
            <Link to="/contatti" className="social-link">
              Contatti
            </Link>{' '}
            oppure scrivi a{' '}
            <a className="social-link" href="mailto:info@villacomunalelecce.it">
              info@villacomunalelecce.it
            </a>
            .
          </p>
        </div>
      </div>
    </Container>
  );
}
