import { useCallback, useState } from 'react';
import { Col, Container, Row } from 'react-bootstrap';
import { useSearchParams } from 'react-router-dom';
import EventReviewsSection from '../components/EventReviewsSection';
import { openCollaboratePopup } from '../components/CollaboratePopup';
import PageAside from '../components/PageAside';
import SeoHead, { SITE_URL } from '../components/SeoHead';

export default function ReviewsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedSlug = searchParams.get('evento') || '';
  const [eventsWithStats, setEventsWithStats] = useState([]);

  const handleSummaryLoaded = useCallback((_summary, evList) => {
    setEventsWithStats(Array.isArray(evList) ? evList : []);
  }, []);

  function selectEvent(slug) {
    if (!slug) {
      setSearchParams({});
    } else {
      setSearchParams({ evento: slug });
    }
  }

  const activeEvent = eventsWithStats.find((e) => e.slug === selectedSlug) || null;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Recensioni degli Eventi – Villa Comunale di Lecce',
    description:
      'Leggi le opinioni dei visitatori e lascia la tua recensione sugli eventi, i concerti, i mercatini e i laboratori della Villa Comunale Giuseppe Garibaldi di Lecce.',
    url: `${SITE_URL}/recensioni`,
  };

  return (
    <Container className="py-4 sheet-section">
      <SeoHead
        title="Recensioni degli Eventi – La Villa Comunale di Lecce"
        description="Scopri le recensioni e i commenti sui concerti, i mercatini di Natale, i laboratori creativi Villa Lab, lo yoga e gli eventi della Villa Comunale di Lecce, e scrivi la tua opinione."
        keywords="recensioni eventi Villa Comunale Lecce, opinioni Natale in Villa Lecce, recensioni mercatini Lecce, commenti eventi Giardini Giuseppe Garibaldi"
        canonicalPath={selectedSlug ? `/recensioni?evento=${encodeURIComponent(selectedSlug)}` : '/recensioni'}
        jsonLd={jsonLd}
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Recensioni Eventi', path: '/recensioni' },
        ]}
      />

      <Row className="g-4 sheet-frame">
        <Col lg={8} className="sheet-main">
          <header className="section-banner">
            <div className="section-kicker">Opinioni & Esperienze · Giardini Giuseppe Garibaldi</div>
            <h1 className="page-title">Recensioni degli Eventi</h1>
            <p className="media-gallery-lead mb-2">
              Hai partecipato ai Mercatini di Natale, ai concerti dal vivo, ai laboratori creativi
              per bambini o alle attività all’aria aperta nella Villa Comunale di Lecce? Scegli
              l’evento e lascia la tua valutazione!
            </p>
            <div className="d-flex flex-wrap gap-2 align-items-center mt-2">
              <button
                type="button"
                className="events-jump-link"
                onClick={() => openCollaboratePopup()}
              >
                Vuoi proporre un evento o collaborare? Clicca qui →
              </button>
            </div>
          </header>

          {eventsWithStats.length > 0 && (
            <div className="reviews-filter-box mb-4" role="navigation" aria-label="Filtra recensioni per evento">
              <div className="section-kicker mb-2">Filtra per evento</div>
              <div className="reviews-event-pills">
                <button
                  type="button"
                  className={`review-event-chip${!selectedSlug ? ' is-active' : ''}`}
                  onClick={() => selectEvent('')}
                >
                  Tutti gli eventi
                </button>
                {eventsWithStats.map((ev) => {
                  const isActive = selectedSlug === ev.slug;
                  return (
                    <button
                      key={ev.slug}
                      type="button"
                      className={`review-event-chip${isActive ? ' is-active' : ''}`}
                      onClick={() => selectEvent(isActive ? '' : ev.slug)}
                    >
                      <span className="review-event-chip-title">{ev.title}</span>
                      {ev.review_count > 0 && (
                        <span className="review-event-chip-badge">
                          ★ {Number(ev.average_rating).toFixed(1)} ({ev.review_count})
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              {activeEvent && (
                <div className="reviews-active-filter-bar mt-2">
                  <span>
                    Stai visualizzando le recensioni di: <strong>{activeEvent.title}</strong>
                  </span>
                  <button
                    type="button"
                    className="review-clear-btn"
                    onClick={() => selectEvent('')}
                  >
                    Mostra tutti ×
                  </button>
                </div>
              )}
            </div>
          )}

          <EventReviewsSection
            selectedSlug={selectedSlug}
            onSelectSlug={selectEvent}
            onSummaryLoaded={handleSummaryLoaded}
          />
        </Col>

        <Col lg={4} className="sheet-side">
          <PageAside activeTo="/recensioni" />
        </Col>
      </Row>
    </Container>
  );
}
