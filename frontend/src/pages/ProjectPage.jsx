import { useEffect, useState } from 'react';
import { Col, Container, Row } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { apiGet } from '../api/client';
import FacebookVideo, { videoPosterOf } from '../components/FacebookVideo';
import SeoHead from '../components/SeoHead';
import {
  PROJECT_AREAS,
  PROJECT_ARTICLE_SLUG,
  PROJECT_PDF,
  PROJECT_PHOTOS_PATH,
  PROJECT_PRESS_VIDEO_URL,
  PROJECT_VIDEO,
  PROJECT_VIDEO_TYPE,
} from '../data/project';

export default function ProjectPage() {
  const [projectArticle, setProjectArticle] = useState(null);

  useEffect(() => {
    apiGet(`/api/articles/slug/${PROJECT_ARTICLE_SLUG}`)
      .then((art) => setProjectArticle(art))
      .catch(() => setProjectArticle(null));
  }, []);

  const pressTitle = projectArticle?.title || 'Nuovo volto per la Villa Comunale di Lecce';
  const pressSubtitle =
    projectArticle?.subtitle || 'Il progetto di riqualificazione presentato a Palazzo Carafa';
  const pressBody =
    projectArticle?.body ||
    'A Palazzo Carafa è stato presentato il progetto per la riqualificazione e la gestione della Villa Comunale: uno spazio per tutti, più sicuro e con più servizi.';
  const pressVideoUrl = projectArticle?.video_url || PROJECT_PRESS_VIDEO_URL;

  return (
    <Container className="py-4 project-page">
      <SeoHead
        title="Il Progetto di Riqualificazione – Giardini Pubblici Giuseppe Garibaldi | Villa Comunale di Lecce"
        description="Il progetto di riqualificazione della Villa Comunale di Lecce (Giardini pubblici Giuseppe Garibaldi): recupero edifici storici, bar, ristorante, ludoteca, parco giochi inclusivo e aree per gli eventi della Villa Comunale."
        keywords="progetto Villa Comunale Lecce, riqualificazione Villa Comunale Lecce, Giardini pubblici Giuseppe Garibaldi Lecce, nuovo volto Villa Comunale Lecce, ludoteca parco giochi Villa Comunale Lecce, eventi della Villa Comunale Lecce"
        canonicalPath="/progetto"
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Il Progetto', path: '/progetto' },
        ]}
      />
      <div className="section-kicker">Città di Lecce</div>
      <h1 className="page-title">Il nuovo volto della Villa</h1>
      <p className="social-lead">
        Giardini pubblici Giuseppe Garibaldi. Il video del progetto.
      </p>
      <p className="project-intro">
        Il recupero dei giardini e degli edifici storici: bar, ristorante,
        ludoteca, aree gioco e spazi per eventi e mostre. Le tavole sono di
        Progettazione Giliberti S.r.l., società di ingegneria.
      </p>

      <video
        className="project-video"
        controls
        playsInline
        preload="none"
        poster={videoPosterOf(PROJECT_VIDEO)}
      >
        <source src={PROJECT_VIDEO} type={PROJECT_VIDEO_TYPE} />
        <source src={PROJECT_VIDEO} type="video/mp4" />
      </video>
      <p className="project-callout">
        <Link to={PROJECT_PHOTOS_PATH}>Foto del progetto</Link>
        <a href={PROJECT_PDF} download>
          Scarica il PDF
        </a>
      </p>

      <article className="hero-article mt-4 mb-4">
        <div className="section-kicker">Presentazione a Palazzo Carafa · Servizio TV</div>
        {projectArticle?.published_at && (
          <div className="meta mb-2">
            <span>
              {new Date(projectArticle.published_at).toLocaleDateString('it-IT', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </span>
          </div>
        )}
        <h2>
          <Link to={`/articolo/${PROJECT_ARTICLE_SLUG}`}>{pressTitle}</Link>
        </h2>
        {pressSubtitle && <p className="deck">{pressSubtitle}</p>}
        <p className="project-intro mb-3">{pressBody}</p>
        {pressVideoUrl && <FacebookVideo url={pressVideoUrl} title={pressTitle} />}
      </article>

      <Row className="g-4 project-areas">
        {PROJECT_AREAS.map((area) => (
          <Col md={6} lg={4} key={area.title}>
            <article className="social-card">
              <h2>{area.title}</h2>
              <p>{area.text}</p>
            </article>
          </Col>
        ))}
      </Row>
    </Container>
  );
}
