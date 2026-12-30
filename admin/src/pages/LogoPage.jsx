import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  ButtonGroup,
  Card,
  Col,
  Form,
  Modal,
  ProgressBar,
  Row,
  Spinner,
} from 'react-bootstrap';
import { api } from '../api/client';

const DEFAULT_LOGO_URL = '/assets/logo-villa-comunale.png';

const BG_MODES = [
  { id: 'paper', label: 'Sfondo Sito (Bianco)', style: { background: '#ffffff' } },
  {
    id: 'checker',
    label: 'Trasparenza',
    style: {
      backgroundImage:
        'linear-gradient(45deg, #e2e5e9 25%, transparent 25%), linear-gradient(-45deg, #e2e5e9 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e2e5e9 75%), linear-gradient(-45deg, transparent 75%, #e2e5e9 75%)',
      backgroundSize: '20px 20px',
      backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
      backgroundColor: '#f8f9fa',
    },
  },
  { id: 'dark', label: 'Sfondo Scuro', style: { background: '#1c2421' } },
];

export default function LogoPage() {
  const [logoUrl, setLogoUrl] = useState(DEFAULT_LOGO_URL);
  const [isCustom, setIsCustom] = useState(false);
  const [shape, setShape] = useState('circle');
  const [updatedAt, setUpdatedAt] = useState(null);
  const [naturalSize, setNaturalSize] = useState(null);
  const [bgMode, setBgMode] = useState('paper');
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [savingShape, setSavingShape] = useState(false);
  const [downloading, setDownloading] = useState('');
  const [zoomOpen, setZoomOpen] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const fileInputRef = useRef(null);

  async function loadConfig() {
    setLoading(true);
    setError('');
    try {
      const cfg = await api.get('/api/site-logo');
      if (cfg) {
        setLogoUrl(cfg.logoUrl || DEFAULT_LOGO_URL);
        setIsCustom(Boolean(cfg.isCustom));
        setShape(cfg.shape === 'free' ? 'free' : 'circle');
        setUpdatedAt(cfg.updatedAt || null);
      }
    } catch (err) {
      setError(err.message || 'Errore caricamento impostazioni logo');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadConfig();
  }, []);

  async function handleUploadLogo(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploading(true);
    setUploadProgress(0);
    setError('');
    setSuccessMsg('');
    try {
      const saved = await api.uploadLogoFile(file, {
        shape,
        onProgress: (pct) => setUploadProgress(pct),
      });
      setLogoUrl(saved.logoUrl || DEFAULT_LOGO_URL);
      setIsCustom(Boolean(saved.isCustom));
      if (saved.shape) setShape(saved.shape);
      setUpdatedAt(saved.updatedAt || new Date().toISOString());
      setSuccessMsg(
        'Nuovo logo caricato e pubblicato con successo! È già attivo nella testata del sito, nella favicon e sull’App mobile.'
      );
    } catch (err) {
      setError(err.message || 'Errore durante il caricamento del logo');
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  }

  async function handleChangeShape(nextShape) {
    if (nextShape === shape) return;
    setSavingShape(true);
    setError('');
    setSuccessMsg('');
    try {
      const saved = await api.put('/api/site-logo', { shape: nextShape });
      setShape(saved.shape === 'free' ? 'free' : 'circle');
      setSuccessMsg(
        nextShape === 'free'
          ? ' Impostata forma libera (senza taglio circolare): eventuali decorazioni esterne come cappelli, fiocchi o cornici restano visibili per intero.'
          : 'Impostata forma a medaglione rotondo nella testata.'
      );
    } catch (err) {
      setError(err.message || 'Errore salvataggio forma logo');
    } finally {
      setSavingShape(false);
    }
  }

  async function handleResetDefault() {
    if (!window.confirm('Ripristinare lo stemma classico originale della Villa Comunale?')) {
      return;
    }
    setUploading(true);
    setError('');
    setSuccessMsg('');
    try {
      const saved = await api.put('/api/site-logo', {
        logoUrl: DEFAULT_LOGO_URL,
        shape: 'circle',
      });
      setLogoUrl(saved.logoUrl || DEFAULT_LOGO_URL);
      setIsCustom(false);
      setShape('circle');
      setUpdatedAt(saved.updatedAt || null);
      setSuccessMsg('Stemma classico originale ripristinato con successo.');
    } catch (err) {
      setError(err.message || 'Errore ripristino logo originale');
    } finally {
      setUploading(false);
    }
  }

  async function handleDownload({ original = false, circle = false } = {}) {
    const key = `${original ? 'orig' : 'curr'}-${circle ? 'circle' : 'full'}`;
    setDownloading(key);
    setError('');
    try {
      const params = new URLSearchParams();
      if (original) params.set('original', '1');
      if (circle) params.set('circle', '1');
      const qs = params.toString();
      const endpoint = `/api/site-logo/download${qs ? `?${qs}` : ''}`;

      const res = await fetch(endpoint, { cache: 'no-store' });
      if (!res.ok) throw new Error('Impossibile scaricare il file del logo');
      const blob = await res.blob();
      const fileName = original
        ? circle
          ? 'logo-villa-comunale-originale-rotondo.png'
          : 'logo-villa-comunale-originale.png'
        : circle
          ? 'logo-villa-comunale-rotondo-trasparente.png'
          : 'logo-villa-comunale-lecce.png';

      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objUrl;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(objUrl), 5000);
    } catch (err) {
      setError(err.message || 'Errore durante il download del logo');
    } finally {
      setDownloading('');
    }
  }

  if (loading) {
    return (
      <div className="py-5 text-center">
        <Spinner animation="border" />
      </div>
    );
  }

  const activeBgObj = BG_MODES.find((b) => b.id === bgMode) || BG_MODES[0];
  const cacheBustedLogo = updatedAt
    ? `${logoUrl}${logoUrl.includes('?') ? '&' : '?'}t=${encodeURIComponent(updatedAt)}`
    : logoUrl;

  return (
    <div className="pb-5">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h1 className="h3 mb-1">Logo Ufficiale della Testata</h1>
          <p className="text-muted small mb-0">
            Scarica il logo ufficiale in PNG ad alta risoluzione per modificarlo (es. tema natalizio,
            festività o ricorrenze) e ricaricalo subito in testata.
          </p>
        </div>
        <Badge bg={isCustom ? 'danger' : 'secondary'} className="px-3 py-2">
          {isCustom ? 'Logo personalizzato attivo' : 'Stemma originale predefinito'}
        </Badge>
      </div>

      {error && (
        <Alert variant="danger" dismissible onClose={() => setError('')}>
          {error}
        </Alert>
      )}
      {successMsg && (
        <Alert variant="success" dismissible onClose={() => setSuccessMsg('')}>
          {successMsg}
        </Alert>
      )}

      {/* Card principale Scarica & Carica */}
      <Card className="mb-4 shadow-sm border-dark">
        <Card.Body>
          <Row className="g-4 align-items-center">
            <Col md={5} lg={4} className="text-center">
              <div
                onClick={() => setZoomOpen(true)}
                title="Clicca per ingrandire"
                style={{
                  ...activeBgObj.style,
                  width: 220,
                  height: 220,
                  margin: '0 auto',
                  borderRadius: 12,
                  border: '1px solid #ced4da',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: 16,
                  cursor: 'zoom-in',
                }}
              >
                <img
                  src={cacheBustedLogo}
                  alt="Logo Ufficiale La Villa Comunale"
                  onLoad={(e) => {
                    const { naturalWidth, naturalHeight } = e.currentTarget;
                    if (naturalWidth && naturalHeight) {
                      setNaturalSize(`${naturalWidth} × ${naturalHeight} px`);
                    }
                  }}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'contain',
                    borderRadius: shape === 'circle' ? '50%' : 0,
                  }}
                />
              </div>

              <div className="mt-2">
                <ButtonGroup size="sm">
                  {BG_MODES.map((m) => (
                    <Button
                      key={m.id}
                      variant={bgMode === m.id ? 'dark' : 'outline-secondary'}
                      onClick={() => setBgMode(m.id)}
                    >
                      {m.label}
                    </Button>
                  ))}
                </ButtonGroup>
              </div>
              <div className="text-muted small mt-1">
                {naturalSize ? `Risoluzione: ${naturalSize}` : 'Clicca sul logo per ingrandire'}
              </div>
            </Col>

            <Col md={7} lg={8}>
              <div
                className="text-uppercase fw-bold small mb-1"
                style={{ color: '#9e2a2b', letterSpacing: '0.06em' }}
              >
                Testata Sito Web · Favicon · App Mobile
              </div>
              <h2 className="h5 mb-2">Gestione Stemma / Logo «La Villa Comunale»</h2>
              <p className="text-muted small mb-3">
                1) Clicca su <strong>Scarica logo</strong> per salvare il file in <code>.png</code>{' '}
                senza perdita di qualità (puoi scaricare anche la versione già scontornata rotonda
                con sfondo trasparente, comodissima su Canva o Photoshop).
                <br />
                2) Modificalo come preferisci e clicca su <strong>Carica nuovo logo</strong> per
                aggiornarlo istantaneamente ovunque.
              </p>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                className="d-none"
                onChange={handleUploadLogo}
              />

              <div className="d-flex flex-wrap gap-2 mb-3">
                <Button
                  variant="danger"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {uploading ? 'Caricamento in corso…' : '📤 Carica nuovo logo'}
                </Button>

                <Button
                  variant="dark"
                  disabled={Boolean(downloading)}
                  onClick={() => handleDownload({ original: false, circle: false })}
                >
                  {downloading === 'curr-full'
                    ? 'Download…'
                    : '⬇ Scarica logo attuale (PNG)'}
                </Button>

                <Button
                  variant="outline-dark"
                  disabled={Boolean(downloading)}
                  onClick={() => handleDownload({ original: false, circle: true })}
                >
                  {downloading === 'curr-circle'
                    ? 'Download…'
                    : '⬇ Scarica rotondo trasparente (PNG)'}
                </Button>
              </div>

              {uploading && uploadProgress > 0 && (
                <ProgressBar
                  now={uploadProgress}
                  label={`${uploadProgress}%`}
                  animated
                  variant="danger"
                  className="mb-3"
                />
              )}

              {/* Scelta taglio circolare o forma libera */}
              <div className="p-3 rounded border bg-light mb-3">
                <div className="fw-semibold small mb-2">
                  Visualizzazione del logo in testata:
                </div>
                <div className="d-flex flex-wrap gap-3">
                  <Form.Check
                    type="radio"
                    id="logo-shape-circle"
                    name="logoShape"
                    disabled={savingShape}
                    checked={shape === 'circle'}
                    onChange={() => handleChangeShape('circle')}
                    label={
                      <span className="small">
                        <strong>Medaglione rotondo (predefinito)</strong> — ritaglia il contorno a
                        cerchio perfetto
                      </span>
                    }
                  />
                  <Form.Check
                    type="radio"
                    id="logo-shape-free"
                    name="logoShape"
                    disabled={savingShape}
                    checked={shape === 'free'}
                    onChange={() => handleChangeShape('free')}
                    label={
                      <span className="small">
                        <strong>Forma libera / trasparente</strong> — mostra anche eventuali
                        decorazioni fuori dal cerchio (es. cappello di Natale, fiocco, stelle)
                      </span>
                    }
                  />
                </div>
              </div>

              {isCustom && (
                <div className="d-flex flex-wrap gap-2 pt-1">
                  <Button
                    variant="outline-secondary"
                    size="sm"
                    disabled={Boolean(downloading)}
                    onClick={() => handleDownload({ original: true, circle: false })}
                  >
                    ⬇ Scarica stemma originale pulito
                  </Button>
                  <Button
                    variant="outline-danger"
                    size="sm"
                    disabled={uploading}
                    onClick={handleResetDefault}
                  >
                    ↺ Ripristina stemma originale in testata
                  </Button>
                </div>
              )}
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {/* Anteprima reale della testata */}
      <Card className="shadow-sm">
        <Card.Header className="bg-white fw-semibold">
          Anteprima in tempo reale della Testata del Sito
        </Card.Header>
        <Card.Body className="py-4" style={{ background: '#ffffff' }}>
          <div
            style={{
              maxWidth: 880,
              margin: '0 auto',
              textAlign: 'center',
              padding: '8px 12px',
            }}
          >
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr auto 1fr',
                alignItems: 'center',
                gap: '16px',
              }}
            >
              <div
                style={{
                  textAlign: 'right',
                  fontFamily: 'Georgia, "Times New Roman", serif',
                  fontWeight: 700,
                  fontSize: 'clamp(1.35rem, 3.2vw, 2.5rem)',
                  letterSpacing: '0.03em',
                  color: '#181512',
                }}
              >
                LA VILLA
              </div>
              <img
                src={cacheBustedLogo}
                alt="Anteprima testata"
                style={{
                  width: 124,
                  height: 124,
                  objectFit: 'contain',
                  borderRadius: shape === 'circle' ? '50%' : 0,
                  display: 'block',
                }}
              />
              <div
                style={{
                  textAlign: 'left',
                  fontFamily: 'Georgia, "Times New Roman", serif',
                  fontWeight: 700,
                  fontSize: 'clamp(1.35rem, 3.2vw, 2.5rem)',
                  letterSpacing: '0.03em',
                  color: '#181512',
                }}
              >
                COMUNALE
              </div>
            </div>
            <div
              style={{
                height: 2,
                background: '#181512',
                margin: '10px auto 8px',
                maxWidth: 780,
              }}
            />
            <div
              className="text-muted text-uppercase"
              style={{ fontSize: '0.72rem', letterSpacing: '0.2em' }}
            >
              Notizie · Eventi · Vita cittadina
            </div>
          </div>
        </Card.Body>
      </Card>

      <Modal show={zoomOpen} onHide={() => setZoomOpen(false)} centered size="lg">
        <Modal.Header closeButton>
          <Modal.Title className="h6">Anteprima ingrandita del Logo</Modal.Title>
        </Modal.Header>
        <Modal.Body className="text-center p-4" style={activeBgObj.style}>
          <img
            src={cacheBustedLogo}
            alt="Logo ingrandito"
            style={{
              maxWidth: '100%',
              maxHeight: '72vh',
              objectFit: 'contain',
              borderRadius: shape === 'circle' ? '50%' : 0,
            }}
          />
        </Modal.Body>
        <Modal.Footer>
          <Button
            variant="dark"
            onClick={() => handleDownload({ original: false, circle: false })}
          >
            ⬇ Scarica PNG
          </Button>
          <Button variant="secondary" onClick={() => setZoomOpen(false)}>
            Chiudi
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}
