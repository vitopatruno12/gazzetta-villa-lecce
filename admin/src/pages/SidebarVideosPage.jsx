import { useEffect, useMemo, useState } from 'react';
import { Alert, Button, Form, Spinner, Table } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { api, uploadFile } from '../api/client';

export const SIDEBAR_VIDEOS_SLUG = 'video-sidebar-home';

function parseArrayField(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.filter(Boolean);
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
  } catch {
    return [];
  }
}

function videoEntriesOf(row) {
  if (!row) return [];
  const urls = [row.video_url, ...parseArrayField(row.video_urls)]
    .map((u) => String(u || '').trim())
    .filter(Boolean);
  return [...new Set(urls)];
}

function labelFromUrl(url, index) {
  try {
    const parts = String(url).split('/').filter(Boolean);
    const eventiIdx = parts.indexOf('eventi');
    if (eventiIdx >= 0 && parts[eventiIdx + 1]) {
      return parts[eventiIdx + 1]
        .replace(/-/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());
    }
    const file = parts[parts.length - 1] || '';
    const base = file.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
    if (base) return base.replace(/\b\w/g, (c) => c.toUpperCase());
  } catch {
    /* ignore */
  }
  return `Video ${index + 1}`;
}

function posterGuess(url) {
  if (!url || !/\.mp4$/i.test(url)) return '';
  return url.replace(/\.mp4$/i, '-poster.jpg');
}

