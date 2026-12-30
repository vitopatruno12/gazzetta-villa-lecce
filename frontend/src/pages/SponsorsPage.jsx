import { useEffect, useState } from 'react';
import { Card, Col, Container, Row, Spinner } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { apiGet } from '../api/client';
import SeoHead from '../components/SeoHead';

const PARTNER_ROUTES = {
  'quarta-caffe': '/articolo/stefania-quarta-casa-quarta',
  'cristiana-vergari-academy': '/articolo/cristiana-vergari-yoga-villa-comunale',
  'simona-quarta': '/articolo/simona-quarta-elevation-coach',
};

const PARTNER_INSTAGRAM = {
  'quarta-caffe': 'https://www.instagram.com/casaquartastore/',
  'cristiana-vergari-academy': 'https://www.instagram.com/cristianavergari_academy/',
  'simona-quarta': 'https://www.instagram.com/simonaquartalrs/',
};

export default function SponsorsPage() {
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiGet('/api/companies')
      .then(setCompanies)
      .catch(() => setCompanies([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <Container className="py-4">
      <SeoHead
        title="Partner, Sponsor e Attività Locali – Eventi della Villa Comunale di Lecce"
        description="Partner istituzionali e attività del territorio che sostengono gli eventi della Villa Comunale Giuseppe Garibaldi di Lecce: BPPB Banca Popolare di Puglia e Basilicata, Casa Quarta, Cristiana Vergari Academy, Simona Quarta Elevation Coach, Caffè Izzo e realtà salentine."
        keywords="partner Villa Comunale Lecce, sponsor eventi Villa Comunale Lecce, attività locali Lecce, BPPB Banca Popolare di Puglia e Basilicata, Casa Quarta Stefania Quarta, Cristiana Vergari Academy, Simona Quarta Elevation Coach, Caffè Izzo"
        canonicalPath="/sponsor"
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Partner', path: '/sponsor' },
        ]}
      />
      <h1 className="h2 mb-2" style={{ fontWeight: 700 }}>
        Partner e attività locali
      </h1>
      <p className="text-muted mb-4">
        Spazi pubblicitari e collaborazioni con aziende del territorio.
      </p>
      {loading ? (
        <Spinner animation="border" />
      ) : (
        <Row className="g-3">
          {companies
            .filter((c) => c.logo_url)
            .map((c) => {
              const target = PARTNER_ROUTES[c.slug];
              const validSite =
                c.website && !c.website.includes('example.com') ? c.website : null;
              const externalUrl = !target ? validSite : null;
              const igUrl = PARTNER_INSTAGRAM[c.slug] || null;
              return (
                <Col md={6} lg={3} key={c.id}>
                  <Card className="h-100 border-0 shadow-sm partner-card">
                    <Card.Body className="text-center d-flex flex-column">
                      {target ? (
                        <Link to={target} className="text-decoration-none">
                          <img className="partner-logo" src={c.logo_url} alt={`Logo ${c.name}`} />
                          <Card.Title>{c.name}</Card.Title>
                        </Link>
                      ) : externalUrl ? (
                        <a
                          href={externalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-decoration-none"
                        >
                          <img className="partner-logo" src={c.logo_url} alt={`Logo ${c.name}`} />
                          <Card.Title>{c.name}</Card.Title>
                        </a>
                      ) : (
                        <>
                          <img className="partner-logo" src={c.logo_url} alt={`Logo ${c.name}`} />
                          <Card.Title>{c.name}</Card.Title>
                        </>
                      )}
                      {c.city && <Card.Subtitle className="text-muted mt-auto">{c.city}</Card.Subtitle>}
                      {target && (validSite || igUrl) && (
                        <div className="d-flex justify-content-center flex-wrap gap-2 mt-2 small">
                          <Link to={target} className="social-link">
                            Pagina dedicata
                          </Link>
                          {validSite && (
                            <a
                              href={validSite}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="social-link"
                            >
                              Sito web ↗
                            </a>
                          )}
                          {igUrl && (
                            <a
                              href={igUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="social-link"
                            >
                              Instagram ↗
                            </a>
                          )}
                        </div>
                      )}
                    </Card.Body>
                  </Card>
                </Col>
              );
            })}
        </Row>
      )}
    </Container>
  );
}
