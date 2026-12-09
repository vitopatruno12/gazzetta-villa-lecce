import { Router } from 'express';
import { query } from '../db.js';
import { buildEditorialEmailHtml, OFFICIAL_EMAIL, sendToVillaEmail } from '../mailer.js';
import { requireStaff } from '../middleware/auth.js';

const router = Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.post('/', async (req, res, next) => {
  try {
    const fullName = String(req.body?.full_name || '').trim();
    const organization = String(req.body?.organization || '').trim() || null;
    const email = String(req.body?.email || '').trim();
    const phone = String(req.body?.phone || '').trim() || null;
    const category = String(req.body?.category || '').trim() || 'Informazioni / Collaborazione';
    const message = String(req.body?.message || '').trim();

    if (fullName.length < 2 || fullName.length > 100) {
      return res.status(400).json({ error: 'Inserisci il tuo nome e cognome.' });
    }
    if (!EMAIL_RE.test(email) || email.length > 140) {
      return res.status(400).json({ error: 'Inserisci un indirizzo email valido.' });
    }
    if (message.length < 8 || message.length > 2500) {
      return res
        .status(400)
        .json({ error: 'Scrivi il tuo messaggio o la tua proposta (almeno 8 caratteri).' });
    }

    const cleanOrg = organization ? organization.slice(0, 120) : null;
    const cleanPhone = phone ? phone.slice(0, 40) : null;
    const cleanCategory = category.slice(0, 80);

    const inserted = await query(
      `INSERT INTO collaboration_requests
         (full_name, organization, email, phone, category, message, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'new')
       RETURNING id, full_name, organization, email, phone, category, message, created_at`,
      [fullName, cleanOrg, email, cleanPhone, cleanCategory, message]
    );

    const subject = `[Villa Comunale Lecce] ${cleanCategory} — ${fullName}`;
    const text = [
      `Nuova richiesta dal sito www.villacomunalelecce.it`,
      `Destinatario: ${OFFICIAL_EMAIL}`,
      `--------------------------------------------------`,
      `Ambito: ${cleanCategory}`,
      `Nome e Cognome: ${fullName}`,
      cleanOrg ? ` Realtà / Azienda / Band: ${cleanOrg}` : null,
      `Email mittente: ${email}`,
      cleanPhone ? `Telefono / WhatsApp: ${cleanPhone}` : null,
      `--------------------------------------------------`,
      `Messaggio / Proposta:`,
      message,
    ]
      .filter(Boolean)
      .join('\n');

    const html = buildEditorialEmailHtml({
      kicker: 'Collaborazioni & Richieste Informazioni',
      heading: `${cleanCategory} — ${fullName}`,
      rows: [
        ['Ambito', cleanCategory],
        ['Nome e Cognome', fullName],
        ['Band / Associazione / Azienda', cleanOrg],
        ['Email', email],
        ['Telefono / WhatsApp', cleanPhone],
      ],
      messageLabel: 'Testo della richiesta / proposta',
      messageBody: message,
    });

    const mailResult = await sendToVillaEmail({
      subject,
      text,
      html,
      replyTo: email,
    });

    res.status(201).json({
      ok: true,
      email_sent: mailResult.sent,
      recipient: OFFICIAL_EMAIL,
      request: inserted.rows[0],
    });
  } catch (err) {
    next(err);
  }
});

router.get('/', requireStaff, async (_req, res, next) => {
  try {
    const result = await query(
      `SELECT *
         FROM collaboration_requests
        ORDER BY created_at DESC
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
    const allowed = new Set(['new', 'read', 'archived']);
    const status = allowed.has(req.body?.status) ? req.body.status : 'read';
    const result = await query(
      `UPDATE collaboration_requests SET status = $1 WHERE id = $2 RETURNING *`,
      [status, id]
    );
    if (!result.rows.length) {
      return res.status(404).json({ error: 'Richiesta non trovata.' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireStaff, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    await query(`DELETE FROM collaboration_requests WHERE id = $1`, [id]);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
