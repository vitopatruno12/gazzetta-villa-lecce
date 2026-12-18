import { Router } from 'express';
import slugify from 'slugify';
import {
  query,
  SIDEBAR_VIDEOS_SLUG,
  parseSidebarVideoMeta,
  sortSidebarVideoUrls,
} from '../db.js';
import { requireStaff } from '../middleware/auth.js';

const router = Router();

function makeSlug(title) {
  const base = slugify(title || 'articolo', { lower: true, strict: true, locale: 'it' });
  return `${base}-${Date.now().toString(36)}`;
}

function firstGalleryUrl(galleryJson) {
  if (!galleryJson) return null;
  try {
    const arr = typeof galleryJson === 'string' ? JSON.parse(galleryJson) : galleryJson;
    if (!Array.isArray(arr)) return null;
    const first = arr.map((x) => String(x || '').trim()).find(Boolean);
    return first || null;
  } catch {
    return null;
  }
}

function coverOrGallery(cover, galleryJson) {
  const c = cover != null ? String(cover).trim() : '';
  if (c) return c;
  return firstGalleryUrl(galleryJson);
}

function normalizeJsonArrayField(val, { allowEmpty = false } = {}) {
  if (val == null || val === '') return allowEmpty ? '[]' : null;
  if (Array.isArray(val)) {
    const clean = val.map((x) => String(x || '').trim()).filter(Boolean);
    if (clean.length) return JSON.stringify(clean);
    return allowEmpty ? '[]' : null;
  }
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed) return allowEmpty ? '[]' : null;
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        const clean = parsed.map((x) => String(x || '').trim()).filter(Boolean);
        if (clean.length) return JSON.stringify(clean);
        return allowEmpty ? '[]' : null;
      }
    } catch {
      // Consenti anche elenco separato da a-capo
      const lines = trimmed
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length) return JSON.stringify(lines);
      return allowEmpty ? '[]' : null;
    }
  }
  return allowEmpty ? '[]' : null;
}

