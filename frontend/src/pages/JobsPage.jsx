import { Container } from 'react-bootstrap';
import { openCollaboratePopup } from '../components/CollaboratePopup';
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
        <div className="section-kicker">Redazione & Eventi</div>
        <h1 className="page-title">Lavora e collabora con noi</h1>
        <p className="social-lead">
          La Villa Comunale di Lecce racconta notizie, eventi e la vita del parco.
        </p>
        <p>
          Cerchiamo persone, artisti, artigiani, associazioni e realtà del territorio che conoscano
          la Villa Comunale e vogliano collaborare: notizie dal territorio, musica dal vivo,
          laboratori per bambini, mercatini, foto e il racconto quotidiano dei Giardini Giuseppe
          Garibaldi.
        </p>
        <p>
          Le proposte si valutano in redazione e con lo staff degli eventi. Puoi compilare subito il
          modulo di collaborazione qui sotto oppure scrivere a{' '}
          <a className="social-link" href="mailto:info@villacomunalelecce.it">
            info@villacomunalelecce.it
          </a>
          .
        </p>
        <div className="mt-3">
          <button
            type="button"
            className="paper-button"
            onClick={() => openCollaboratePopup()}
          >
            Apri il modulo Collabora con noi →
          </button>
        </div>
      </div>
    </Container>
  );
}
