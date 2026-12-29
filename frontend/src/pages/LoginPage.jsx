import { useState } from 'react';
import { Container } from 'react-bootstrap';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { apiPost } from '../api/client';
import { useClientAuth } from '../auth/ClientAuth';
import SeoHead from '../components/SeoHead';

export default function LoginPage() {
  const { user, login } = useClientAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  if (user?.role === 'cliente') return <Navigate to="/profilo" replace />;

  async function onSubmit(event) {
    event.preventDefault();
    setError('');
    setPending(true);
    try {
      const session = await apiPost('/api/auth/login', { email, password });
      if (session.user.role !== 'cliente') {
        setError('Questo accesso è riservato ai clienti. Usa il modulo di registrazione.');
        return;
      }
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
      <SeoHead title="Login" noindex />
      <div className="info-page">
        <div className="section-kicker">Area Cliente</div>
        <h1 className="page-title">Login</h1>
        <p className="social-lead">Inserisci le tue credenziali per accedere al tuo profilo.</p>
        <form className="paper-form" onSubmit={onSubmit}>
          <label htmlFor="login-email">Email</label>
          <input
            id="login-email"
            className="form-control"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
          <label htmlFor="login-password">Password</label>
          <input
            id="login-password"
            className="form-control"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
          {error && <p className="paper-form-error">{error}</p>}
          <button className="paper-button" type="submit" disabled={pending}>
            {pending ? 'Accesso…' : 'Login'}
          </button>
        </form>
        <p className="paper-form-note">
          Non sei ancora registrato?{' '}
          <Link to="/adesione" className="fw-bold">
            Registrati
          </Link>
        </p>
        <p className="paper-form-note small text-muted mt-1">
          Dopo l’accesso troverai nella tua Pagina Personale anche la sezione{' '}
          <strong>Eliminazione account</strong>, oppure puoi consultarla direttamente qui:{' '}
          <Link to="/eliminazione-account" className="fw-semibold">
            Eliminazione account e dati personali
          </Link>
        </p>
      </div>
    </Container>
  );
}
