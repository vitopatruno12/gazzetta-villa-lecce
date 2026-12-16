import { useEffect, useMemo, useState } from 'react';
import { Alert, Badge, Button, ButtonGroup, Form, ProgressBar, Spinner, Table } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { api, uploadFile } from '../api/client';

export const SIDEBAR_VIDEOS_SLUG = 'video-sidebar-home';

const KNOWN_STATIC_VIDEO_DATES = {
  '/eventi/natale-in-villa/video-natale-in-villa.mp4': Date.parse('2026-12-05T18:00:00Z'),
  '/video/sabati-in-villa.mp4': Date.parse('2026-12-05T17:00:00Z'),
  '/video/villa-27-novembre.mp4': Date.parse('2026-11-27T18:00:00Z'),
};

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

function parseSidebarMeta(bodyRaw) {
  const fallback = { sortMode: 'newest', titles: {}, dates: {} };
  if (!bodyRaw) return fallback;
  try {
    const parsed = JSON.parse(bodyRaw);
    if (parsed && typeof parsed === 'object') {
      return {
        sortMode:
          parsed.sortMode === 'oldest' || parsed.sortMode === 'manual' || parsed.sortMode === 'newest'
            ? parsed.sortMode
            : 'newest',
        titles:
          parsed.titles && typeof parsed.titles === 'object' && !Array.isArray(parsed.titles)
            ? parsed.titles
            : {},
        dates:
          parsed.dates && typeof parsed.dates === 'object' && !Array.isArray(parsed.dates)
            ? parsed.dates
            : {},
      };
    }
  } catch {
    /* plain text legacy body */
  }
  return fallback;
}

function uploadTimestampOf(url) {
  const m = String(url || '').match(/\/uploads\/(\d{10,15})-/);
  return m ? Number(m[1]) || 0 : 0;
}

function videoTimestampOf(url, customDates = {}, articles = []) {
  const clean = String(url || '').trim();
  if (!clean) return 0;
  if (customDates && customDates[clean]) {
    const raw = String(customDates[clean]).trim();
    const parsed = Date.parse(/^\d{4}-\d{2}-\d{2}$/.test(raw) ? `${raw}T12:00:00Z` : raw);
    if (!Number.isNaN(parsed) && parsed > 0) return parsed;
  }
  const upTs = uploadTimestampOf(clean);
  if (upTs > 0) return upTs;
  if (KNOWN_STATIC_VIDEO_DATES[clean]) return KNOWN_STATIC_VIDEO_DATES[clean];

  const matchedEvent = articles.find(
    (a) =>
      a.slug !== SIDEBAR_VIDEOS_SLUG &&
      (a.video_url === clean || parseArrayField(a.video_urls).includes(clean))
  );
  if (matchedEvent) {
    const evTs = Date.parse(
      matchedEvent.event_start || matchedEvent.published_at || matchedEvent.created_at || ''
    );
    if (!Number.isNaN(evTs) && evTs > 0) return evTs;
  }
  return 0;
}

function sortVideoUrls(urls, sortMode = 'newest', customDates = {}, articles = []) {
  const unique = [...new Set((urls || []).map((u) => String(u || '').trim()).filter(Boolean))];
  if (unique.length <= 1 || sortMode === 'manual') return unique;

  return unique
    .map((u, idx) => ({ u, idx, ts: videoTimestampOf(u, customDates, articles) }))
    .sort((a, b) => {
      if (sortMode === 'oldest') {
        const ta = a.ts > 0 ? a.ts : Number.MAX_SAFE_INTEGER;
        const tb = b.ts > 0 ? b.ts : Number.MAX_SAFE_INTEGER;
        if (ta !== tb) return ta - tb;
        return a.idx - b.idx;
      }
      if (b.ts !== a.ts) return b.ts - a.ts;
      return a.idx - b.idx;
    })
    .map((item) => item.u);
}