export default function SidebarVideosPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [row, setRow] = useState(null);
  const [videos, setVideos] = useState([]);
  const [newLink, setNewLink] = useState('');
  const [creating, setCreating] = useState(false);
  const [otherSidebarVideos, setOtherSidebarVideos] = useState([]);

  const load = () =>
    api
      .get('/api/articles/admin/all')
      .then((rows) => {
        const list = Array.isArray(rows) ? rows : [];
        const found = list.find((r) => r.slug === SIDEBAR_VIDEOS_SLUG) || null;
        setRow(found);
        setVideos(videoEntriesOf(found));

        // Altri video sulle schede evento (per riferimento / pulizia)
        const extras = [];
        const seen = new Set(entries);
        for (const art of list) {
          if (art.slug === SIDEBAR_VIDEOS_SLUG) continue;
          if (art.status !== 'published') continue;
          const urls = [art.video_url, ...parseArrayField(art.video_urls)].filter(Boolean);
          urls.forEach((url) => {
            if (seen.has(url)) return;
            seen.add(url);
            extras.push({
              url,
              title: art.title,
              slug: art.slug,
              articleId: art.id,
            });
          });
        }
        setOtherSidebarVideos(extras.slice(0, 40));
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
  }, []);

  const publishedCount = videos.length;

  const previewRows = useMemo(
    () =>
      videos.map((url, index) => ({
        url,
        index,
        title: labelFromUrl(url, index),
        poster: posterGuess(url),
      })),
    [videos]
  );

  async function createSection() {
    setCreating(true);
    setError('');
    try {
      const created = await api.post('/api/articles', {
        slug: SIDEBAR_VIDEOS_SLUG,
        title: 'Video sidebar Home',
        subtitle: 'Video in evidenza nella colonna destra della Home',
        body: 'Sezione tecnica per i video della sidebar Home.',
        type: 'evento',
        status: 'published',
        location: 'Villa Comunale di Lecce',
        cover_url: '',
        video_url: '',
        gallery_urls: [],
        video_urls: [],
      });
      setLoading(true);
      await load();
      if (created?.id) {
        setNotice('Sezione creata. Ora puoi caricare i video qui sotto.');
      }
    } catch (e) {
      try {
        setLoading(true);
        await load();
        setError(e.message || 'Impossibile creare la sezione.');
      } catch {
        setError(e.message);
      }
    } finally {
      setCreating(false);
    }
  }

  async function saveVideos(nextList, successMsg) {
    if (!row?.id) {
      setError('Sezione sidebar assente: creala prima.');
      return;
    }
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const unique = [...new Set(nextList.map((u) => String(u || '').trim()).filter(Boolean))];
      const updated = await api.put(`/api/articles/${row.id}`, {
        title: row.title || 'Video sidebar Home',
        subtitle: row.subtitle || '',
        body: row.body || '',
        type: 'evento',
        status: 'published',
        location: row.location || 'Villa Comunale di Lecce',
        cover_url: row.cover_url || '',
        video_url: unique[0] || '',
        video_urls: unique,
        gallery_urls: parseArrayField(row.gallery_urls),
      });
      setRow(updated || { ...row, video_url: unique[0] || '', video_urls: JSON.stringify(unique) });
      setVideos(unique);
      setNotice(successMsg || `Elenco aggiornato: ${unique.length} video in sidebar.`);
    } catch (e) {
      setError(e.message || 'Salvataggio fallito');
    } finally {
      setSaving(false);
    }
  }

  function removeAt(index) {
    const next = videos.filter((_, i) => i !== index);
    saveVideos(next, 'Video rimosso dalla sidebar.');
  }

  function move(index, dir) {
    const j = index + dir;
    if (j < 0 || j >= videos.length) return;
    const next = [...videos];
    const tmp = next[index];
    next[index] = next[j];
    next[j] = tmp;
    saveVideos(next, 'Ordine aggiornato.');
  }

  function addLink() {
    const clean = newLink.trim();
    if (!clean) return;
    if (videos.includes(clean)) {
      setError('Questo URL è già in elenco.');
      return;
    }
    setNewLink('');
    saveVideos([...videos, clean], 'Video aggiunto alla sidebar.');
  }

  async function onUpload(e) {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    if (!row?.id) {
      setError('Crea prima la sezione sidebar.');
      return;
    }
    setUploading(true);
    setError('');
    setNotice('');
    const added = [];
    try {
      for (const file of files) {
        const res = await uploadFile(file);
        if (res?.url) added.push(res.url);
      }
      if (!added.length) throw new Error('Nessun file caricato');
      const next = [...videos];
      for (const url of added) {
        if (!next.includes(url)) next.push(url);
      }
      await saveVideos(next, `${added.length} video caricato/i in sidebar.`);
    } catch (err) {
      setError(err.message || 'Upload fallito');
    } finally {
      setUploading(false);
    }
  }

  if (loading) return <Spinner animation="border" />;

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
        <div>
          <h1 className="h3 mb-1">Video sidebar Home</h1>
          <p className="text-muted mb-0">
            Elenco dei video pubblicati nella colonna destra (Home e menu laterale). Rimuovi,
            riordina o aggiungi da qui.
          </p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <Button as={Link} to="/archivio" variant="outline-secondary" size="sm">
            ← Archivio
          </Button>
          {row?.id && (
            <Button as={Link} to={`/articoli/${row.id}?sezione=archivio`} variant="outline-dark" size="sm">
              Apri scheda completa
            </Button>
          )}
        </div>
      </div>

      {error && (
        <Alert variant="danger" dismissible onClose={() => setError('')}>
          {error}
        </Alert>
      )}
      {notice && (
        <Alert variant="success" dismissible onClose={() => setNotice('')}>
          {notice}
        </Alert>
      )}

      {!row ? (
        <Alert variant="warning">
          <p className="mb-2">La sezione <strong>Video sidebar Home</strong> non esiste ancora.</p>
          <Button variant="dark" disabled={creating} onClick={createSection}>
            {creating ? 'Creazione…' : '+ Crea sezione video sidebar'}
          </Button>
        </Alert>
      ) : (
        <>
          <Alert variant="light" className="border d-flex flex-wrap justify-content-between gap-2">
            <div>
              <strong>Sezione attiva:</strong> {row.title}{' '}
              <span className="text-muted">/{row.slug}</span>
              <div className="small text-muted mt-1">
                In pubblicazione: <strong>{publishedCount}</strong> video
                {row.status !== 'published' ? ' (attenzione: stato non pubblicato)' : ''}
              </div>
            </div>
            <div className="d-flex flex-wrap gap-2 align-items-center">
              <Form.Label className={`btn btn-dark mb-0${uploading || saving ? ' disabled' : ''}`}>
                {uploading ? 'Caricamento…' : '+ Carica video'}
                <input
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
                  multiple
                  hidden
                  disabled={uploading || saving}
                  onChange={onUpload}
                />
              </Form.Label>
            </div>
          </Alert>

          <div className="bg-white border rounded p-3 mb-3">
            <h2 className="h5 mb-3">Video in sidebar ({publishedCount})</h2>
            {previewRows.length === 0 ? (
              <p className="text-muted mb-0">
                Nessun video in sidebar. Carica un MP4 oppure incolla un link qui sotto.
              </p>
            ) : (
              <Table responsive hover size="sm" className="align-middle mb-0">
                <thead>
                  <tr>
                    <th style={{ width: 72 }}>#</th>
                    <th style={{ width: 120 }}>Anteprima</th>
                    <th>Titolo / file</th>
                    <th>URL</th>
                    <th style={{ width: 220 }}></th>
                  </tr>
                </thead>
                <tbody>
                  {previewRows.map((item) => (
                    <tr key={item.url}>
                      <td className="text-muted">{item.index + 1}</td>
                      <td>
                        {/\.(mp4|webm|mov)(\?.*)?$/i.test(item.url) ? (
                          <video
                            src={item.url}
                            muted
                            preload="metadata"
                            style={{ width: 96, height: 54, objectFit: 'cover', background: '#111' }}
                          />
                        ) : (
                          <div
                            className="bg-dark text-white small d-flex align-items-center justify-content-center"
                            style={{ width: 96, height: 54 }}
                          >
                            Link
                          </div>
                        )}
                      </td>
                      <td>
                        <div className="fw-semibold">{item.title}</div>
                        <div className="small text-muted">In Home: Video · {item.title}</div>
                      </td>
                      <td className="small text-break" style={{ maxWidth: 280 }}>
                        <a href={item.url} target="_blank" rel="noreferrer">
                          {item.url}
                        </a>
                      </td>
                      <td className="text-end text-nowrap">
                        <Button
                          size="sm"
                          variant="outline-secondary"
                          className="me-1"
                          disabled={saving || item.index === 0}
                          onClick={() => move(item.index, -1)}
                        >
                          ↑
                        </Button>
                        <Button
                          size="sm"
                          variant="outline-secondary"
                          className="me-1"
                          disabled={saving || item.index === videos.length - 1}
                          onClick={() => move(item.index, 1)}
                        >
                          ↓
                        </Button>
                        <Button
                          size="sm"
                          variant="outline-danger"
                          disabled={saving}
                          onClick={() => {
                            if (window.confirm('Rimuovere questo video dalla sidebar?')) {
                              removeAt(item.index);
                            }
                          }}
                        >
                          Elimina
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}

            <div className="d-flex flex-wrap gap-2 mt-3">
              <Form.Control
                value={newLink}
                onChange={(e) => setNewLink(e.target.value)}
                placeholder="Aggiungi URL (MP4, YouTube, Facebook…)"
                disabled={saving}
              />
              <Button variant="outline-dark" disabled={saving || !newLink.trim()} onClick={addLink}>
                Aggiungi link
              </Button>
              <Button
                variant="dark"
                disabled={saving || !videos.length}
                onClick={() => saveVideos(videos, 'Elenco sidebar salvato.')}
              >
                {saving ? 'Salvataggio…' : 'Salva elenco'}
              </Button>
            </div>
            <p className="small text-muted mt-2 mb-0">
              L’ordine della tabella è l’ordine in colonna destra. Elimina toglie solo dalla sidebar
              (il file in /uploads resta sul server).
            </p>
          </div>
        </>
      )}

      {otherSidebarVideos.length > 0 && (
        <div className="bg-white border rounded p-3">
          <h2 className="h5 mb-2">Altri video sulle schede evento</h2>
          <p className="small text-muted">
            Questi video sono legati alle schede Archivio/evento. Non sono l’elenco ufficiale della
            sidebar Home, ma possono comparire ancora nei menu laterali di altre pagine. Per
            toglierli apri la scheda e rimuovi il video lì.
          </p>
          <Table responsive size="sm" hover className="mb-0">
            <thead>
              <tr>
                <th>Scheda</th>
                <th>URL</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {otherSidebarVideos.map((item) => (
                <tr key={`${item.articleId}-${item.url}`}>
                  <td>{item.title}</td>
                  <td className="small text-break">{item.url}</td>
                  <td className="text-end">
                    <Button
                      as={Link}
                      size="sm"
                      variant="outline-secondary"
                      to={`/articoli/${item.articleId}?sezione=archivio`}
                    >
                      Modifica scheda
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
      )}
    </>
  );
}
