import fs from 'node:fs';
import { Router } from 'express';
import { query } from '../db.js';

const router = Router();

const DEFAULT_SITE_URL = 'https://www.villacomunalelecce.it';

export function resolveSiteUrl() {
  const configured = (process.env.PUBLIC_SITE_URL || DEFAULT_SITE_URL).trim().replace(/\/+$/, '');
  return configured || DEFAULT_SITE_URL;
}

function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeHtmlAttr(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function toAbsoluteUrl(baseUrl, pathOrUrl) {
  if (!pathOrUrl) return `${baseUrl}/`;
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const prefix = pathOrUrl.startsWith('/') ? '' : '/';
  return `${baseUrl}${prefix}${pathOrUrl}`;
}

function parseGallery(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.filter(Boolean);
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
  } catch {
    return [];
  }
}

const STATIC_PATHS = [
  { path: '/', changefreq: 'daily', priority: '1.0' },
  { path: '/sezione/evento', changefreq: 'daily', priority: '0.98' },
  { path: '/recensioni', changefreq: 'daily', priority: '0.88' },
  { path: '/sezione/evento?categoria=presepe-contemporaneo', changefreq: 'weekly', priority: '0.94' },
  { path: '/sezione/evento?categoria=sport-e-crescita', changefreq: 'weekly', priority: '0.92' },
  { path: '/sezione/evento?categoria=mercatini', changefreq: 'weekly', priority: '0.92' },
  { path: '/sezione/evento?categoria=musica', changefreq: 'weekly', priority: '0.92' },
  { path: '/sezione/evento?categoria=famiglie', changefreq: 'weekly', priority: '0.92' },
  { path: '/sezione/evento?categoria=laboratori', changefreq: 'weekly', priority: '0.90' },
  { path: '/sezione/evento?categoria=yoga', changefreq: 'weekly', priority: '0.88' },
  { path: '/sezione/evento?categoria=cultura', changefreq: 'weekly', priority: '0.86' },
  { path: '/foto', changefreq: 'daily', priority: '0.90' },
  { path: '/foto?categoria=presepe-contemporaneo', changefreq: 'weekly', priority: '0.88' },
  { path: '/foto?categoria=sport-e-crescita', changefreq: 'weekly', priority: '0.88' },
  { path: '/foto?categoria=video', changefreq: 'weekly', priority: '0.86' },
  { path: '/foto?categoria=musica', changefreq: 'weekly', priority: '0.85' },
  { path: '/foto?categoria=famiglie', changefreq: 'weekly', priority: '0.85' },
  { path: '/foto?categoria=yoga', changefreq: 'weekly', priority: '0.85' },
  { path: '/foto?categoria=mercatini', changefreq: 'weekly', priority: '0.85' },
  { path: '/foto?categoria=laboratori', changefreq: 'weekly', priority: '0.85' },
  { path: '/foto?categoria=cultura', changefreq: 'weekly', priority: '0.82' },
  { path: '/sezione/notizia', changefreq: 'daily', priority: '0.85' },
  { path: '/sezione/avviso', changefreq: 'weekly', priority: '0.75' },
  { path: '/progetto', changefreq: 'monthly', priority: '0.85' },
  { path: '/progetto/foto', changefreq: 'monthly', priority: '0.75' },
  { path: '/simona-quarta', changefreq: 'weekly', priority: '0.90' },
  { path: '/sponsor', changefreq: 'monthly', priority: '0.65' },
  { path: '/fai-pubblicita', changefreq: 'monthly', priority: '0.55' },
  { path: '/lavora-con-noi', changefreq: 'monthly', priority: '0.50' },
  { path: '/privacy', changefreq: 'monthly', priority: '0.60' },
  { path: '/eliminazione-account', changefreq: 'monthly', priority: '0.60' },
];

router.get('/robots.txt', (_req, res) => {
  const baseUrl = resolveSiteUrl();
  const body = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /api/',
    'Disallow: /admin/',
    'Disallow: /profilo',
    'Disallow: /accedi',
    '',
    `Sitemap: ${baseUrl}/sitemap.xml`,
    '',
  ].join('\n');
  res.type('text/plain; charset=utf-8').send(body);
});

router.get('/sitemap.xml', async (_req, res, next) => {
  try {
    const baseUrl = resolveSiteUrl();
    const { rows } = await query(
      `SELECT slug, title, subtitle, type, cover_url, gallery_urls, updated_at, published_at
       FROM articles
       WHERE status = 'published'
       ORDER BY published_at DESC NULLS LAST`
    );

    const today = new Date().toISOString().slice(0, 10);

    const staticEntries = STATIC_PATHS.map(
      (item) => `  <url>
    <loc>${escapeXml(`${baseUrl}${item.path}`)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${item.changefreq}</changefreq>
    <priority>${item.priority}</priority>
  </url>`
    );

    const articleEntries = rows.map((row) => {
      const mod = row.updated_at || row.published_at;
      const lastmod = mod ? new Date(mod).toISOString().slice(0, 10) : today;
      const priority = row.type === 'evento' ? '0.92' : '0.82';
      const imgs = [...new Set([row.cover_url, ...parseGallery(row.gallery_urls)].filter(Boolean))];
      const imgXml = imgs
        .slice(0, 8)
        .map(
          (img) => `    <image:image>
      <image:loc>${escapeXml(toAbsoluteUrl(baseUrl, img))}</image:loc>
      <image:title>${escapeXml(`${row.title} – Villa Comunale di Lecce`)}</image:title>
    </image:image>`
        )
        .join('\n');

      return [
        '  <url>',
        `    <loc>${escapeXml(`${baseUrl}/articolo/${row.slug}`)}</loc>`,
        `    <lastmod>${lastmod}</lastmod>`,
        '    <changefreq>weekly</changefreq>',
        `    <priority>${priority}</priority>`,
        imgXml || null,
        '  </url>',
      ]
        .filter(Boolean)
        .join('\n');
    });

    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
      ...staticEntries,
      ...articleEntries,
      '</urlset>',
    ].join('\n');

    res.set('Content-Type', 'application/xml; charset=utf-8');
    res.send(xml);
  } catch (err) {
    next(err);
  }
});