function formatVideoDateBadge(ts) {
  if (!ts) return 'Data non definita';
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return 'Data non definita';
  const datePart = d.toLocaleDateString('it-IT', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const timePart = d.toLocaleTimeString('it-IT', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${datePart} · ${timePart}`;
}

function toDateInputValue(ts, customDateStr) {
  if (customDateStr && /^\d{4}-\d{2}-\d{2}$/.test(customDateStr)) return customDateStr;
  if (!ts) return '';
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return '';
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function videoEntriesOf(row, articles = []) {
  if (!row) return [];
  const meta = parseSidebarMeta(row.body);
  const arr = parseArrayField(row.video_urls)
    .map((u) => String(u || '').trim())
    .filter(Boolean);
  const main = String(row.video_url || '').trim();
  const combined = main && !arr.includes(main) ? [main, ...arr] : arr;
  return sortVideoUrls(combined, meta.sortMode, meta.dates, articles);
}

function labelFromUrl(url, index, customTitles = {}, customDates = {}, articles = []) {
  if (customTitles && customTitles[url]) {
    return customTitles[url];
  }
  const matchedEvent = articles.find(
    (a) =>
      a.slug !== SIDEBAR_VIDEOS_SLUG &&
      (a.video_url === url || parseArrayField(a.video_urls).includes(url))
  );
  if (matchedEvent?.title) {
    return String(matchedEvent.title).split(/[·|—]/)[0].trim();
  }
  try {
    const ts = videoTimestampOf(url, customDates, articles);
    if (ts > 0 && (uploadTimestampOf(url) > 0 || customDates[url])) {
      const d = new Date(ts);
      if (!Number.isNaN(d.getTime())) {
        return `In Villa · ${d.toLocaleDateString('it-IT', { day: 'numeric', month: 'short' })}`;
      }
      return 'In Villa';
    }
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
  const managedUrls = videoEntriesOf(managedRow, articles);
  const meta = parseSidebarMeta(managedRow?.body);
  if (managedUrls.length) {
    return managedUrls.map((url, idx) => ({
      url,
      title: labelFromUrl(url, idx, meta.titles, meta.dates, articles),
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
        title: shortTitle || labelFromUrl(url, out.length, meta.titles, meta.dates, articles),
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
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStatusText, setUploadStatusText] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [row, setRow] = useState(null);
  const [videos, setVideos] = useState([]);
  const [sortMode, setSortMode] = useState('newest');
  const [customTitles, setCustomTitles] = useState({});
  const [customDates, setCustomDates] = useState({});
  const [liveVideos, setLiveVideos] = useState([]);
  const [newLink, setNewLink] = useState('');
  const [newLinkTitle, setNewLinkTitle] = useState('');
  const [newLinkDate, setNewLinkDate] = useState('');
  const [creating, setCreating] = useState(false);
  const [allArticles, setAllArticles] = useState([]);

  const applyRowState = (found, list) => {
    const meta = parseSidebarMeta(found?.body);
    const managed = videoEntriesOf(found, list);
    setRow(found);
    setSortMode(meta.sortMode);
    setCustomTitles(meta.titles);
    setCustomDates(meta.dates);
    setVideos(managed);
    setLiveVideos(buildLiveSidebarVideos(list, found));
  };

  const load = () =>
    api
      .get('/api/articles/admin/all')
      .then((rows) => {
        const list = Array.isArray(rows) ? rows : [];
        setAllArticles(list);
        const found = list.find((r) => r.slug === SIDEBAR_VIDEOS_SLUG) || null;
        applyRowState(found, list);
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
      videos.map((url, index) => {
        const ts = videoTimestampOf(url, customDates, allArticles);
        return {
          url,
          index,
          ts,
          dateBadge: formatVideoDateBadge(ts),
          dateInputValue: toDateInputValue(ts, customDates[url]),
          title: labelFromUrl(url, index, customTitles, customDates, allArticles),
          customTitle: customTitles[url] || '',
        };
      }),
    [videos, customTitles, customDates, allArticles]
  );

  async function createSection() {
    setCreating(true);
    setError('');
    try {
      await api.post('/api/articles', {
        slug: SIDEBAR_VIDEOS_SLUG,
        title: 'Video sidebar Home',
        subtitle: 'Video in evidenza nella colonna destra della Home',
        body: JSON.stringify({ sortMode: 'newest', titles: {}, dates: {} }),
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
      setNotice('Sezione creata. Ora puoi caricare i video.');
    } catch (e) {
      setLoading(true);
      await load();
      setError(e.message || 'Impossibile creare la sezione.');
    } finally {
      setCreating(false);
    }
  }

  async function saveVideos(
    nextList,
    successMsg,
    {
      nextTitles = customTitles,
      nextDates = customDates,
      nextMode = sortMode,
    } = {}
  ) {
    if (!row?.id) {
      setError('Sezione sidebar assente: creala prima.');
      return;
    }
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const ordered = sortVideoUrls(nextList, nextMode, nextDates, allArticles);
      const bodyPayload = JSON.stringify({
        sortMode: nextMode,
        titles: nextTitles,
        dates: nextDates,
      });

      const updated = await api.put(`/api/articles/${row.id}`, {
        title: row.title || 'Video sidebar Home',
        subtitle: row.subtitle || '',
        body: bodyPayload,
        type: 'evento',
        status: 'published',
        location: row.location || 'Villa Comunale di Lecce',
        cover_url: row.cover_url || '',
        video_url: ordered[0] || '',
        video_urls: ordered,
        gallery_urls: parseArrayField(row.gallery_urls),
      });
      const nextRow = updated || {
        ...row,
        body: bodyPayload,
        video_url: ordered[0] || '',
        video_urls: JSON.stringify(ordered),
      };
      applyRowState(nextRow, allArticles);
      setNotice(successMsg || `Elenco aggiornato: ${ordered.length} video in sidebar.`);
    } catch (e) {
      setError(e.message || 'Salvataggio fallito');
    } finally {
      setSaving(false);
    }
  }

  async function applySortCommand(targetMode) {
    if (!row?.id) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const updated = await api.post('/api/articles/sidebar-videos/sort', { mode: targetMode });
      applyRowState(updated, allArticles);
      if (targetMode === 'newest') {
        setNotice(
          'Ordinamento applicato e salvato: DAL PIÙ RECENTE AL MENO RECENTE (i video più nuovi sono ora in cima).'
        );
      } else if (targetMode === 'oldest') {
        setNotice(
          'Ordinamento applicato e salvato: DAL MENO RECENTE AL PIÙ RECENTE (i video più vecchi sono ora in cima).'
        );
      } else {
        setNotice('Modalità ordine manuale attivata: puoi spostare liberamente i video con le frecce.');
      }
    } catch (e) {
      // Fallback via PUT se necessario
      await saveVideos(videos, 'Ordinamento aggiornato.', { nextMode: targetMode });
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
    saveVideos(next, 'Posizione manuale salvata.', { nextMode: 'manual' });
  }

  function moveToTop(index) {
    if (index <= 0 || index >= videos.length) return;
    const target = videos[index];
    const next = [target, ...videos.filter((_, i) => i !== index)];
    saveVideos(next, 'Video portato in testa (1° posto nella sidebar).', { nextMode: 'manual' });
  }

  function updateCustomTitleLocal(url, val) {
    setCustomTitles((prev) => {
      const next = { ...prev };
      if (val.trim()) next[url] = val;
      else delete next[url];
      return next;
    });
  }

  function updateCustomDateAndSave(url, val) {
    const nextDates = { ...customDates };
    if (val) {
      nextDates[url] = val;
    } else {
      delete nextDates[url];
    }
    setCustomDates(nextDates);
    saveVideos(videos, 'Data del video aggiornata e ordine ricalcolato.', {
      nextDates,
    });
  }

  function addLink() {
    const clean = newLink.trim();
    if (!clean) return;
    const baseList = videos.length > 0 ? videos : liveVideos.map((v) => v.url).filter(Boolean);
    const next = [clean, ...baseList.filter((u) => u !== clean)];
    const nextTitles = { ...customTitles };
    if (newLinkTitle.trim()) {
      nextTitles[clean] = newLinkTitle.trim();
    }
    const nextDates = { ...customDates };
    if (newLinkDate) {
      nextDates[clean] = newLinkDate;
    } else if (!uploadTimestampOf(clean) && !nextDates[clean]) {
      nextDates[clean] = new Date().toISOString();
    }
    setNewLink('');
    setNewLinkTitle('');
    setNewLinkDate('');
    saveVideos(
      next,
      'Nuovo video inserito e ordinato nella sidebar!',
      {
        nextTitles,
        nextDates,
      }
    );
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
      `Importati ${urls.length} video dalla sidebar pubblica.`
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
    setUploadProgress(0);
    setError('');
    setNotice('');
    const added = [];
    try {
      for (let i = 0; i < files.length; i += 1) {
        const file = files[i];
        const mb = (file.size / (1024 * 1024)).toFixed(1);
        setUploadStatusText(`${file.name} (${mb} MB) · ${i + 1}/${files.length}`);
        const res = await uploadFile(file, {
          onProgress: (pct) => {
            const overall = Math.round(((i + pct / 100) / files.length) * 100);
            setUploadProgress(Math.min(100, overall));
          },
        });
        if (res?.url) added.push(res.url);
      }
      if (!added.length) throw new Error('Nessun file caricato');

      const baseList = videos.length > 0 ? videos : liveVideos.map((v) => v.url).filter(Boolean);
      const newestFirstAdded = [...added].reverse();
      const next = [
        ...newestFirstAdded,
        ...baseList.filter((u) => !newestFirstAdded.includes(u)),
      ];

      await saveVideos(
        next,
        `${added.length} nuovo/i video caricato/i e ordinato/i nella sidebar!`
      );
    } catch (err) {
      setError(err.message || 'Upload fallito');
    } finally {
      setUploading(false);
      setUploadProgress(0);
      setUploadStatusText('');
    }
  }

  if (loading) return <Spinner animation="border" />;

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
        <div>
          <h1 className="h3 mb-1">Video sidebar Home</h1>
          <p className="text-muted mb-0">
            Scegli se mostrare i video dal <strong>più recente al meno recente</strong> (in cima gli
            ultimi caricati, es. 16 dicembre, e sotto i precedenti), dal{' '}
            <strong>meno recente al più recente</strong> oppure in ordine manuale.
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
                <strong>Elenco ufficiale vuoto</strong>, ma sul sito la sidebar mostra{' '}
                <strong>{liveVideos.length}</strong> video dagli eventi. Se carichi un nuovo video,
                andrà automaticamente al <strong>1° posto</strong> e questi scenderanno a scalare.
              </div>
              <Button variant="dark" size="sm" disabled={saving} onClick={importLiveToOfficial}>
                {saving ? 'Import…' : 'Importa i video della sidebar'}
              </Button>
            </Alert>
          )}

          {/* COMANDO DI ORDINAMENTO PER DATA */}
          <div className="bg-white border rounded p-3 mb-3 shadow-sm">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
              <div>
                <div className="d-flex align-items-center gap-2 mb-1">
                  <strong>Comando ordine per data:</strong>
                  {sortMode === 'newest' && (
                    <Badge bg="success">Attivo: Dal più recente al meno recente</Badge>
                  )}
                  {sortMode === 'oldest' && (
                    <Badge bg="primary">Attivo: Dal meno recente al più recente</Badge>
                  )}
                  {sortMode === 'manual' && (
                    <Badge bg="secondary">Attivo: Ordine manuale</Badge>
                  )}
                </div>
                <div className="small text-muted">
                  Premi un pulsante per riordinare subito tutti i video sul sito e sull’app.
                </div>
              </div>

              <ButtonGroup className="flex-wrap">
                <Button
                  variant={sortMode === 'newest' ? 'dark' : 'outline-dark'}
                  disabled={saving || uploading}
                  onClick={() => applySortCommand('newest')}
                >
                  ⬇ Più recente → Meno recente
                </Button>
                <Button
                  variant={sortMode === 'oldest' ? 'dark' : 'outline-dark'}
                  disabled={saving || uploading}
                  onClick={() => applySortCommand('oldest')}
                >
                  ⬆ Meno recente → Più recente
                </Button>
                <Button
                  variant={sortMode === 'manual' ? 'secondary' : 'outline-secondary'}
                  disabled={saving || uploading}
                  onClick={() => applySortCommand('manual')}
                >
                  ✋ Manuale
                </Button>
              </ButtonGroup>
            </div>
          </div>

          <Alert variant="light" className="border">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
              <div>
                <strong>Carica nuovo video:</strong>{' '}
                <span className="text-muted">
                  con l’ordine «Più recente → Meno recente» andrà automaticamente al 1° posto in
                  cima ({publishedCount || liveVideos.length} video attivi).
                </span>
              </div>
              <div className="d-flex flex-wrap gap-2">
                <Form.Label
                  className={`btn btn-danger mb-0${uploading || saving ? ' disabled' : ''}`}
                >
                  {uploading ? `Caricamento (${uploadProgress}%)…` : '+ Carica nuovo video'}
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
            </div>

            {uploading && (
              <div className="mt-2">
                <div className="small text-muted mb-1">{uploadStatusText}</div>
                <ProgressBar animated now={uploadProgress} label={`${uploadProgress}%`} />
              </div>
            )}
          </Alert>

          <div className="bg-white border rounded p-3 mb-3">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
              <h2 className="h5 mb-0">
                Elenco video nella sidebar ({publishedCount})
              </h2>
              {videos.length > 0 && (
                <Button
                  size="sm"
                  variant="dark"
                  disabled={saving}
                  onClick={() => saveVideos(videos, 'Titoli, date e ordine della sidebar salvati.')}
                >
                  {saving ? 'Salvataggio…' : 'Salva modifiche'}
                </Button>
              )}
            </div>

            {previewRows.length === 0 ? (
              <p className="text-muted">
                Elenco ufficiale vuoto: la Home usa il fallback dagli eventi. Carica un nuovo MP4
                sopra per metterlo subito al 1° posto mantenendo gli altri sotto.
              </p>
            ) : (
              <Table responsive hover size="sm" className="align-middle mb-0">
                <thead>
                  <tr>
                    <th style={{ width: 62 }}>Pos.</th>
                    <th style={{ width: 106 }}>Anteprima</th>
                    <th style={{ width: 175 }}>Data video</th>
                    <th>Titolo in Sidebar (opzionale)</th>
                    <th>File / URL</th>
                    <th style={{ width: 235 }}></th>
                  </tr>
                </thead>
                <tbody>
                  {previewRows.map((item) => (
                    <tr key={item.url}>
                      <td>
                        {item.index === 0 ? (
                          <span className="badge text-bg-danger">1° IN CIMA</span>
                        ) : (
                          <span className="text-muted fw-semibold">#{item.index + 1}</span>
                        )}
                      </td>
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
                        <div className="small fw-semibold mb-1">{item.dateBadge}</div>
                        <Form.Control
                          type="date"
                          size="sm"
                          value={item.dateInputValue}
                          disabled={saving}
                          title="Modifica data del video per cambiarne la posizione cronologica"
                          onChange={(e) => updateCustomDateAndSave(item.url, e.target.value)}
                        />
                      </td>
                      <td>
                        <Form.Control
                          size="sm"
                          value={item.customTitle}
                          onChange={(e) => updateCustomTitleLocal(item.url, e.target.value)}
                          placeholder={item.title}
                        />
                        <div className="small text-muted mt-1">
                          Mostrato come: <strong>Video · {item.title}</strong>
                        </div>
                      </td>
                      <td className="small text-break" style={{ maxWidth: 210 }}>
                        <a href={item.url} target="_blank" rel="noreferrer">
                          {item.url}
                        </a>
                      </td>
                      <td className="text-end text-nowrap">
                        {item.index > 0 && (
                          <Button
                            size="sm"
                            variant="outline-dark"
                            className="me-1"
                            title="Porta subito al 1° posto in cima (attiva ordine manuale)"
                            disabled={saving}
                            onClick={() => moveToTop(item.index)}
                          >
                            ⇈ In cima
                          </Button>
                        )}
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

            <div className="row g-2 mt-3 pt-2 border-top align-items-center">
              <div className="col-md-4">
                <Form.Control
                  value={newLink}
                  onChange={(e) => setNewLink(e.target.value)}
                  placeholder="Aggiungi URL video (MP4, YouTube, Facebook…)"
                  disabled={saving}
                />
              </div>
              <div className="col-md-3">
                <Form.Control
                  value={newLinkTitle}
                  onChange={(e) => setNewLinkTitle(e.target.value)}
                  placeholder="Titolo video (opzionale)"
                  disabled={saving}
                />
              </div>
              <div className="col-md-2">
                <Form.Control
                  type="date"
                  value={newLinkDate}
                  onChange={(e) => setNewLinkDate(e.target.value)}
                  title="Data del video (opzionale, default: oggi)"
                  disabled={saving}
                />
              </div>
              <div className="col-md-3 d-grid">
                <Button
                  variant="outline-dark"
                  disabled={saving || !newLink.trim()}
                  onClick={addLink}
                >
                  + Aggiungi video
                </Button>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}
