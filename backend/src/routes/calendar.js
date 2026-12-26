import { Router } from 'express';
import { query } from '../db.js';
import { requireStaff } from '../middleware/auth.js';

const router = Router();

const WEEKDAYS_IT = [
  'domenica',
  'lunedì',
  'martedì',
  'mercoledì',
  'giovedì',
  'venerdì',
  'sabato',
];

export function formatDatesLabel(isoDate) {
  if (!isoDate) return '';
  const str = String(isoDate).slice(0, 10);
  const d = new Date(`${str}T12:00:00`);
  if (Number.isNaN(d.getTime())) return str;
  return `${d.getDate()} ${WEEKDAYS_IT[d.getDay()]}`;
}

function parseExtraCategories(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.map(String).filter(Boolean);
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String).filter(Boolean) : [];
  } catch {
    return String(raw)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
}

function normalizeExtraCategories(val) {
  if (val == null || val === '') return '[]';
  if (Array.isArray(val)) return JSON.stringify(val.map(String).map((s) => s.trim()).filter(Boolean));
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed) return '[]';
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return JSON.stringify(parsed.map(String).map((s) => s.trim()).filter(Boolean));
      }
    } catch {
      /* lista separata da virgole */
    }
    return JSON.stringify(
      trimmed
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    );
  }
  return '[]';
}

function isoDateOf(value) {
  if (!value) return '';
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
}

function mapEntryRow(row, dayStatusMap = {}) {
  const isoDate = isoDateOf(row.iso_date);
  return {
    id: row.id,
    periodId: row.period_id,
    isoDate,
    dates: row.dates_label || formatDatesLabel(isoDate),
    title: row.title,
    detail: row.detail || '',
    timeBadge: row.time_badge || '',
    poster: row.poster || '',
    category: row.category || 'musica',
    extraCategories: parseExtraCategories(row.extra_categories),
    slug: row.article_slug || '',
    sortOrder: row.sort_order ?? 0,
    dayStatus: dayStatusMap[isoDate] || '',
  };
}

async function loadDayStatusMap() {
  try {
    const { rows } = await query(
      `SELECT iso_date, status, notice_slug, updated_at FROM event_day_status ORDER BY iso_date ASC`
    );
    const map = {};
    const list = rows.map((row) => {
      const isoDate = isoDateOf(row.iso_date);
      map[isoDate] = row.status;
      return {
        isoDate,
        status: row.status,
        noticeSlug: row.notice_slug || '',
        updatedAt: row.updated_at,
      };
    });
    return { map, list };
  } catch {
    return { map: {}, list: [] };
  }
}

async function loadGroupedCalendars() {
  const { rows: periods } = await query(
    `SELECT id, period_label, subtitle, sort_order
     FROM calendar_periods
     ORDER BY sort_order ASC, id ASC`
  );
  const { rows: entries } = await query(
    `SELECT *
     FROM calendar_entries
     ORDER BY iso_date ASC, sort_order ASC, id ASC`
  );
  const { map } = await loadDayStatusMap();
  const byPeriod = new Map();
  for (const e of entries) {
    const list = byPeriod.get(e.period_id) || [];
    list.push(mapEntryRow(e, map));
    byPeriod.set(e.period_id, list);
  }
  return periods.map((p) => ({
    id: p.id,
    period: p.period_label,
    subtitle: p.subtitle || '',
    sortOrder: p.sort_order ?? 0,
    entries: byPeriod.get(p.id) || [],
  }));
}

const DEFAULT_CALENDAR_POSTER_URL = '/eventi/natale-in-villa/calendario-natale-ufficiale.jpg';
const DEFAULT_CALENDAR_POSTER_TITLE =
  'Natale in Villa · Il Calendario Completo (Dicembre 2026 – Gennaio 2027)';
const DEFAULT_CALENDAR_POSTER_SUBTITLE =
  'Dal 5 dicembre al 9 gennaio · Mercatini di Natale, musica dal vivo, jam session, passeggiate con i pony, spettacolo con i falchi, laboratori e Holistic Yoga Walking';

async function loadCalendarPosterConfig() {
  const { rows } = await query(
    `SELECT key, value, updated_at
     FROM site_settings
     WHERE key IN ('calendar_poster_url', 'calendar_poster_extra_urls', 'calendar_poster_title', 'calendar_poster_subtitle')`
  );
  const map = new Map(rows.map((r) => [r.key, r.value]));
  const posterUrl = (map.get('calendar_poster_url') || '').trim() || DEFAULT_CALENDAR_POSTER_URL;
  let extraUrls = [];
  try {
    const parsed = JSON.parse(map.get('calendar_poster_extra_urls') || '[]');
    if (Array.isArray(parsed)) extraUrls = parsed.map((u) => String(u || '').trim()).filter(Boolean);
  } catch {
    extraUrls = [];
  }
  return {
    posterUrl,
    extraUrls,
    allUrls: [posterUrl, ...extraUrls.filter((u) => u !== posterUrl)],
    title: (map.get('calendar_poster_title') || '').trim() || DEFAULT_CALENDAR_POSTER_TITLE,
    subtitle:
      (map.get('calendar_poster_subtitle') || '').trim() || DEFAULT_CALENDAR_POSTER_SUBTITLE,
  };
}

