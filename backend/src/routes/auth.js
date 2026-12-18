import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from '../db.js';
import { buildEditorialEmailHtml, OFFICIAL_EMAIL, sendToVillaEmail } from '../mailer.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

const PROFILE_FIELDS =
  'id, email, name, role, first_name, last_name, company_name, vat_number, city, address, communication, created_at';

function publicUser(row) {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    first_name: row.first_name,
    last_name: row.last_name,
    company_name: row.company_name,
    vat_number: row.vat_number,
    city: row.city,
    address: row.address,
    communication: row.communication,
    created_at: row.created_at,
  };
}

function signUser(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role, name: user.name },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

router.post('/register', async (req, res) => {
  const body = req.body || {};
  const email = String(body.email || '').toLowerCase().trim();
  const password = String(body.password || '');
  const firstName = String(body.first_name || '').trim();
  const lastName = String(body.last_name || '').trim();
  const companyName = String(body.company_name || '').trim();
  const vatNumber = String(body.vat_number || '').replace(/\s/g, '');
  const city = String(body.city || '').trim();
  const address = String(body.address || '').trim();
  const communication = String(body.communication || '').trim();

  if (!email || !password || !firstName || !lastName || !companyName || !vatNumber || !city || !address) {
    return res.status(400).json({ error: 'Compila tutti i campi obbligatori' });
  }
  if (!communication) {
    return res.status(400).json({ error: 'Scrivi una comunicazione da inviare' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Email non valida' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'La password deve avere almeno 6 caratteri' });
  }
  if (!/^\d{11}$/.test(vatNumber)) {
    return res.status(400).json({ error: 'La partita IVA deve avere 11 cifre' });
  }

  const existing = await query('SELECT id FROM users WHERE email = $1', [email]);
  if (existing.rows[0]) {
    return res.status(409).json({ error: 'Questa email è già registrata' });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const name = `${firstName} ${lastName}`;
  const { rows } = await query(
    `INSERT INTO users
       (email, password_hash, name, role, first_name, last_name, company_name, vat_number, city, address, communication)
     VALUES ($1, $2, $3, 'cliente', $4, $5, $6, $7, $8, $9, $10)
     RETURNING ${PROFILE_FIELDS}`,
    [
      email,
      passwordHash,
      name,
      firstName,
      lastName,
      companyName,
      vatNumber,
      city,
      address,
      communication,
    ]
  );
  const user = publicUser(rows[0]);

  const subject = `[Villa Comunale Lecce] Nuova comunicazione e registrazione — ${companyName} (${name})`;
  const text = [
    `Nuova registrazione e comunicazione inviata a ${OFFICIAL_EMAIL}`,
    `--------------------------------------------------`,
    `Nome e Cognome: ${name}`,
    `Ragione Sociale: ${companyName}`,
    `Partita IVA: ${vatNumber}`,
    `Città e Indirizzo: ${city} — ${address}`,
    `Email: ${email}`,
    `--------------------------------------------------`,
    `Comunicazione inviata:`,
    communication,
  ].join('\n');

  const html = buildEditorialEmailHtml({
    kicker: 'Registrazione Cliente & Comunicazioni',
    heading: `${companyName} (${name})`,
    rows: [
      ['Nome e Cognome', name],
      ['Ragione Sociale', companyName],
      ['Partita IVA', vatNumber],
      ['Città', city],
      ['Indirizzo', address],
      ['Email', email],
    ],
    messageLabel: 'Comunicazione per la Villa Comunale',
    messageBody: communication,
  });

  sendToVillaEmail({ subject, text, html, replyTo: email }).catch(() => {});

  res.status(201).json({ token: signUser(user), user });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Email e password obbligatori' });
  }

  const { rows } = await query(
    `SELECT ${PROFILE_FIELDS}, password_hash FROM users WHERE email = $1`,
    [String(email).toLowerCase().trim()]
  );
  const user = rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ error: 'Credenziali non valide' });
  }

  res.json({
    token: signUser(user),
    user: publicUser(user),
  });
});

router.get('/me', requireAuth, async (req, res) => {
  const { rows } = await query(`SELECT ${PROFILE_FIELDS} FROM users WHERE id = $1`, [req.user.id]);
  if (!rows[0]) return res.status(404).json({ error: 'Utente non trovato' });
  res.json(publicUser(rows[0]));
});

/**
 * Eliminazione immediata del proprio account Area Cliente (App Mobile & Sito Web — Apple 5.1.1v / Google Play)
 */
router.delete('/me', requireAuth, async (req, res) => {
  const { rows } = await query('SELECT id, email, role FROM users WHERE id = $1', [req.user.id]);
  const existing = rows[0];
  if (!existing) return res.status(404).json({ error: 'Account non trovato' });
  if (existing.role !== 'cliente') {
    return res
      .status(403)
      .json({ error: 'Gli account amministrativi non possono essere eliminati da questa sezione.' });
  }

  await query('DELETE FROM collaboration_requests WHERE LOWER(email) = LOWER($1)', [
    existing.email,
  ]).catch(() => {});
  await query('DELETE FROM event_reviews WHERE LOWER(author_email) = LOWER($1)', [
    existing.email,
  ]).catch(() => {});
  await query("DELETE FROM users WHERE id = $1 AND role = 'cliente'", [existing.id]);

  res.json({
    ok: true,
    message: 'Il tuo account e i dati personali associati sono stati eliminati definitivamente.',
  });
});

/**
 * Eliminazione account tramite pagina web pubblica (/elimina-account — requisito Google Play Console senza app installata)
 */
router.post('/delete-account', async (req, res) => {
  const { email, password } = req.body || {};
  const cleanEmail = String(email || '').toLowerCase().trim();
  if (!cleanEmail || !password) {
    return res.status(400).json({ error: 'Inserisci email e password dell’account da eliminare.' });
  }

  const { rows } = await query(
    'SELECT id, email, role, password_hash FROM users WHERE LOWER(email) = $1',
    [cleanEmail]
  );
  const existing = rows[0];
  if (!existing || !(await bcrypt.compare(String(password), existing.password_hash))) {
    return res.status(401).json({ error: 'Credenziali non valide o account già eliminato.' });
  }
  if (existing.role !== 'cliente') {
    return res
      .status(403)
      .json({ error: 'Gli account amministrativi non possono essere eliminati da questo modulo.' });
  }

  await query('DELETE FROM collaboration_requests WHERE LOWER(email) = LOWER($1)', [
    existing.email,
  ]).catch(() => {});
  await query('DELETE FROM event_reviews WHERE LOWER(author_email) = LOWER($1)', [
    existing.email,
  ]).catch(() => {});
  await query("DELETE FROM users WHERE id = $1 AND role = 'cliente'", [existing.id]);

  res.json({
    ok: true,
    message: 'Il tuo account e i dati personali associati sono stati eliminati definitivamente.',
  });
});

export default router;