/** Pubblico: elenco articoli pubblicati */
router.get('/', async (req, res) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate');
  const { type, q, limit = 20, offset = 0 } = req.query;
  const params = [];
  const where = ["status = 'published'"];

  if (type) {
    params.push(type);
    where.push(`type = $${params.length}`);
  }
  if (q) {
    params.push(`%${q}%`);
    where.push(
      `(title ILIKE $${params.length} OR COALESCE(subtitle, '') ILIKE $${params.length} OR body ILIKE $${params.length})`
    );
  }

  params.push(Number(limit) || 20);
  params.push(Number(offset) || 0);

  const { rows } = await query(
    `SELECT id, slug, title, subtitle, body, type, cover_url, gallery_urls, video_url, video_urls,
            location, event_start, event_end, is_sponsored, company_id, published_at, created_at
     FROM articles
     WHERE ${where.join(' AND ')}
     ORDER BY published_at DESC NULLS LAST
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );
  res.json(rows);
});

router.get('/slug/:slug', async (req, res) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate');
  const { rows } = await query(
    `SELECT a.*, c.name AS company_name, c.logo_url AS company_logo
     FROM articles a
     LEFT JOIN companies c ON c.id = a.company_id
     WHERE a.slug = $1 AND a.status = 'published'`,
    [req.params.slug]
  );
  if (!rows[0]) return res.status(404).json({ error: 'Articolo non trovato' });
  res.json(rows[0]);
});

/** Admin: tutti gli articoli */
router.get('/admin/all', requireStaff, async (_req, res) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate');
  const { rows } = await query(
    `SELECT id, slug, title, subtitle, body, location, type, status, is_sponsored, cover_url, gallery_urls,
            video_url, video_urls, event_start, event_end, published_at, created_at, updated_at
     FROM articles
     ORDER BY updated_at DESC`
  );
  res.json(rows);
});

/** Admin: comando rapido di riordino data per i video della sidebar Home */
router.post('/sidebar-videos/sort', requireStaff, async (req, res) => {
  const requestedMode = req.body?.mode;
  const sortMode =
    requestedMode === 'oldest' || requestedMode === 'manual' ? requestedMode : 'newest';

  const { rows: existing } = await query(
    `SELECT * FROM articles WHERE slug = $1 LIMIT 1`,
    [SIDEBAR_VIDEOS_SLUG]
  );
  if (!existing[0]) {
    return res.status(404).json({ error: 'Sezione video-sidebar-home non trovata' });
  }
  const prev = existing[0];
  const prevMeta = parseSidebarVideoMeta(prev.body);
  let arr = [];
  try {
    const parsed = JSON.parse(prev.video_urls || '[]');
    if (Array.isArray(parsed)) arr = parsed;
  } catch {
    arr = [];
  }
  const combined = [
    ...new Set([prev.video_url, ...arr].map((u) => String(u || '').trim()).filter(Boolean)),
  ];
  const ordered = sortSidebarVideoUrls(combined, sortMode, prevMeta.dates);
  const nextMeta = { ...prevMeta, sortMode };

  const { rows } = await query(
    `UPDATE articles
     SET video_url = $1, video_urls = $2, body = $3, updated_at = NOW()
     WHERE id = $4
     RETURNING *`,
    [ordered[0] || null, JSON.stringify(ordered), JSON.stringify(nextMeta), prev.id]
  );
  res.json(rows[0]);
});

router.get('/admin/:id', requireStaff, async (req, res) => {
  const { rows } = await query('SELECT * FROM articles WHERE id = $1', [req.params.id]);
  if (!rows[0]) return res.status(404).json({ error: 'Articolo non trovato' });
  res.json(rows[0]);
});

router.post('/', requireStaff, async (req, res) => {
  const b = req.body || {};
  const slug = b.slug || makeSlug(b.title);
  const status = b.status || 'draft';
  const publishedAt = status === 'published' ? new Date() : null;
  const galleryUrls = normalizeJsonArrayField(b.gallery_urls, { allowEmpty: true });
  const videoUrls = normalizeJsonArrayField(b.video_urls, { allowEmpty: true });
  const coverUrl = coverOrGallery(b.cover_url, galleryUrls);

  const { rows } = await query(
    `INSERT INTO articles
      (slug, title, subtitle, body, type, status, cover_url, gallery_urls, video_url, video_urls,
       location, event_start, event_end, is_sponsored, company_id, author_id, published_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
     RETURNING *`,
    [
      slug,
      b.title,
      b.subtitle || null,
      b.body || '',
      b.type || 'notizia',
      status,
      coverUrl,
      galleryUrls,
      b.video_url !== undefined ? b.video_url || null : null,
      videoUrls,
      b.location || null,
      b.event_start || null,
      b.event_end || null,
      Boolean(b.is_sponsored),
      b.company_id || null,
      req.user.id,
      publishedAt,
    ]
  );
  res.status(201).json(rows[0]);
});

router.put('/:id', requireStaff, async (req, res) => {
  const b = req.body || {};
  const { rows: existing } = await query('SELECT * FROM articles WHERE id = $1', [req.params.id]);
  if (!existing[0]) return res.status(404).json({ error: 'Articolo non trovato' });

  const prev = existing[0];
  const status = b.status ?? prev.status;
  let publishedAt = prev.published_at;
  if (status === 'published' && !publishedAt) publishedAt = new Date();

  const galleryUrls =
    b.gallery_urls !== undefined
      ? normalizeJsonArrayField(b.gallery_urls, { allowEmpty: true })
      : prev.gallery_urls;
  let videoUrls =
    b.video_urls !== undefined
      ? normalizeJsonArrayField(b.video_urls, { allowEmpty: true })
      : prev.video_urls;
  let finalVideoUrl = b.video_url !== undefined ? b.video_url || null : prev.video_url;
  let finalBody = b.body ?? prev.body;

  if (prev.slug === SIDEBAR_VIDEOS_SLUG) {
    const prevMeta = parseSidebarVideoMeta(prev.body);
    let mergedMeta = { ...prevMeta, sortMode: 'manual' };
    if (b.body !== undefined && String(b.body || '').trim().startsWith('{')) {
      try {
        const parsedIncoming = JSON.parse(b.body);
        if (parsedIncoming && typeof parsedIncoming === 'object') {
          mergedMeta = {
            sortMode: 'manual',
            titles:
              parsedIncoming.titles && typeof parsedIncoming.titles === 'object'
                ? parsedIncoming.titles
                : prevMeta.titles,
            dates:
              parsedIncoming.dates && typeof parsedIncoming.dates === 'object'
                ? parsedIncoming.dates
                : prevMeta.dates,
          };
        }
      } catch {
        mergedMeta = { ...prevMeta, sortMode: 'manual' };
      }
    }
    let arr = [];
    try {
      const parsedArr = JSON.parse(videoUrls || '[]');
      if (Array.isArray(parsedArr)) arr = parsedArr;
    } catch {
      arr = [];
    }
    // Rispetta SEMPRE al 100% l'ordine esatto salvato dall'utente tramite frecce o Salva
    const exactOrder = [
      ...new Set(
        (b.video_urls !== undefined
          ? arr
          : finalVideoUrl && !arr.includes(finalVideoUrl)
            ? [finalVideoUrl, ...arr]
            : arr
        )
          .map((u) => String(u || '').trim())
          .filter(Boolean)
      ),
    ];
    finalVideoUrl = exactOrder[0] || null;
    videoUrls = JSON.stringify(exactOrder);
    finalBody = JSON.stringify(mergedMeta);
  }

  const coverUrl = coverOrGallery(
    b.cover_url !== undefined ? b.cover_url : prev.cover_url,
    galleryUrls
  );

  const { rows } = await query(
    `UPDATE articles SET
      title = $1, subtitle = $2, body = $3, type = $4, status = $5, cover_url = $6,
      gallery_urls = $7, video_url = $8, video_urls = $9, location = $10,
      event_start = $11, event_end = $12, is_sponsored = $13,
      company_id = $14, published_at = $15, updated_at = NOW()
     WHERE id = $16
     RETURNING *`,
    [
      b.title ?? prev.title,
      b.subtitle ?? prev.subtitle,
      finalBody,
      b.type ?? prev.type,
      status,
      coverUrl,
      galleryUrls,
      finalVideoUrl,
      videoUrls,
      b.location ?? prev.location,
      b.event_start ?? prev.event_start,
      b.event_end ?? prev.event_end,
      b.is_sponsored != null ? Boolean(b.is_sponsored) : prev.is_sponsored,
      b.company_id !== undefined ? b.company_id : prev.company_id,
      publishedAt,
      req.params.id,
    ]
  );
  res.json(rows[0]);
});

router.delete('/:id', requireStaff, async (req, res) => {
  const { rows: existing } = await query(
    'SELECT id, slug, title, type FROM articles WHERE id = $1',
    [req.params.id]
  );
  if (!existing[0]) return res.status(404).json({ error: 'Articolo non trovato' });

  await query('DELETE FROM articles WHERE id = $1', [req.params.id]);

  // Se era un evento, rimuove automaticamente anche le righe calendario collegate (per slug o titolo identico)
  if (existing[0].slug && existing[0].slug !== SIDEBAR_VIDEOS_SLUG) {
    await query(
      `DELETE FROM calendar_entries
       WHERE article_slug = $1
          OR ($2 = 'evento' AND LOWER(TRIM(title)) = LOWER(TRIM($3)))`,
      [existing[0].slug, existing[0].type || '', existing[0].title || '']
    ).catch(() => {});
  }

  res.status(204).end();
});

export default router;