async function upsertSetting(key, value) {
  await query(
    `INSERT INTO site_settings (key, value, updated_at)
     VALUES ($1, $2, NOW())
     ON CONFLICT (key) DO UPDATE
       SET value = EXCLUDED.value,
           updated_at = NOW()`,
    [key, String(value ?? '')]
  );
}

async function loadUpcomingBannerConfig() {
  const { rows } = await query(
    `SELECT key, value
     FROM site_settings
     WHERE key IN ('upcoming_banner_enabled', 'upcoming_banner_popup_enabled', 'upcoming_banner_hidden_keys')`
  );
  const map = new Map(rows.map((r) => [r.key, r.value]));
  const enabled = map.get('upcoming_banner_enabled') !== '0';
  const popupEnabled = map.get('upcoming_banner_popup_enabled') !== '0';
  let hiddenKeys = [];
  try {
    const parsed = JSON.parse(map.get('upcoming_banner_hidden_keys') || '[]');
    if (Array.isArray(parsed)) {
      hiddenKeys = [...new Set(parsed.map((k) => String(k || '').trim()).filter(Boolean))];
    }
  } catch {
    hiddenKeys = [];
  }
  return { enabled, popupEnabled, hiddenKeys };
}

/** Pubblico: impostazioni banner "I Prossimi Eventi a Breve" */
router.get('/upcoming-banner', async (_req, res) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate');
  try {
    const cfg = await loadUpcomingBannerConfig();
    res.json(cfg);
  } catch {
    res.json({ enabled: true, popupEnabled: true, hiddenKeys: [] });
  }
});

/** Admin: salva impostazioni / eventi annullati o nascosti dal banner prossimi eventi */
router.put('/upcoming-banner', requireStaff, async (req, res) => {
  try {
    const b = req.body || {};
    if (b.enabled !== undefined) {
      await upsertSetting('upcoming_banner_enabled', b.enabled ? '1' : '0');
    }
    if (b.popupEnabled !== undefined) {
      await upsertSetting('upcoming_banner_popup_enabled', b.popupEnabled ? '1' : '0');
    }
    if (Array.isArray(b.hiddenKeys)) {
      const clean = [...new Set(b.hiddenKeys.map((k) => String(k || '').trim()).filter(Boolean))];
      await upsertSetting('upcoming_banner_hidden_keys', JSON.stringify(clean));
    }
    const updated = await loadUpcomingBannerConfig();
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message || 'Errore salvataggio banner prossimi eventi' });
  }
});

/** Pubblico: calendari raggruppati per periodo */
router.get('/', async (_req, res) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate');
  try {
    const calendars = await loadGroupedCalendars();
    res.json(calendars);
  } catch (err) {
    res.status(500).json({ error: err.message || 'Errore calendario' });
  }
});

/** Pubblico: foto/locandina ufficiale del calendario eventi */
router.get('/poster', async (_req, res) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate');
  try {
    const config = await loadCalendarPosterConfig();
    res.json(config);
  } catch (err) {
    res.json({
      posterUrl: DEFAULT_CALENDAR_POSTER_URL,
      extraUrls: [],
      allUrls: [DEFAULT_CALENDAR_POSTER_URL],
      title: DEFAULT_CALENDAR_POSTER_TITLE,
      subtitle: DEFAULT_CALENDAR_POSTER_SUBTITLE,
    });
  }
});