const SLUG_SERVER_KEYWORDS = {
  'passeggiata-con-i-pony':
    'passeggiate con pony, passeggiate con pony Lecce, passeggiata con i pony Villa Comunale Lecce, pony bambini Lecce, eventi della Villa Comunale Lecce',
  'spettacolo-con-i-falchi':
    'volo con rapaci, volo con rapaci Lecce, spettacolo con i rapaci Lecce, spettacolo con i falchi Villa Comunale Lecce, falconeria Lecce, Yuna Lucky Owl, eventi della Villa Comunale Lecce',
  'musica-live-e-jam-session':
    'serate musicali, serate musicali Lecce, serate musicali Villa Comunale Lecce, jam session, jam session Lecce, concerti Villa Comunale Lecce, eventi della Villa Comunale Lecce',
  'un-natale-in-villa':
    'Natale in Villa Lecce, eventi della Villa Comunale Lecce, passeggiate con pony, volo con rapaci, serate musicali, jam session, mercatini di Natale Lecce, laboratori bambini Lecce',
  'simona-quarta-elevation-coach':
    'Simona Quarta, Simona Quarta Elevation Coach, Leadership Realizzativa applicata allo Sport, Stabilità in Campo, coaching sportivo Lecce, simonaquartalrs, Villa Comunale di Lecce',
};

/**
 * Inietta dinamicamente title, description, keywords, canonical e OpenGraph nell'HTML di index.html
 * così Googlebot, WhatsApp, Facebook, Telegram e crawler leggono i meta esatti di ogni evento/articolo.
 */
export async function renderSeoIndexHtml(indexHtmlPath, req) {
  let html = await fs.promises.readFile(indexHtmlPath, 'utf8');
  const baseUrl = resolveSiteUrl();
  const pathname = req.path || '/';

  const directSimona = /^\/simona-quarta\/?$/i.test(pathname);
  const articleMatch = pathname.match(/^\/articolo\/([^/?#]+)\/?$/i);
  if (articleMatch || directSimona) {
    const slug = directSimona
      ? 'simona-quarta-elevation-coach'
      : decodeURIComponent(articleMatch[1]);
    const { rows } = await query(
      `SELECT slug, title, subtitle, body, type, cover_url
       FROM articles
       WHERE slug = $1 AND status = 'published'
       LIMIT 1`,
      [slug]
    );
    const art = rows[0];
    if (art) {
      const pageTitle = `${art.title} – Eventi e Notizie | La Villa Comunale di Lecce`;
      const cleanBody = String(art.body || '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 150);
      const desc = [art.subtitle, cleanBody].filter(Boolean).join(' — ').slice(0, 165) || art.title;
      const kw =
        SLUG_SERVER_KEYWORDS[art.slug] ||
        `${art.title}, eventi della Villa Comunale Lecce, Villa Comunale di Lecce, passeggiate con pony, volo con rapaci, serate musicali, jam session`;
      const canonical = `${baseUrl}/articolo/${art.slug}`;
      const ogImage = toAbsoluteUrl(
        baseUrl,
        art.cover_url || '/eventi/natale-in-villa/locandina-natale-ufficiale.jpg'
      );

      html = html
        .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtmlAttr(pageTitle)}</title>`)
        .replace(
          /<meta\s+name="description"[\s\S]*?\/>/i,
          `<meta name="description" content="${escapeHtmlAttr(desc)}" />`
        )
        .replace(
          /<meta\s+name="keywords"[\s\S]*?\/>/i,
          `<meta name="keywords" content="${escapeHtmlAttr(kw)}" />`
        )
        .replace(
          /<link\s+rel="canonical"[^>]*>/i,
          `<link rel="canonical" href="${escapeHtmlAttr(canonical)}" />`
        )
        .replace(
          /<meta\s+property="og:url"[^>]*>/i,
          `<meta property="og:url" content="${escapeHtmlAttr(canonical)}" />`
        )
        .replace(
          /<meta\s+property="og:title"[\s\S]*?\/>/i,
          `<meta property="og:title" content="${escapeHtmlAttr(pageTitle)}" />`
        )
        .replace(
          /<meta\s+property="og:description"[\s\S]*?\/>/i,
          `<meta property="og:description" content="${escapeHtmlAttr(desc)}" />`
        )
        .replace(
          /<meta\s+property="og:image"\s+content="[^"]*"\s*\/>/i,
          `<meta property="og:image" content="${escapeHtmlAttr(ogImage)}" />`
        )
        .replace(
          /<meta\s+name="twitter:title"[\s\S]*?\/>/i,
          `<meta name="twitter:title" content="${escapeHtmlAttr(pageTitle)}" />`
        )
        .replace(
          /<meta\s+name="twitter:description"[\s\S]*?\/>/i,
          `<meta name="twitter:description" content="${escapeHtmlAttr(desc)}" />`
        )
        .replace(
          /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/>/i,
          `<meta name="twitter:image" content="${escapeHtmlAttr(ogImage)}" />`
        );
    }
  }

  return html;
}

export default router;
