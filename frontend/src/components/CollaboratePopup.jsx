import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiPost } from '../api/client';
import { CONTACT_EMAIL } from '../data/social';

const SESSION_POPUP_KEY = 'villa_collaborate_popup_seen_v1';

export const COLLAB_CATEGORIES = [
  'Richiesta Informazioni',
  'Musica Live · Band & Artisti',
  'Mercatini & Artigianato',
  'Laboratori & Attività Bambini',
  'Yoga, Sport & Benessere',
  'Partner & Sponsorizzazioni',
  'Redazione, Foto & Associazioni',
];

export function openCollaboratePopup(defaultCategory = '') {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent('villa:open-collaborate', {
      detail: { category: defaultCategory },
    })
  );
}

export default function CollaboratePopup() {
  const [open, setOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const [organization, setOrganization] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [category, setCategory] = useState('Musica Live · Band & Artisti');
  const [message, setMessage] = useState('');
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedData, setSubmittedData] = useState(null);

  useEffect(() => {
    const onOpenEvent = (event) => {
      const cat = event?.detail?.category;
      if (cat && COLLAB_CATEGORIES.includes(cat)) {
        setCategory(cat);
      }
      setSubmittedData(null);
      setError('');
      setOpen(true);
      try {
        sessionStorage.setItem(SESSION_POPUP_KEY, '1');
      } catch {
        // ignore storage errors
      }
    };
    window.addEventListener('villa:open-collaborate', onOpenEvent);
    return () => window.removeEventListener('villa:open-collaborate', onOpenEvent);
  }, []);

  useEffect(() => {
    let alreadySeen = false;
    try {
      alreadySeen = sessionStorage.getItem(SESSION_POPUP_KEY) === '1';
    } catch {
      alreadySeen = false;
    }
    if (alreadySeen) return undefined;

    const timer = setInterval(() => {
      const otherModalOpen = Boolean(
        document.querySelector('.upcoming-modal-backdrop, .media-lightbox, .modal.show')
      );
      if (otherModalOpen) return;

      clearInterval(timer);
      setOpen(true);
      try {
        sessionStorage.setItem(SESSION_POPUP_KEY, '1');
      } catch {
        // ignore storage errors
      }
    }, 9500);

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!privacyAccepted) {
      setError('Spunta il consenso all’Informativa sulla Privacy per inviare il messaggio.');
      return;
    }
    setSubmitting(true);
    const snapshot = {
      fullName,
      organization,
      email,
      phone,
      category,
      message,
    };
    try {
      const res = await apiPost('/api/collaborations', {
        full_name: fullName,
        organization,
        email,
        phone,
        category,
        message,
      });
      setSubmittedData({
        ...snapshot,
        emailSent: Boolean(res?.email_sent),
      });
      setFullName('');
      setOrganization('');
      setEmail('');
      setPhone('');
      setMessage('');
      setPrivacyAccepted(false);
    } catch (err) {
      setError(err.message || 'Errore durante l’invio della richiesta.');
    } finally {
      setSubmitting(false);
    }
  }

  const mailtoHref = submittedData
    ? `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
        `[Villa Comunale Lecce] ${submittedData.category} — ${submittedData.fullName}`
      )}&body=${encodeURIComponent(
        [
          `Ambito: ${submittedData.category}`,
          `Nome e Cognome: ${submittedData.fullName}`,
          submittedData.organization ? `Realtà / Azienda: ${submittedData.organization}` : '',
          `Email: ${submittedData.email}`,
          submittedData.phone ? `Telefono: ${submittedData.phone}` : '',
          '',
          submittedData.message,
        ]
          .filter(Boolean)
          .join('\n')
      )}`
    : `mailto:${CONTACT_EMAIL}`;

  return (
    <>
      <button
        type="button"
        className="collab-floating-btn"
        onClick={() => openCollaboratePopup()}
        aria-label="Collabora o richiedi informazioni alla Villa Comunale di Lecce"
      >
        <span className="collab-floating-dot" aria-hidden="true" />
        <span>Collabora · Info</span>
      </button>

      {open && (
        <div
          className="collab-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Collabora o richiedi informazioni alla Villa Comunale di Lecce"
          onClick={() => setOpen(false)}
        >
          <div className="collab-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="collab-modal-header">
              <div>
                <div className="collab-modal-kicker">
                  Giardini Pubblici Giuseppe Garibaldi · {CONTACT_EMAIL}
                </div>
                <h2 className="collab-modal-heading">Collabora con noi & Richiedi Informazioni</h2>
              </div>
              <button
                type="button"
                className="upcoming-modal-close"
                aria-label="Chiudi finestra collaborazioni e informazioni"
                onClick={() => setOpen(false)}
              >
                ×
              </button>
            </div>

            <div className="collab-modal-body">
              {submittedData ? (
                <div className="collab-success-box">
                  <div className="collab-success-badge">Richiesta registrata</div>
                  <h3>Grazie per averci scritto!</h3>
                  <p>
                    La tua comunicazione è stata inviata a{' '}
                    <strong>{CONTACT_EMAIL}</strong> e presa in carico dallo staff della{' '}
                    <strong>Villa Comunale di Lecce</strong>. Ti risponderemo al più presto ai
                    recapiti indicati.
                  </p>
                  {!submittedData.emailSent && (
                    <p className="small mb-3">
                      <a href={mailtoHref} className="fw-bold text-decoration-underline">
                        Clicca qui se desideri inviare anche una copia diretta dalla tua posta a{' '}
                        {CONTACT_EMAIL} →
                      </a>
                    </p>
                  )}
                  <div className="d-flex flex-wrap gap-2 justify-content-center">
                    <button
                      type="button"
                      className="paper-button"
                      onClick={() => setOpen(false)}
                    >
                      Torna al sito
                    </button>
                    <button
                      type="button"
                      className="upcoming-dismiss-btn"
                      onClick={() => setSubmittedData(null)}
                    >
                      Invia un altro messaggio
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <p className="collab-modal-lead">
                    Proposte di collaborazione, eventi, laboratori, mercatini, partnership o
                    richieste di informazioni: ogni messaggio arriva direttamente a{' '}
                    <a href={`mailto:${CONTACT_EMAIL}`} className="fw-bold text-decoration-underline">
                      {CONTACT_EMAIL}
                    </a>
                    .
                  </p>

                  <form onSubmit={handleSubmit} className="collab-form">
                    <div className="mb-3">
                      <span className="review-label d-block mb-1">Scegli l’argomento *</span>
                      <div className="collab-category-grid">
                        {COLLAB_CATEGORIES.map((cat) => (
                          <button
                            key={cat}
                            type="button"
                            className={`collab-cat-chip${category === cat ? ' is-active' : ''}`}
                            onClick={() => setCategory(cat)}
                          >
                            {cat}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="row g-2 mb-2">
                      <div className="col-sm-6">
                        <label htmlFor="collab-name" className="review-label">
                          Nome e Cognome *
                        </label>
                        <input
                          id="collab-name"
                          type="text"
                          className="form-control review-input"
                          placeholder="Il tuo nome e cognome"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          maxLength={100}
                          required
                        />
                      </div>
                      <div className="col-sm-6">
                        <label htmlFor="collab-org" className="review-label">
                          Band / Associazione / Azienda
                        </label>
                        <input
                          id="collab-org"
                          type="text"
                          className="form-control review-input"
                          placeholder="Facoltativo"
                          value={organization}
                          onChange={(e) => setOrganization(e.target.value)}
                          maxLength={120}
                        />
                      </div>
                    </div>

                    <div className="row g-2 mb-2">
                      <div className="col-sm-6">
                        <label htmlFor="collab-email" className="review-label">
                          La tua Email *
                        </label>
                        <input
                          id="collab-email"
                          type="email"
                          className="form-control review-input"
                          placeholder="nome@email.it"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          maxLength={140}
                          required
                        />
                      </div>
                      <div className="col-sm-6">
                        <label htmlFor="collab-phone" className="review-label">
                          Telefono / WhatsApp
                        </label>
                        <input
                          id="collab-phone"
                          type="tel"
                          className="form-control review-input"
                          placeholder="Es. 333 1234567"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          maxLength={40}
                        />
                      </div>
                    </div>

                    <div className="mb-3">
                      <label htmlFor="collab-message" className="review-label">
                        Messaggio / Proposta per {CONTACT_EMAIL} *
                      </label>
                      <textarea
                        id="collab-message"
                        className="form-control review-input"
                        rows={3}
                        placeholder="Scrivi qui la tua richiesta di informazioni o la tua proposta di collaborazione…"
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        minLength={8}
                        maxLength={2500}
                        required
                      />
                    </div>

                    <div className="form-check mb-3">
                      <input
                        id="collab-privacy"
                        type="checkbox"
                        className="form-check-input"
                        checked={privacyAccepted}
                        onChange={(e) => setPrivacyAccepted(e.target.checked)}
                        required
                      />
                      <label className="form-check-label small" htmlFor="collab-privacy">
                        Ho letto l’
                        <Link to="/privacy" onClick={() => setOpen(false)}>
                          Informativa sulla Privacy
                        </Link>{' '}
                        e acconsento al trattamento dei dati inseriti per ricevere riscontro. *
                      </label>
                    </div>

                    {error && <div className="review-alert review-alert-error">{error}</div>}

                    <div className="collab-modal-actions">
                      <button type="submit" className="paper-button" disabled={submitting}>
                        {submitting ? 'Invio in corso…' : `Invia a ${CONTACT_EMAIL}`}
                      </button>
                      <Link
                        to="/fai-pubblicita"
                        className="collab-secondary-link"
                        onClick={() => setOpen(false)}
                      >
                        Spazi sponsor & pubblicità →
                      </Link>
                    </div>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
