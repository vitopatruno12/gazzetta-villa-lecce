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

function mapEntryRow(row) {
  const isoDate =
    row.iso_date instanceof Date
      ? row.iso_date.toISOString().slice(0, 10)
      : String(row.iso_date || '').slice(0, 10);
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
  };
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
  const byPeriod = new Map();
  for (const e of entries) {
    const list = byPeriod.get(e.period_id) || [];
    list.push(mapEntryRow(e));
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

/** Pubblico: calendari raggruppati per periodo */
router.get('/', async (_req, res) => {
  try {
    const calendars = await loadGroupedCalendars();
    res.json(calendars);
  } catch (err) {
    res.status(500).json({ error: err.message || 'Errore calendario' });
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