/** Admin: aggiorna la foto/locandina ufficiale del calendario eventi */
router.put('/poster', requireStaff, async (req, res) => {
  try {
    const b = req.body || {};
    const posterUrl = String(b.posterUrl ?? b.poster_url ?? '').trim() || DEFAULT_CALENDAR_POSTER_URL;
    const extraUrls = Array.isArray(b.extraUrls)
      ? b.extraUrls.map((u) => String(u || '').trim()).filter(Boolean)
      : null;

    await upsertSetting('calendar_poster_url', posterUrl);
    if (extraUrls !== null) {
      await upsertSetting('calendar_poster_extra_urls', JSON.stringify(extraUrls));
    }
    if (b.title !== undefined) {
      await upsertSetting('calendar_poster_title', String(b.title || '').trim());
    }
    if (b.subtitle !== undefined) {
      await upsertSetting('calendar_poster_subtitle', String(b.subtitle || '').trim());
    }

    // Sincronizza anche la galleria della scheda principale "un-natale-in-villa"
    const updatedConfig = await loadCalendarPosterConfig();
    const { rows: nataleRows } = await query(
      `SELECT id, cover_url, gallery_urls FROM articles WHERE slug = 'un-natale-in-villa' LIMIT 1`
    );
    if (nataleRows[0]) {
      let currentGallery = [];
      try {
        const parsed = JSON.parse(nataleRows[0].gallery_urls || '[]');
        if (Array.isArray(parsed)) currentGallery = parsed.filter(Boolean);
      } catch {
        currentGallery = [];
      }
      // Sostituisce la prima foto-calendario mantenendo eventuali altre foto extra non-calendario
      const nonCalendarExtras = currentGallery.slice(1).filter(
        (u) => !u.includes('calendario-natale-ufficiale') && !updatedConfig.allUrls.includes(u)
      );
      const nextGallery = [...updatedConfig.allUrls, ...nonCalendarExtras];
      await query(
        `UPDATE articles SET gallery_urls = $1, updated_at = NOW() WHERE id = $2`,
        [JSON.stringify(nextGallery), nataleRows[0].id]
      );
    }

    res.json(updatedConfig);
  } catch (err) {
    res.status(500).json({ error: err.message || 'Errore salvataggio foto calendario' });
  }
});

/** Pubblico: giorni con eventi sospesi o annullati */
router.get('/day-status', async (_req, res) => {
  try {
    const { list } = await loadDayStatusMap();
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message || 'Errore stato eventi' });
  }
});

/** Admin: segna un giorno come sospeso o annullato */
router.put('/day-status/:isoDate', requireStaff, async (req, res) => {
  try {
    const isoDate = String(req.params.isoDate || '').slice(0, 10);
    const status = String(req.body?.status || '').trim().toLowerCase();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
      return res.status(400).json({ error: 'Data non valida' });
    }
    if (!['sospeso', 'annullato'].includes(status)) {
      return res.status(400).json({ error: 'Stato ammesso: sospeso o annullato' });
    }
    await query(
      `INSERT INTO event_day_status (iso_date, status, notice_slug, updated_at)
       VALUES ($1, $2, $3, NOW())
       ON CONFLICT (iso_date) DO UPDATE
         SET status = EXCLUDED.status,
             notice_slug = EXCLUDED.notice_slug,
             updated_at = NOW()`,
      [isoDate, status, String(req.body?.noticeSlug || req.body?.notice_slug || '').trim()]
    );
    const { list } = await loadDayStatusMap();
    res.json(list.find((row) => row.isoDate === isoDate) || { isoDate, status });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Errore aggiornamento stato' });
  }
});

/** Admin: togli sospeso/annullato da un giorno */
router.delete('/day-status/:isoDate', requireStaff, async (req, res) => {
  try {
    const isoDate = String(req.params.isoDate || '').slice(0, 10);
    await query('DELETE FROM event_day_status WHERE iso_date = $1', [isoDate]);
    res.status(204).end();
  } catch (err) {
    res.status(500).json({ error: err.message || 'Errore ripristino giorno' });
  }
});

/** Admin: periodi + entries */
router.get('/admin/all', requireStaff, async (_req, res) => {
  try {
    const calendars = await loadGroupedCalendars();
    res.json(calendars);
  } catch (err) {
    res.status(500).json({ error: err.message || 'Errore calendario' });
  }
});

router.post('/periods', requireStaff, async (req, res) => {
  try {
    const b = req.body || {};
    const id = String(b.id || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '');
    const period = String(b.period || b.period_label || '').trim();
    if (!id || !period) {
      return res.status(400).json({ error: 'id e period obbligatori' });
    }
    await query(
      `INSERT INTO calendar_periods (id, period_label, subtitle, sort_order)
       VALUES ($1, $2, $3, $4)`,
      [id, period, b.subtitle || '', Number(b.sort_order) || 0]
    );
    const calendars = await loadGroupedCalendars();
    res.status(201).json(calendars.find((c) => c.id === id) || { id, period, entries: [] });
  } catch (err) {
    if (String(err.message || '').includes('duplicate') || err.code === '23505') {
      return res.status(409).json({ error: 'Periodo già esistente' });
    }
    res.status(500).json({ error: err.message || 'Errore creazione periodo' });
  }
});

