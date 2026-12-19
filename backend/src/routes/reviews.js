import { Router } from 'express';
import { query } from '../db.js';
import { buildEditorialEmailHtml, sendToVillaEmail } from '../mailer.js';
import { requireStaff } from '../middleware/auth.js';

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    const slug = typeof req.query.slug === 'string' ? req.query.slug.trim() : '';
    const limit = Math.min(Math.max(Number(req.query.limit) || 60, 1), 200);

    const params = [];
    let where = `WHERE r.status = 'approved'`;
    if (slug) {
      params.push(slug);
      where += ` AND r.article_slug = $${params.length}`;
    }
    params.push(limit);

    const reviewsRes = await query(
      `SELECT r.id,
              r.article_slug,
              r.author_name,
              r.rating,
              r.title,
              r.comment,
              r.created_at,
              a.title AS event_title,
              a.cover_url AS event_cover
         FROM event_reviews r
         LEFT JOIN articles a ON a.slug = r.article_slug
         ${where}
        ORDER BY r.created_at DESC
        LIMIT $${params.length}`,
      params
    );

    const summaryParams = slug ? [slug] : [];
    const summaryRes = await query(
      `SELECT COUNT(*)::int AS total,
              COALESCE(ROUND(AVG(rating)::numeric, 1), 0)::float AS average,
              COUNT(*) FILTER (WHERE rating = 5)::int AS stars_5,
              COUNT(*) FILTER (WHERE rating = 4)::int AS stars_4,
              COUNT(*) FILTER (WHERE rating = 3)::int AS stars_3,
              COUNT(*) FILTER (WHERE rating = 2)::int AS stars_2,
              COUNT(*) FILTER (WHERE rating = 1)::int AS stars_1
         FROM event_reviews
        WHERE status = 'approved'
          ${slug ? 'AND article_slug = $1' : ''}`,
      summaryParams
    );

    const byEventRes = await query(
      `SELECT a.slug,
              a.title,
              a.subtitle,
              a.cover_url,
              a.event_start,
              COUNT(r.id)::int AS review_count,
              COALESCE(ROUND(AVG(r.rating)::numeric, 1), 0)::float AS average_rating
         FROM articles a
         LEFT JOIN event_reviews r
           ON r.article_slug = a.slug AND r.status = 'approved'
        WHERE a.type IN ('evento', 'attrazione')
          AND a.status = 'published'
          AND a.slug NOT IN ('trh-this', 'video-sidebar-home')
        GROUP BY a.id, a.slug, a.title, a.subtitle, a.cover_url, a.event_start
        ORDER BY review_count DESC, a.published_at DESC`
    );

    res.json({
      reviews: reviewsRes.rows,
      summary: summaryRes.rows[0] || {
        total: 0,
        average: 0,
        stars_5: 0,
        stars_4: 0,
        stars_3: 0,
        stars_2: 0,
        stars_1: 0,
      },
      events: byEventRes.rows,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const articleSlug = String(req.body?.article_slug || '').trim();
    const authorName = String(req.body?.author_name || '').trim();
    const authorEmail = String(req.body?.author_email || '').trim() || null;
    const title = String(req.body?.title || '').trim() || null;
    const comment = String(req.body?.comment || '').trim();
    const rating = Number(req.body?.rating);

    if (!articleSlug) {
      return res.status(400).json({ error: 'Seleziona l’evento da recensire.' });
    }
    if (authorName.length < 2 || authorName.length > 80) {
      return res.status(400).json({ error: 'Inserisci il tuo nome (da 2 a 80 caratteri).' });
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Seleziona una valutazione da 1 a 5 stelle.' });
    }
    if (comment.length < 5 || comment.length > 1500) {
      return res
        .status(400)
        .json({ error: 'Scrivi una recensione di almeno 5 caratteri (massimo 1500).' });
    }
    if (title && title.length > 120) {
      return res.status(400).json({ error: 'Il titolo della recensione è troppo lungo.' });
    }
    if (authorEmail && authorEmail.length > 140) {
      return res.status(400).json({ error: 'Email non valida.' });
    }

    const eventCheck = await query(
      `SELECT slug, title, cover_url
         FROM articles
        WHERE slug = $1 AND type IN ('evento', 'attrazione') AND status = 'published'
        LIMIT 1`,
      [articleSlug]
    );
    if (eventCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Evento non trovato.' });
    }

    const inserted = await query(
      `INSERT INTO event_reviews
         (article_slug, author_name, author_email, rating, title, comment, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'approved')
       RETURNING id, article_slug, author_name, rating, title, comment, created_at`,
      [articleSlug, authorName, authorEmail, rating, title, comment]
    );

    const row = inserted.rows[0];
    const evTitle = eventCheck.rows[0].title;

    sendToVillaEmail({
      subject: `[Villa Comunale Lecce] Nuova recensione (${rating}★) — ${evTitle}`,
      text: `Nuova recensione su "${evTitle}"\nAutore: ${authorName}${authorEmail ? ` (${authorEmail})` : ''}\nValutazione: ${rating}/5\n${title ? `Titolo: ${title}\n` : ''}\nRecensione:\n${comment}`,
      html: buildEditorialEmailHtml({
        kicker: 'Nuova Recensione Evento',
        heading: `${evTitle} · ${'★'.repeat(rating)} (${rating}/5)`,
        rows: [
          ['Evento', evTitle],
          ['Autore', authorName],
          ['Email', authorEmail],
          ['Valutazione', `${rating} / 5`],
          ['Titolo', title],
        ],
        messageLabel: 'Testo della recensione',
        messageBody: comment,
      }),
      replyTo: authorEmail || undefined,
    }).catch(() => {});

    res.status(201).json({
      ...row,
      event_title: evTitle,
      event_cover: eventCheck.rows[0].cover_url,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/admin', requireStaff, async (_req, res, next) => {
  try {
    const result = await query(
      `SELECT r.*, a.title AS event_title
         FROM event_reviews r
         LEFT JOIN articles a ON a.slug = r.article_slug
        ORDER BY r.created_at DESC
        LIMIT 300`
    );
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', requireStaff, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const status = req.body?.status === 'hidden' ? 'hidden' : 'approved';
    const result = await query(
      `UPDATE event_reviews SET status = $1 WHERE id = $2 RETURNING *`,
      [status, id]
    );
    if (!result.rows.length) {
      return res.status(404).json({ error: 'Recensione non trovata.' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireStaff, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    await query(`DELETE FROM event_reviews WHERE id = $1`, [id]);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
