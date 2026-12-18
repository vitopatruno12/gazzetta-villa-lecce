import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiGet, apiPost } from '../api/client';
import { useClientAuth } from '../auth/ClientAuth';

const RATING_LABELS = {
  1: '1 · Da migliorare',
  2: '2 · Discreto',
  3: '3 · Buono',
  4: '4 · Ottimo',
  5: '5 · Straordinario',
};

export function StarDisplay({ value = 0, size = 16 }) {
  const rounded = Math.round(Number(value) * 2) / 2;
  return (
    <span className="review-stars" aria-label={`Valutazione ${value} su 5`}>
      {[1, 2, 3, 4, 5].map((n) => {
        const filled = rounded >= n;
        const half = !filled && rounded >= n - 0.5;
        return (
          <svg
            key={n}
            viewBox="0 0 24 24"
            width={size}
            height={size}
            className={`review-star-icon${filled ? ' is-filled' : half ? ' is-half' : ''}`}
            aria-hidden="true"
          >
            <path d="M12 2.4l2.92 5.92 6.53.95-4.72 4.6 1.11 6.5L12 17.3l-5.84 3.07 1.11-6.5-4.72-4.6 6.53-.95L12 2.4z" />
          </svg>
        );
      })}
    </span>
  );
}

function initialsOf(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return 'VC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function EventReviewsSection({
  fixedSlug = '',
  fixedTitle = '',
  selectedSlug = '',
  onSelectSlug,
  onSummaryLoaded,
}) {
  const { user } = useClientAuth();
  const activeSlug = fixedSlug || selectedSlug || '';

  const [reviews, setReviews] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    average: 0,
    stars_5: 0,
    stars_4: 0,
    stars_3: 0,
    stars_2: 0,
    stars_1: 0,
  });
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  const defaultAuthor = user
    ? [user.first_name, user.last_name].filter(Boolean).join(' ') || user.company_name || ''
    : '';

  const [formSlug, setFormSlug] = useState(fixedSlug || selectedSlug || '');
  const [authorName, setAuthorName] = useState(defaultAuthor);
  const [authorEmail, setAuthorEmail] = useState(user?.email || '');
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (defaultAuthor && !authorName) setAuthorName(defaultAuthor);
    if (user?.email && !authorEmail) setAuthorEmail(user.email);
  }, [defaultAuthor, user, authorName, authorEmail]);

  useEffect(() => {
    if (fixedSlug) {
      setFormSlug(fixedSlug);
    } else if (selectedSlug) {
      setFormSlug(selectedSlug);
    }
  }, [fixedSlug, selectedSlug]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const qs = activeSlug ? `?slug=${encodeURIComponent(activeSlug)}&limit=80` : '?limit=80';
      const data = await apiGet(`/api/reviews${qs}`);
      setReviews(Array.isArray(data.reviews) ? data.reviews : []);
      const nextSummary = data.summary || { total: 0, average: 0 };
      setSummary(nextSummary);
      const evList = (Array.isArray(data.events) ? data.events : []).filter(
        (ev) => ev?.slug && ev.slug !== 'video-sidebar-home' && ev.slug !== 'trh-this'
      );
      setEvents(evList);
      if (!fixedSlug && !selectedSlug && evList.length > 0) {
        setFormSlug((curr) => curr || evList[0].slug);
      }
      if (onSummaryLoaded) onSummaryLoaded(nextSummary, evList);
    } catch {
      setReviews([]);
    } finally {
      setLoading(false);
    }
  }, [activeSlug, fixedSlug, selectedSlug, onSummaryLoaded]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    const targetSlug = fixedSlug || formSlug;
    if (!targetSlug) {
      setError('Seleziona l’evento che desideri recensire.');
      return;
    }
    if (!privacyAccepted) {
      setError('Accetta l’Informativa sulla Privacy per pubblicare la recensione.');
      return;
    }
    setSubmitting(true);
    try {
      await apiPost('/api/reviews', {
        article_slug: targetSlug,
        author_name: authorName,
        author_email: authorEmail,
        rating,
        title,
        comment,
      });
      setTitle('');
      setComment('');
      setRating(5);
      setPrivacyAccepted(false);
      setSuccessMsg('Grazie! La tua recensione è stata pubblicata con successo.');
      await loadData();
    } catch (err) {
      setError(err.message || 'Impossibile inviare la recensione.');
    } finally {
      setSubmitting(false);
    }
  }

  const activeStarPreview = hoverRating || rating;

  return (
    <section id="recensioni" className="event-reviews-section" aria-label="Recensioni degli eventi">
      <div className="event-reviews-header">
        <div>
          <div className="section-kicker">La voce dei visitatori · Villa Comunale di Lecce</div>
          <h2 className="event-reviews-heading">
            {fixedTitle ? `Recensioni · ${fixedTitle}` : 'Recensioni degli Eventi in Villa'}
          </h2>
        </div>
        {fixedSlug && (
          <Link to="/recensioni" className="review-all-link">
            Tutte le recensioni degli eventi →
          </Link>
        )}
      </div>

      <div className="event-reviews-overview">
        <div className="event-reviews-score-box">
          <div className="event-reviews-avg">
            {summary.total > 0 ? Number(summary.average).toFixed(1) : '—'}
          </div>
          <StarDisplay value={summary.total > 0 ? summary.average : 5} size={20} />
          <div className="event-reviews-count">
            {summary.total === 0
              ? 'Ancora nessuna recensione'
              : summary.total === 1
                ? 'Basato su 1 recensione'
                : `Basato su ${summary.total} recensioni`}
          </div>
        </div>

        <div className="event-reviews-bars">
          {[5, 4, 3, 2, 1].map((star) => {
            const count = Number(summary[`stars_${star}`] || 0);
            const pct = summary.total > 0 ? Math.round((count / summary.total) * 100) : 0;
            return (
              <div key={star} className="review-bar-row">
                <span className="review-bar-label">{star} ★</span>
                <div className="review-bar-track" aria-hidden="true">
                  <div className="review-bar-fill" style={{ width: `${pct}%` }} />
                </div>
                <span className="review-bar-num">{count}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="event-reviews-grid">
        <form className="event-review-form" onSubmit={handleSubmit}>
          <div className="section-kicker mb-1">Scrivi una recensione</div>
          <h3 className="event-review-form-title">
            {fixedTitle ? 'Hai partecipato a questo evento?' : 'Recensisci un evento della Villa'}
          </h3>
          <p className="event-review-form-sub">
            Condividi la tua esperienza con famiglie, cittadini e visitatori dei Giardini Giuseppe Garibaldi.
          </p>

          {!fixedSlug && (
            <div className="mb-3">
              <label htmlFor="review-event-select" className="review-label">
                Evento da recensire *
              </label>
              <select
                id="review-event-select"
                className="form-select review-input"
                value={formSlug}
                onChange={(e) => {
                  setFormSlug(e.target.value);
                  if (onSelectSlug && selectedSlug) {
                    onSelectSlug(e.target.value);
                  }
                }}
                required
              >
                <option value="">Seleziona un evento…</option>
                {events.map((ev) => (
                  <option key={ev.slug} value={ev.slug}>
                    {ev.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="mb-3">
            <span className="review-label d-block">La tua valutazione *</span>
            <div
              className="review-star-picker"
              role="radiogroup"
              aria-label="Scegli da 1 a 5 stelle"
              onMouseLeave={() => setHoverRating(0)}
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={rating === n}
                  aria-label={`${n} stelle`}
                  className={`review-star-btn${activeStarPreview >= n ? ' is-active' : ''}`}
                  onMouseEnter={() => setHoverRating(n)}
                  onClick={() => setRating(n)}
                >
                  ★
                </button>
              ))}
              <span className="review-rating-caption">{RATING_LABELS[activeStarPreview]}</span>
            </div>
          </div>

          <div className="row g-2 mb-3">
            <div className="col-sm-6">
              <label htmlFor="review-author" className="review-label">
                Il tuo nome *
              </label>
              <input
                id="review-author"
                type="text"
                className="form-control review-input"
                placeholder="Es. Marco R."
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                maxLength={80}
                required
              />
            </div>
            <div className="col-sm-6">
              <label htmlFor="review-email" className="review-label">
                Email (facoltativa, non visibile)
              </label>
              <input
                id="review-email"
                type="email"
                className="form-control review-input"
                placeholder="nome@esempio.it"
                value={authorEmail}
                onChange={(e) => setAuthorEmail(e.target.value)}
                maxLength={140}
              />
            </div>
          </div>

          <div className="mb-3">
            <label htmlFor="review-title" className="review-label">
              Titolo in breve (facoltativo)
            </label>
            <input
              id="review-title"
              type="text"
              className="form-control review-input"
              placeholder="Es. Bellissima serata in famiglia!"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={120}
            />
          </div>

          <div className="mb-3">
            <label htmlFor="review-comment" className="review-label">
              La tua recensione *
            </label>
            <textarea
              id="review-comment"
              className="form-control review-input"
              rows={4}
              placeholder="Racconta cosa ti è piaciuto dell’evento, l’atmosfera in Villa, l’organizzazione…"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              minLength={5}
              maxLength={1500}
              required
            />
          </div>

          <div className="form-check mb-3">
            <input
              id="review-privacy"
              type="checkbox"
              className="form-check-input"
              checked={privacyAccepted}
              onChange={(e) => setPrivacyAccepted(e.target.checked)}
              required
            />
            <label className="form-check-label small" htmlFor="review-privacy">
              Accetto l’<Link to="/privacy">Informativa sulla Privacy</Link> e dichiaro che il
              commento rispetta le regole di correttezza (contenuti offensivi o spam vengono
              rimossi dalla redazione). *
            </label>
          </div>

          {error && <div className="review-alert review-alert-error">{error}</div>}
          {successMsg && <div className="review-alert review-alert-ok">{successMsg}</div>}

          <button type="submit" className="paper-button w-100" disabled={submitting}>
            {submitting ? 'Pubblicazione in corso…' : 'Pubblica recensione'}
          </button>
        </form>

        <div className="event-reviews-list-col">
          {loading ? (
            <p className="text-muted py-3">Caricamento recensioni…</p>
          ) : reviews.length === 0 ? (
            <div className="event-reviews-empty">
              <h4>Sii il primo a lasciare una recensione</h4>
              <p className="mb-0">
                Non ci sono ancora recensioni per{' '}
                {fixedTitle ? <strong>{fixedTitle}</strong> : 'questa selezione'}. Racconta la tua
                esperienza usando il modulo qui accanto!
              </p>
            </div>
          ) : (
            <ul className="list-unstyled event-reviews-list mb-0">
              {reviews.map((rev) => (
                <li key={rev.id} className="event-review-card">
                  <div className="event-review-card-top">
                    <div className="event-review-author">
                      <span className="event-review-avatar" aria-hidden="true">
                        {initialsOf(rev.author_name)}
                      </span>
                      <div>
                        <strong className="event-review-name">{rev.author_name}</strong>
                        <span className="event-review-date">
                          {new Date(rev.created_at).toLocaleDateString('it-IT', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                          })}
                        </span>
                      </div>
                    </div>
                    <StarDisplay value={rev.rating} size={15} />
                  </div>

                  {!fixedSlug && rev.event_title && (
                    <div className="event-review-event-pill-wrap">
                      <Link
                        to={`/articolo/${rev.article_slug}`}
                        className="event-review-event-pill"
                      >
                        Evento: {rev.event_title} →
                      </Link>
                    </div>
                  )}

                  {rev.title && <h4 className="event-review-title">{rev.title}</h4>}
                  <p className="event-review-body mb-0">{rev.comment}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