router.put('/periods/:id', requireStaff, async (req, res) => {
  try {
    const b = req.body || {};
    const { rows } = await query(
      `UPDATE calendar_periods
       SET period_label = COALESCE($2, period_label),
           subtitle = COALESCE($3, subtitle),
           sort_order = COALESCE($4, sort_order)
       WHERE id = $1
       RETURNING *`,
      [
        req.params.id,
        b.period != null || b.period_label != null
          ? String(b.period || b.period_label).trim()
          : null,
        b.subtitle != null ? String(b.subtitle) : null,
        b.sort_order != null ? Number(b.sort_order) : null,
      ]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Periodo non trovato' });
    const calendars = await loadGroupedCalendars();
    res.json(calendars.find((c) => c.id === req.params.id));
  } catch (err) {
    res.status(500).json({ error: err.message || 'Errore aggiornamento periodo' });
  }
});

router.delete('/periods/:id', requireStaff, async (req, res) => {
  try {
    const result = await query('DELETE FROM calendar_periods WHERE id = $1', [req.params.id]);
    if (!result.rowCount) return res.status(404).json({ error: 'Periodo non trovato' });
    res.status(204).end();
  } catch (err) {
    res.status(500).json({ error: err.message || 'Errore eliminazione periodo' });
  }
});

router.post('/entries', requireStaff, async (req, res) => {
  try {
    const b = req.body || {};
    const periodId = String(b.periodId || b.period_id || '').trim();
    const isoDate = String(b.isoDate || b.iso_date || '').slice(0, 10);
    const title = String(b.title || '').trim();
    if (!periodId || !isoDate || !title) {
      return res.status(400).json({ error: 'periodId, isoDate e title obbligatori' });
    }
    const datesLabel =
      String(b.dates || b.dates_label || '').trim() || formatDatesLabel(isoDate);
    const { rows } = await query(
      `INSERT INTO calendar_entries
         (period_id, iso_date, dates_label, title, detail, time_badge, poster,
          category, extra_categories, article_slug, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING *`,
      [
        periodId,
        isoDate,
        datesLabel,
        title,
        b.detail || '',
        b.timeBadge || b.time_badge || '',
        b.poster || '',
        b.category || 'musica',
        normalizeExtraCategories(b.extraCategories ?? b.extra_categories),
        b.slug || b.article_slug || '',
        Number(b.sortOrder ?? b.sort_order) || 0,
      ]
    );
    res.status(201).json(mapEntryRow(rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message || 'Errore creazione appuntamento' });
  }
});

router.put('/entries/:id', requireStaff, async (req, res) => {
  try {
    const b = req.body || {};
    const { rows: existing } = await query('SELECT * FROM calendar_entries WHERE id = $1', [
      req.params.id,
    ]);
    if (!existing[0]) return res.status(404).json({ error: 'Appuntamento non trovato' });
    const prev = existing[0];
    const isoDate = String(b.isoDate || b.iso_date || prev.iso_date).slice(0, 10);
    const datesLabel =
      b.dates != null || b.dates_label != null
        ? String(b.dates || b.dates_label || '').trim() || formatDatesLabel(isoDate)
        : prev.dates_label || formatDatesLabel(isoDate);
    const { rows } = await query(
      `UPDATE calendar_entries SET
         period_id = $2,
         iso_date = $3,
         dates_label = $4,
         title = $5,
         detail = $6,
         time_badge = $7,
         poster = $8,
         category = $9,
         extra_categories = $10,
         article_slug = $11,
         sort_order = $12,
         updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [
        req.params.id,
        b.periodId || b.period_id || prev.period_id,
        isoDate,
        datesLabel,
        b.title != null ? String(b.title).trim() : prev.title,
        b.detail != null ? b.detail : prev.detail,
        b.timeBadge != null || b.time_badge != null
          ? b.timeBadge || b.time_badge || ''
          : prev.time_badge,
        b.poster != null ? b.poster : prev.poster,
        b.category != null ? b.category : prev.category,
        b.extraCategories != null || b.extra_categories != null
          ? normalizeExtraCategories(b.extraCategories ?? b.extra_categories)
          : prev.extra_categories,
        b.slug != null || b.article_slug != null
          ? b.slug || b.article_slug || ''
          : prev.article_slug,
        b.sortOrder != null || b.sort_order != null
          ? Number(b.sortOrder ?? b.sort_order) || 0
          : prev.sort_order,
      ]
    );
    res.json(mapEntryRow(rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message || 'Errore aggiornamento appuntamento' });
  }
});

router.delete('/entries/:id', requireStaff, async (req, res) => {
  try {
    const result = await query('DELETE FROM calendar_entries WHERE id = $1', [req.params.id]);
    if (!result.rowCount) return res.status(404).json({ error: 'Appuntamento non trovato' });
    res.status(204).end();
  } catch (err) {
    res.status(500).json({ error: err.message || 'Errore eliminazione appuntamento' });
  }
});

export default router;
