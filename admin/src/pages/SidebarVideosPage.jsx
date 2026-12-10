import { useEffect, useMemo, useState } from 'react';
import { Alert, Button, Form, Spinner, Table } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { api, uploadFile } from '../api/client';

export const SIDEBAR_VIDEOS_SLUG = 'video-sidebar-home';

const DEAD_LEGACY_URLS = new Set([
  '/eventi/spettacolo-falchi/video-falchi.mp4',
  '/eventi/villa-lab/video-villa-lab.mp4',
  '/eventi/villa-lab/video-laboratori-creativi.mp4',
  '/eventi/yoga-cristiana-vergari/video-yoga.mp4',
]);

const PRIORITY_SLUGS = [
  'un-natale-in-villa',
  'mercatini-di-natale-in-villa',
  'musica-live-e-jam-session',
  'nitecity',
  'the-dytt',
];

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

/** Stessa logica della Home: elenco ufficiale oppure fallback dagli eventi. */
function buildLiveSidebarVideos(articles, managedRow) {
  const managedUrls = videoEntriesOf(managedRow);
  if (managedUrls.length) {
    return managedUrls.map((url, idx) => ({
      url,
      title: labelFromUrl(url, idx),
      source: 'elenco-ufficiale',
      articleId: managedRow?.id || null,
      slug: SIDEBAR_VIDEOS_SLUG,
    }));
  }

  const sorted = [...articles]
    .filter((a) => a.slug !== SIDEBAR_VIDEOS_SLUG && a.status === 'published')
    .sort((a, b) => {
      const ia = PRIORITY_SLUGS.indexOf(a.slug);
      const ib = PRIORITY_SLUGS.indexOf(b.slug);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return 0;
    });

  const out = [];
  const seen = new Set();
  for (const ev of sorted) {
    const urls = [...new Set([ev.video_url, ...parseArrayField(ev.video_urls)].filter(Boolean))].filter(
      (u) => !DEAD_LEGACY_URLS.has(u) && !/^https?:\/\/(www\.)?facebook\.com/i.test(u)
    );
    if (!urls.length) continue;
    const shortTitle = String(ev.title || '')
      .split(/[·|—]/)[0]
      .trim();
    const maxPerEvent = ev.slug === 'mercatini-di-natale-in-villa' ? 2 : 1;
    for (const url of urls.slice(0, maxPerEvent)) {
      if (seen.has(url)) continue;
      seen.add(url);
      out.push({
        url,
        title: shortTitle || labelFromUrl(url, out.length),
        source: 'fallback-evento',
        articleId: ev.id,
        slug: ev.slug,
      });
      if (out.length >= 5) break;
    }
    if (out.length >= 5) break;
  }

  const momentsUrl = '/video/villa-27-novembre.mp4';
  if (!seen.has(momentsUrl) && out.length < 6) {
    out.push({
      url: momentsUrl,
      title: 'Momenti dalla Villa',
      source: 'fallback-statico',
      articleId: null,
      slug: null,
    });
  }
  return out;
}

