import { Container } from 'react-bootstrap';
import SeoHead from '../components/SeoHead';

export default function JobsPage() {
  return (
    <Container className="py-4">
      <SeoHead
        title="Lavora con noi e Collabora con la Redazione – La Villa Comunale di Lecce"
        description="Collabora con La Villa Comunale di Lecce: cronaca cittadina, eventi della Villa Comunale, serate musicali, mercatini, laboratori e il racconto dei Giardini pubblici Giuseppe Garibaldi."
        keywords="lavora con noi Lecce, collaborazioni editoriali Lecce, redazione Villa Comunale Lecce, eventi della Villa Comunale Lecce"
        canonicalPath="/lavora-con-noi"
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Lavora con noi', path: '/lavora-con-noi' },
        ]}
      />
      <div className="info-page">
        <div className="section-kicker">Redazione</div>
        <h1 className="page-title">Lavora con noi</h1>
        <p className="social-lead">
          La Villa Comunale di Lecce racconta cronaca, eventi e la vita del parco.
        </p>
        <p>
          Cerchiamo persone che conoscano la Villa Comunale e vogliano collaborare: notizie dal
          territorio, appuntamenti, foto e il racconto quotidiano dei Giardini Giuseppe Garibaldi.
        </p>
        <p>
          Le proposte si valutano in redazione per le sezioni Cronaca, Eventi e Avvisi. Per
          collaborazioni scrivi a{' '}
          <a className="social-link" href="mailto:info@villacomunalelecce.it">
            info@villacomunalelecce.it
          </a>
          .
        </p>
      </div>
    </Container>
  );
}
