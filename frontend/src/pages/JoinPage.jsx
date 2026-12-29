import { useState } from 'react';
import { Container } from 'react-bootstrap';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { apiPost } from '../api/client';
import { useClientAuth } from '../auth/ClientAuth';
import SeoHead from '../components/SeoHead';

const EMPTY = {
  first_name: '',
  last_name: '',
  company_name: '',
  vat_number: '',
  city: '',
  address: '',
  email: '',
  password: '',
  communication: '',
};

export default function JoinPage() {
  const { user, login } = useClientAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  if (user?.role === 'cliente') return <Navigate to="/profilo" replace />;

  function setField(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function onSubmit(event) {
    event.preventDefault();
    setError('');
    if (!privacyAccepted) {
      setError('Devi prendere visione e accettare l’Informativa sulla Privacy per registrarti.');
      return;
    }
    setPending(true);
    try {
      const session = await apiPost('/api/auth/register', form);
      login(session);
      navigate('/profilo');
    } catch (err) {
      setError(err.message);
    } finally {
      setPending(false);
    }
  }

  return (
    <Container className="py-4">
      <SeoHead
        title="Registrazione e Comunicazioni – Villa Comunale di Lecce"
        description="Registrati e invia una comunicazione alla Villa Comunale di Lecce: richieste, proposte e messaggi per la redazione."
        canonicalPath="/adesione"
      />
      <div className="info-page">
      <div className="section-kicker">Registrazione</div>
      <h1 className="page-title">Registrazione e comunicazioni</h1>
      <p className="social-lead">
        Inserisci i dati dell’attività e invia una comunicazione. Dopo l’invio trovi tutto nel
        profilo cliente.
      </p>
      <form className="paper-form" onSubmit={onSubmit}>
        <div className="paper-form-grid">
          <div>
            <label htmlFor="join-first">Nome</label>
            <input
              id="join-first"
              className="form-control"
              value={form.first_name}
              onChange={(event) => setField('first_name', event.target.value)}
              required
            />
          </div>
          <div>
            <label htmlFor="join-last">Cognome</label>
            <input
              id="join-last"
              className="form-control"
              value={form.last_name}
              onChange={(event) => setField('last_name', event.target.value)}
              required
            />
          </div>
        </div>
        <label htmlFor="join-company">Ragione sociale</label>
        <input
          id="join-company"
          className="form-control"
          value={form.company_name}
          onChange={(event) => setField('company_name', event.target.value)}
          required
        />
        <label htmlFor="join-vat">Partita IVA</label>
        <input
          id="join-vat"
          className="form-control"
          inputMode="numeric"
          value={form.vat_number}
          onChange={(event) => setField('vat_number', event.target.value)}
          required
        />
        <label htmlFor="join-city">Città</label>
        <input
          id="join-city"
          className="form-control"
          value={form.city}
          onChange={(event) => setField('city', event.target.value)}
          required
        />
        <label htmlFor="join-address">Indirizzo</label>
        <input
          id="join-address"
          className="form-control"
          value={form.address}
          onChange={(event) => setField('address', event.target.value)}
          required
        />
        <label htmlFor="join-email">Email</label>
        <input
          id="join-email"
          className="form-control"
          type="email"
          autoComplete="email"
          value={form.email}
          onChange={(event) => setField('email', event.target.value)}
          required
        />
        <label htmlFor="join-password">Password</label>
        <input
          id="join-password"
          className="form-control"
          type="password"
          autoComplete="new-password"
          value={form.password}
          onChange={(event) => setField('password', event.target.value)}
          required
        />

        <div className="join-adesione">
          <h2 className="join-adesione-title">Invia una comunicazione</h2>
          <p className="join-adesione-lead">
            Scrivi qui la tua comunicazione alla Villa Comunale: richieste, informazioni o proposte
            verranno inviate direttamente a <strong>info@villacomunalelecce.it</strong>.
          </p>
          <label htmlFor="join-communication">Comunicazione</label>
          <textarea
            id="join-communication"
            className="form-control"
            rows={6}
            value={form.communication}
            onChange={(event) => setField('communication', event.target.value)}
            placeholder="Scrivi la comunicazione da inviare…"
            required
          />
        </div>

        <div className="form-check my-3">
          <input
            id="join-privacy"
            type="checkbox"
            className="form-check-input"
            checked={privacyAccepted}
            onChange={(e) => setPrivacyAccepted(e.target.checked)}
            required
          />
          <label className="form-check-label small" htmlFor="join-privacy">
            Ho letto l’<Link to="/privacy">Informativa sulla Privacy</Link> e acconsento al
            trattamento dei dati personali per la registrazione Area Cliente e la gestione della
            comunicazione inviata. *
          </label>
        </div>

        {error && <p className="paper-form-error">{error}</p>}
        <button className="paper-button" type="submit" disabled={pending}>
          {pending ? 'Invio…' : 'Invia comunicazione e registrati'}
        </button>
      </form>
      <p className="paper-form-note">
        Hai già un profilo? <Link to="/accedi" className="fw-bold">Torna al Login</Link>
      </p>
      <p className="paper-form-note small text-muted mt-1">
        Subito dopo la registrazione potrai gestire o cancellare il profilo in autonomia dalla
        sezione <strong>Eliminazione account</strong> nella tua Pagina Personale o su{' '}
        <Link to="/eliminazione-account">villacomunalelecce.it/eliminazione-account</Link>.
      </p>
      </div>
    </Container>
  );
}