export default function SidebarVideosPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [row, setRow] = useState(null);
  const [videos, setVideos] = useState([]);
  const [liveVideos, setLiveVideos] = useState([]);
  const [newLink, setNewLink] = useState('');
  const [creating, setCreating] = useState(false);
  const [allArticles, setAllArticles] = useState([]);

  const load = () =>
    api
      .get('/api/articles/admin/all')
      .then((rows) => {
        const list = Array.isArray(rows) ? rows : [];
        setAllArticles(list);
        const found = list.find((r) => r.slug === SIDEBAR_VIDEOS_SLUG) || null;
        const managed = videoEntriesOf(found);
        setRow(found);
        setVideos(managed);
        setLiveVideos(buildLiveSidebarVideos(list, found));
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
  }, []);

  const publishedCount = videos.length;
  const usingFallback = publishedCount === 0 && liveVideos.length > 0;

  const previewRows = useMemo(
    () =>
      videos.map((url, index) => ({
        url,
        index,
        title: labelFromUrl(url, index),
      })),
    [videos]
  );

  async function createSection() {
    setCreating(true);
    setError('');
    try {
      await api.post('/api/articles', {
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
      setNotice('Sezione creata. Ora puoi importare o caricare i video.');
    } catch (e) {
      setLoading(true);
      await load();
      setError(e.message || 'Impossibile creare la sezione.');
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
      const nextRow =
        updated || { ...row, video_url: unique[0] || '', video_urls: JSON.stringify(unique) };
      setRow(nextRow);
      setVideos(unique);
      setLiveVideos(buildLiveSidebarVideos(allArticles, nextRow));
      setNotice(successMsg || `Elenco aggiornato: ${unique.length} video in sidebar.`);
    } catch (e) {
      setError(e.message || 'Salvataggio fallito');
    } finally {
      setSaving(false);
    }
  }

  function removeAt(index) {
    saveVideos(
      videos.filter((_, i) => i !== index),
      'Video rimosso dalla sidebar.'
    );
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

  async function importLiveToOfficial() {
    const urls = liveVideos.map((v) => v.url).filter(Boolean);
    if (!urls.length) {
      setError('Nessun video da importare.');
      return;
    }
    if (!row?.id) {
      setError('Crea prima la sezione sidebar.');
      return;
    }
    await saveVideos(
      urls,
      `Importati ${urls.length} video dalla sidebar pubblica. Ora puoi eliminarli o riordinarli qui.`
    );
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
            Controlla i video della colonna destra: elenco ufficiale, import dai video già online,
            elimina e riordina.
          </p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <Button as={Link} to="/archivio" variant="outline-secondary" size="sm">
            ← Archivio
          </Button>
          {row?.id && (
            <Button
              as={Link}
              to={`/articoli/${row.id}?sezione=archivio`}
              variant="outline-dark"
              size="sm"
            >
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
          <p className="mb-2">
            La sezione <strong>Video sidebar Home</strong> non esiste ancora.
          </p>
          <Button variant="dark" disabled={creating} onClick={createSection}>
            {creating ? 'Creazione…' : '+ Crea sezione video sidebar'}
          </Button>
        </Alert>
      ) : (
        <>
          {usingFallback && (
            <Alert variant="warning" className="d-flex flex-wrap justify-content-between gap-2">
              <div>
                <strong>Elenco ufficiale vuoto</strong>, ma sul sito la sidebar mostra ancora{' '}
                <strong>{liveVideos.length}</strong> video (fallback automatico dagli eventi).
                Importali qui per poterli eliminare o modificare.
              </div>
              <Button variant="dark" size="sm" disabled={saving} onClick={importLiveToOfficial}>
                {saving ? 'Import…' : 'Importa i video della sidebar'}
              </Button>
            </Alert>
          )}

          <div className="bg-white border rounded p-3 mb-3">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
              <h2 className="h5 mb-0">Ora online nella sidebar ({liveVideos.length})</h2>
              {usingFallback && (
                <span className="badge text-bg-warning">Fallback eventi (non ancora ufficiale)</span>
              )}
              {!usingFallback && liveVideos.length > 0 && (
                <span className="badge text-bg-success">Elenco ufficiale</span>
              )}
            </div>
            {liveVideos.length === 0 ? (
              <p className="text-muted mb-0">Nessun video visibile sulla Home in questo momento.</p>
            ) : (
              <Table responsive size="sm" hover className="align-middle mb-0">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Anteprima</th>
                    <th>Titolo</th>
                    <th>Origine</th>
                    <th>URL</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {liveVideos.map((item, idx) => (
                    <tr key={`${item.url}-${idx}`}>
                      <td className="text-muted">{idx + 1}</td>
                      <td>
                        {/\.(mp4|webm|mov)(\?.*)?$/i.test(item.url) ? (
                          <video
                            src={item.url}
                            muted
                            preload="metadata"
                            style={{
                              width: 96,
                              height: 54,
                              objectFit: 'cover',
                              background: '#111',
                            }}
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
                      <td className="fw-semibold">{item.title}</td>
                      <td className="small">
                        {item.source === 'elenco-ufficiale'
                          ? 'Elenco ufficiale'
                          : item.source === 'fallback-statico'
                            ? 'Statico'
                            : 'Scheda evento'}
                        {item.slug && item.slug !== SIDEBAR_VIDEOS_SLUG ? (
                          <div className="text-muted">/{item.slug}</div>
                        ) : null}
                      </td>
                      <td className="small text-break" style={{ maxWidth: 240 }}>
                        {item.url}
                      </td>
                      <td className="text-end">
                        {item.articleId && item.slug !== SIDEBAR_VIDEOS_SLUG ? (
                          <Button
                            as={Link}
                            size="sm"
                            variant="outline-secondary"
                            to={`/articoli/${item.articleId}?sezione=archivio`}
                          >
                            Modifica scheda
                          </Button>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </div>

          <Alert variant="light" className="border d-flex flex-wrap justify-content-between gap-2">
            <div>
              <strong>Sezione attiva:</strong> {row.title}{' '}
              <span className="text-muted">/{row.slug}</span>
              <div className="small text-muted mt-1">
                Elenco ufficiale salvato: <strong>{publishedCount}</strong> video
              </div>
            </div>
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
          </Alert>

          <div className="bg-white border rounded p-3 mb-3">
            <h2 className="h5 mb-3">Elenco ufficiale (modificabile) ({publishedCount})</h2>
            {previewRows.length === 0 ? (
              <p className="text-muted">
                Vuoto: la Home usa il fallback dagli eventi. Premi{' '}
                <strong>Importa i video della sidebar</strong> sopra, oppure carica nuovi MP4.
              </p>
            ) : (
              <Table responsive hover size="sm" className="align-middle mb-0">
                <thead>
                  <tr>
                    <th style={{ width: 48 }}>#</th>
                    <th style={{ width: 110 }}>Anteprima</th>
                    <th>Titolo</th>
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
                            style={{
                              width: 96,
                              height: 54,
                              objectFit: 'cover',
                              background: '#111',
                            }}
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
          </div>
        </>
      )}
    </>
  );
}
