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

function parseStringArray(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return [...new Set(raw.map((x) => String(x || '').trim()).filter(Boolean))];
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return [...new Set(parsed.map((x) => String(x || '').trim()).filter(Boolean))];
      }
    } catch {
      return [
        ...new Set(
          trimmed
            .split(/\r?\n/)
            .map((l) => l.trim())
            .filter(Boolean)
        ),
      ];
    }
  }
  return [];
}

function resolveCoverFields({
  coverInput,
  coverUrlsInput,
  prevCover = null,
  prevCoverUrls = null,
  galleryUrls = null,
}) {
  if (coverUrlsInput !== undefined) {
    let list = parseStringArray(coverUrlsInput);
    const explicitMain = coverInput !== undefined ? String(coverInput || '').trim() : '';
    if (explicitMain && !list.includes(explicitMain)) {
      list = [explicitMain, ...list];
    }
    const primary = list[0] || coverOrGallery(explicitMain, galleryUrls);
    const finalList = primary && !list.length ? [primary] : list;
    return {
      coverUrl: primary || null,
      coverUrlsJson: JSON.stringify(finalList),
    };
  }

  const prevList = parseStringArray(prevCoverUrls);
  const effectiveCover =
    coverInput !== undefined ? String(coverInput || '').trim() : String(prevCover || '').trim();
  const mergedList = effectiveCover
    ? [effectiveCover, ...prevList.filter((u) => u !== effectiveCover)]
    : prevList;
  const primary = mergedList[0] || coverOrGallery(effectiveCover, galleryUrls);
  const finalList = primary && !mergedList.length ? [primary] : mergedList;
  return {
    coverUrl: primary || null,
    coverUrlsJson: finalList.length ? JSON.stringify(finalList) : prevCoverUrls || null,
  };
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
    `SELECT id, slug, title, subtitle, body, type, cover_url, cover_urls, gallery_urls, video_url, video_urls,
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
  let targetSlug = req.params.slug;
  let { rows } = await query(
    `SELECT a.*, c.name AS company_name, c.logo_url AS company_logo
     FROM articles a
     LEFT JOIN companies c ON c.id = a.company_id
     WHERE a.slug = $1 AND a.status = 'published'`,
    [targetSlug]
  );
  if (!rows[0]) {
    try {
      const { rows: redRows } = await query(
        `SELECT value FROM site_settings WHERE key = 'slug_redirects_json'`
      );
      if (redRows[0]?.value) {
        const redirects = JSON.parse(redRows[0].value) || {};
        if (redirects[targetSlug]) {
          targetSlug = redirects[targetSlug];
          const redirected = await query(
            `SELECT a.*, c.name AS company_name, c.logo_url AS company_logo
             FROM articles a
             LEFT JOIN companies c ON c.id = a.company_id
             WHERE a.slug = $1 AND a.status = 'published'`,
            [targetSlug]
          );
          rows = redirected.rows;
        }
      }
    } catch {
      // ignore redirect lookup errors
    }
  }
  if (!rows[0]) return res.status(404).json({ error: 'Articolo non trovato' });
  res.json(rows[0]);
});

/** Admin: tutti gli articoli */
router.get('/admin/all', requireStaff, async (_req, res) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate');
  const { rows } = await query(
    `SELECT id, slug, title, subtitle, body, location, type, status, is_sponsored, cover_url, cover_urls, gallery_urls,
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
  const { coverUrl, coverUrlsJson } = resolveCoverFields({
    coverInput: b.cover_url,
    coverUrlsInput: b.cover_urls,
    galleryUrls,
  });

  const { rows } = await query(
    `INSERT INTO articles
      (slug, title, subtitle, body, type, status, cover_url, cover_urls, gallery_urls, video_url, video_urls,
       location, event_start, event_end, is_sponsored, company_id, author_id, published_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
     RETURNING *`,
    [
      slug,
      b.title,
      b.subtitle || null,
      b.body || '',
      b.type || 'notizia',
      status,
      coverUrl,
      coverUrlsJson,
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

  const { coverUrl, coverUrlsJson } = resolveCoverFields({
    coverInput: b.cover_url,
    coverUrlsInput: b.cover_urls,
    prevCover: prev.cover_url,
    prevCoverUrls: prev.cover_urls,
    galleryUrls,
  });

  const { rows } = await query(
    `UPDATE articles SET
      title = $1, subtitle = $2, body = $3, type = $4, status = $5, cover_url = $6,
      cover_urls = $7, gallery_urls = $8, video_url = $9, video_urls = $10, location = $11,
      event_start = $12, event_end = $13, is_sponsored = $14,
      company_id = $15, published_at = $16, updated_at = NOW()
     WHERE id = $17
     RETURNING *`,
    [
      b.title ?? prev.title,
      b.subtitle ?? prev.subtitle,
      finalBody,
      b.type ?? prev.type,
      status,
      coverUrl,
      coverUrlsJson,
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

/** Admin: unisce un'altra sezione/evento (sourceId) dentro questa sezione (:id), accorpando locandine nel carosello, foto e video */
router.post('/:id/merge', requireStaff, async (req, res) => {
  const targetId = req.params.id;
  const sourceId = String(req.body?.sourceId || '').trim();
  if (!sourceId || sourceId === targetId) {
    return res.status(400).json({ error: 'Seleziona una sezione diversa da unire' });
  }

  const { rows: found } = await query('SELECT * FROM articles WHERE id IN ($1, $2)', [
    targetId,
    sourceId,
  ]);
  const target = found.find((r) => String(r.id) === String(targetId));
  const source = found.find((r) => String(r.id) === String(sourceId));
  if (!target || !source) {
    return res.status(404).json({ error: 'Una delle due sezioni non è stata trovata' });
  }

  const mergedCovers = [
    ...new Set(
      [
        target.cover_url,
        ...parseStringArray(target.cover_urls),
        source.cover_url,
        ...parseStringArray(source.cover_urls),
      ]
        .map((u) => String(u || '').trim())
        .filter(Boolean)
    ),
  ];

  const mergedGallery = [
    ...new Set(
      [...parseStringArray(target.gallery_urls), ...parseStringArray(source.gallery_urls)].filter(
        (u) => u && !mergedCovers.includes(u)
      )
    ),
  ];

  const mergedVideos = [
    ...new Set(
      [
        target.video_url,
        ...parseStringArray(target.video_urls),
        source.video_url,
        ...parseStringArray(source.video_urls),
      ]
        .map((u) => String(u || '').trim())
        .filter(Boolean)
    ),
  ];

  const { rows: updatedRows } = await query(
    `UPDATE articles
     SET cover_url = $1,
         cover_urls = $2,
         gallery_urls = $3,
         video_url = $4,
         video_urls = $5,
         updated_at = NOW()
     WHERE id = $6
     RETURNING *`,
    [
      mergedCovers[0] || target.cover_url || null,
      JSON.stringify(mergedCovers),
      JSON.stringify(mergedGallery),
      mergedVideos[0] || null,
      JSON.stringify(mergedVideos),
      target.id,
    ]
  );

  if (source.slug && target.slug) {
    await query('UPDATE calendar_entries SET article_slug = $1 WHERE article_slug = $2', [
      target.slug,
      source.slug,
    ]).catch(() => {});
    await query('UPDATE event_reviews SET article_slug = $1 WHERE article_slug = $2', [
      target.slug,
      source.slug,
    ]).catch(() => {});

    try {
      let redirects = {};
      const { rows: redRows } = await query(
        `SELECT value FROM site_settings WHERE key = 'slug_redirects_json'`
      );
      if (redRows[0]?.value) redirects = JSON.parse(redRows[0].value) || {};
      redirects[source.slug] = target.slug;
      await query(
        `INSERT INTO site_settings (key, value, updated_at)
         VALUES ('slug_redirects_json', $1, NOW())
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
        [JSON.stringify(redirects)]
      );
    } catch {
      // ignore redirect save error
    }
  }

  await query('DELETE FROM articles WHERE id = $1', [source.id]);
  res.json(updatedRows[0]);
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
