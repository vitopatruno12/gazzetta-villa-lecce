import nodemailer from 'nodemailer';

export const OFFICIAL_EMAIL = 'info@villacomunalelecce.it';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getTargetEmail() {
  return (process.env.NOTIFY_EMAIL || OFFICIAL_EMAIL).trim() || OFFICIAL_EMAIL;
}

function getFromAddress() {
  const rawFrom = (process.env.SMTP_FROM || '').trim();
  if (rawFrom && rawFrom.includes('@')) {
    return rawFrom;
  }
  const smtpUser = (process.env.SMTP_USER || '').trim();
  const fallbackAddr =
    smtpUser && smtpUser.includes('@') && !smtpUser.endsWith('@smtp-brevo.com')
      ? smtpUser
      : OFFICIAL_EMAIL;
  const displayName = rawFrom || 'La Villa Comunale di Lecce';
  return `"${displayName.replace(/"/g, '')}" <${fallbackAddr}>`;
}

export async function sendToVillaEmail({ subject, text, html, replyTo }) {
  const to = getTargetEmail();
  const from = getFromAddress();

  const host = (process.env.SMTP_HOST || '').trim();
  const port = Number(process.env.SMTP_PORT || 587);
  const user = (process.env.SMTP_USER || '').trim();
  const pass = (process.env.SMTP_PASS || '').trim();

  const mailOptions = {
    from,
    to,
    subject,
    text,
    html,
    ...(replyTo ? { replyTo } : {}),
  };

  // 1) Invio tramite SMTP configurato (Aruba smtps.aruba.it:465 oppure Brevo / altro relay)
  if (host && user && pass) {
    try {
      const transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465 || process.env.SMTP_SECURE === 'true',
        auth: { user, pass },
      });
      await transporter.sendMail(mailOptions);
      return { sent: true, to, via: 'smtp' };
    } catch (err) {
      console.error('[mailer] Errore invio SMTP:', err.message);
    }
  }

  // 2) Tentativo diretto al server MX di villacomunalelecce.it (Aruba MX porta 25)
  try {
    const mxHost = (process.env.DIRECT_MX_HOST || 'mx.villacomunalelecce.it').trim();
    const directTransporter = nodemailer.createTransport({
      host: mxHost,
      port: 25,
      secure: false,
      connectionTimeout: 4500,
      greetingTimeout: 4500,
      socketTimeout: 6000,
      tls: { rejectUnauthorized: false },
    });
    await directTransporter.sendMail({
      ...mailOptions,
      from: `"Sito Villa Comunale Lecce" <no-reply@villacomunalelecce.it>`,
    });
    return { sent: true, to, via: 'mx' };
  } catch (err) {
    console.warn(
      `[mailer] Invio email non completato (configura SMTP_HOST/SMTP_USER/SMTP_PASS in backend/.env per ${to}):`,
      err.message
    );
    return { sent: false, to, error: err.message };
  }
}

export function buildEditorialEmailHtml({ kicker, heading, rows = [], messageLabel, messageBody }) {
  const rowsHtml = rows
    .filter(([, val]) => val !== undefined && val !== null && String(val).trim() !== '')
    .map(
      ([label, val]) => `
        <tr>
          <td style="padding:8px 12px;border-bottom:1px solid #e6dfd3;font-weight:700;color:#1c1914;width:190px;vertical-align:top;">
            ${escapeHtml(label)}
          </td>
          <td style="padding:8px 12px;border-bottom:1px solid #e6dfd3;color:#2b2620;">
            ${escapeHtml(val)}
          </td>
        </tr>`
    )
    .join('');

  return `
    <div style="font-family:Georgia,'Times New Roman',serif;max-width:640px;margin:0 auto;border:2px solid #1c1914;background:#ffffff;color:#1c1914;">
      <div style="background:#1c1914;color:#ffffff;padding:16px 20px;border-bottom:3px solid #c8102e;">
        <div style="font-family:Arial,sans-serif;font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#f3d285;">
          ${escapeHtml(kicker || 'La Villa Comunale di Lecce · Notifica dal Sito')}
        </div>
        <h2 style="margin:4px 0 0;font-size:20px;color:#ffffff;">${escapeHtml(heading)}</h2>
      </div>
      <div style="padding:18px 20px;">
        <table style="width:100%;border-collapse:collapse;font-family:Arial,sans-serif;font-size:14px;margin-bottom:16px;">
          ${rowsHtml}
        </table>
        ${
          messageBody
            ? `<div style="background:#faf7f1;border:1px solid #c9b89a;padding:14px 16px;">
                 <div style="font-family:Arial,sans-serif;font-size:11px;font-weight:700;text-transform:uppercase;color:#c8102e;margin-bottom:6px;">
                   ${escapeHtml(messageLabel || 'Messaggio')}
                 </div>
                 <div style="white-space:pre-line;font-size:15px;line-height:1.55;color:#1c1914;">${escapeHtml(messageBody)}</div>
               </div>`
            : ''
        }
      </div>
      <div style="padding:10px 20px;background:#faf6ef;border-top:1px solid #e6dfd3;font-family:Arial,sans-serif;font-size:12px;color:#5e564c;">
        Inviato automaticamente dal portale <strong>www.villacomunalelecce.it</strong> a <strong>${OFFICIAL_EMAIL}</strong>.
        Puoi rispondere direttamente a questa email per ricontattare il mittente.
      </div>
    </div>
  `;
}
