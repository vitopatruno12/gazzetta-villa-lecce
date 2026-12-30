import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { PRESS_VILLA_TORNA_A_SPLENDERE } from './data/pressVillaTornaASplendere.js';
import { CALENDAR_SEED } from './data/calendarSeed.js';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const usePglite =
  process.env.USE_PGLITE === '1' ||
  (process.env.DATABASE_URL || '').startsWith('pglite');

let pool;
let queryImpl;

const FACEBOOK_VIDEO_URL = 'https://www.facebook.com/watch/?v=886800934367716';

async function ensureArticleVideo() {
  await queryImpl('ALTER TABLE articles ADD COLUMN IF NOT EXISTS video_url TEXT');
  await queryImpl('ALTER TABLE articles ADD COLUMN IF NOT EXISTS video_urls TEXT');
  await queryImpl('ALTER TABLE articles ADD COLUMN IF NOT EXISTS cover_urls TEXT');
  const { rows: oldChecks } = await queryImpl(`
    SELECT c.conname
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    WHERE t.relname = 'articles'
      AND c.contype = 'c'
      AND pg_get_constraintdef(c.oid) ILIKE '%notizia%'
      AND pg_get_constraintdef(c.oid) NOT ILIKE '%attrazione%'
  `).catch(() => ({ rows: [] }));
  for (const row of oldChecks) {
    await queryImpl(`ALTER TABLE articles DROP CONSTRAINT IF EXISTS "${row.conname}"`).catch(() => {});
  }
  await queryImpl('ALTER TABLE articles DROP CONSTRAINT IF EXISTS articles_type_check').catch(() => {});
  await queryImpl(
    `ALTER TABLE articles ADD CONSTRAINT articles_type_check
     CHECK (type IN ('notizia', 'evento', 'avviso', 'sponsorizzato', 'attrazione'))`
  ).catch(() => {});
  await queryImpl(`
    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL DEFAULT '',
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await queryImpl(
    `INSERT INTO articles
       (slug, title, subtitle, body, type, status, location, video_url, published_at)
     VALUES ($1, $2, $3, $4, 'notizia', 'published', $5, $6, NOW())
     ON CONFLICT (slug) DO NOTHING`,
    [
      'nuovo-volto-villa-comunale-lecce',
      'Nuovo volto per la Villa Comunale di Lecce',
      'Il progetto di riqualificazione presentato a Palazzo Carafa',
      'A Palazzo Carafa è stato presentato il progetto per la riqualificazione e la gestione della Villa Comunale: uno spazio per tutti, più sicuro e con più servizi.',
      'Villa Comunale, Lecce',
      FACEBOOK_VIDEO_URL,
    ]
  );
}

async function ensurePressVillaTornaASplendere() {
  const p = PRESS_VILLA_TORNA_A_SPLENDERE;
  await queryImpl(
    `INSERT INTO articles
       (slug, title, subtitle, body, type, status, location, published_at)
     VALUES ($1, $2, $3, $4, 'notizia', 'published', $5, NOW())
     ON CONFLICT (slug) DO UPDATE
       SET title = EXCLUDED.title,
           subtitle = EXCLUDED.subtitle,
           body = EXCLUDED.body,
           type = 'notizia',
           status = 'published',
           location = EXCLUDED.location,
           published_at = COALESCE(articles.published_at, EXCLUDED.published_at)`,
    [p.slug, p.title, p.subtitle, p.body, p.location]
  );
}

const SPONSOR_LOGOS = [
  ['bppb', 'BPPB · Banca Popolare di Puglia e Basilicata', '/pubblicita/bppb.png', 'https://www.bppb.it/'],
  ['le-mani-in-pasta', 'Le Mani in Pasta', '/pubblicita/le-mani-in-pasta.jpg', null],
  ['gazza-ladra', 'Gazza Ladra', '/pubblicita/gazza-ladra.jpg', null],
  ['le-mucche-volanti', 'Le Mucche Volanti', '/pubblicita/le-mucche-volanti.jpg', null],
  ['quarta-caffe', 'Quarta Stefania · Casa Quarta', '/pubblicita/quarta-stefania.png', 'https://www.quartastore.it/'],
  ['cristiana-vergari-academy', 'Cristiana Vergari Academy', '/pubblicita/cristiana-vergari-academy.png', 'https://www.cristianavergari.com/'],
  ['simona-quarta', 'Simona Quarta · Elevation™ Coach', '/pubblicita/simona-quarta.png', 'https://www.simonaquarta.com/'],
  ['bein-partner', 'Bein Partner', '/pubblicita/bein-partner.svg', null],
  ['caffe-izzo', 'Caffè Izzo', '/pubblicita/caffe-izzo.png', 'https://www.caffeizzo.it/'],
];

async function ensureCompanyLogos() {
  for (const [slug, name, logo, website] of SPONSOR_LOGOS) {
    await queryImpl(
      `INSERT INTO companies (name, slug, logo_url, website, city)
       VALUES ($1, $2, $3, $4, 'Lecce')
       ON CONFLICT (slug) DO UPDATE
         SET name = EXCLUDED.name,
             logo_url = COALESCE(companies.logo_url, EXCLUDED.logo_url),
             website = COALESCE(companies.website, EXCLUDED.website)`,
      [name, slug, logo, website]
    );
  }
  await queryImpl(
    `UPDATE companies SET logo_url = NULL
     WHERE slug IN ('bar-del-parco', 'farmacia-centro', 'ristorante-salento', 'andromeda-prog', 'tele-norba', 'radio-norba')`
  );
  await queryImpl(
    `UPDATE companies
     SET logo_url = '/pubblicita/bppb.png',
         website = COALESCE(website, 'https://www.bppb.it/'),
         active = TRUE
     WHERE slug = 'bppb'`
  );
  await queryImpl(
    `UPDATE companies
     SET logo_url = COALESCE(logo_url, '/pubblicita/simona-quarta.png'),
         website = COALESCE(website, 'https://www.simonaquarta.com/'),
         email = COALESCE(email, 'info@simonaquarta.com'),
         phone = COALESCE(phone, '327 707 6235'),
         active = TRUE
     WHERE slug = 'simona-quarta'`
  );
}

async function ensureReviewsAndCollaborations() {
  await queryImpl(`
    CREATE TABLE IF NOT EXISTS event_reviews (
      id SERIAL PRIMARY KEY,
      article_slug TEXT NOT NULL,
      author_name TEXT NOT NULL,
      author_email TEXT,
      rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
      title TEXT,
      comment TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'approved',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await queryImpl(
    `CREATE INDEX IF NOT EXISTS idx_event_reviews_slug
       ON event_reviews (article_slug, status, created_at DESC)`
  );
  await queryImpl(`
    CREATE TABLE IF NOT EXISTS collaboration_requests (
      id SERIAL PRIMARY KEY,
      full_name TEXT NOT NULL,
      organization TEXT,
      email TEXT NOT NULL,
      phone TEXT,
      category TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'new',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await queryImpl(
    `CREATE INDEX IF NOT EXISTS idx_collab_requests_created
       ON collaboration_requests (created_at DESC)`
  );
}

export async function initDb() {
  if (usePglite) {
    const { PGlite } = await import('@electric-sql/pglite');
    const dataDir = path.resolve(__dirname, '..', '.pglite-data');
    const db = new PGlite(dataDir);
    await db.waitReady;

    const marker = path.join(dataDir, '.initialized');
    if (!fs.existsSync(marker)) {
      const sqlDir = path.resolve(__dirname, '..', 'sql');
      const schema = fs.readFileSync(path.join(sqlDir, 'schema.sql'), 'utf8');
      const seed = fs.readFileSync(path.join(sqlDir, 'seed.sql'), 'utf8');
      // pgcrypto non serve in PGlite: gen_random_uuid è già disponibile
      const schemaSafe = schema.replace(
        /CREATE EXTENSION IF NOT EXISTS "pgcrypto";\s*/i,
        ''
      );
      await db.exec(schemaSafe);
      await db.exec(seed);
      fs.writeFileSync(marker, new Date().toISOString());
      console.log('PGlite: schema e seed applicati');
    } else {
      console.log('PGlite: database locale già inizializzato');
    }

    pool = {
      query: (text, params) => db.query(text, params),
      end: async () => db.close(),
    };
    queryImpl = (text, params) => db.query(text, params);
  } else {
    const pg = await import('pg');
    pool = new pg.default.Pool({
      connectionString: process.env.DATABASE_URL,
    });
    queryImpl = (text, params) => pool.query(text, params);
  }

  await ensureArticleVideo();
  await ensurePressVillaTornaASplendere();
  await ensureCompanyLogos();
  await ensureJemSectionEvent();
  await ensureTrhThisEvent();
  await ensureDecemberConcerts();
  await ensureSidebarHomeVideos();
  await ensureCalendarTables();
  await ensureClientAccounts();
  await ensureDisplayAdSlots();
  await ensureReviewsAndCollaborations();
  await ensurePosterCarouselConsolidation();
  await ensureCoverFromGallery();
  await ensureSimonaQuartaPage();
  const { syncAllPartnerSidebarAds } = await import('./partnerAds.js');
  await syncAllPartnerSidebarAds();
  await ensureAdminFromEnv();
}

function parseDbJsonArray(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.map((x) => String(x || '').trim()).filter(Boolean);
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.map((x) => String(x || '').trim()).filter(Boolean)
      : [];
  } catch {
    return [];
  }
}

/**
 * Unisce una tantum le due schede duplicate di Live Violin (locandina rossa 19 dic + locandina verde 13 dic)
 * in un’unica sezione Archivio dotata di carosello locandine + video della serata.
 */
async function ensurePosterCarouselConsolidation() {
  const { rows: doneFlag } = await queryImpl(
    `SELECT value FROM site_settings WHERE key = 'merge_live_violin_posters_v1'`
  );
  if (doneFlag[0]) return;

  const targetSlug = 'live-violin-speciale-natale-mxoj0bhj';
  const sourceSlug = 'live-violino-speciale-natale-con-antonio-bellucci-mxiqp76g';

  const { rows: found } = await queryImpl(
    `SELECT * FROM articles WHERE slug IN ($1, $2)`,
    [targetSlug, sourceSlug]
  );
  const target = found.find((r) => r.slug === targetSlug);
  const source = found.find((r) => r.slug === sourceSlug);

  if (target && source) {
    const posters = [
      ...new Set(
        [
          target.cover_url,
          ...parseDbJsonArray(target.cover_urls),
          source.cover_url,
          ...parseDbJsonArray(source.cover_urls),
        ]
          .map((u) => String(u || '').trim())
          .filter(Boolean)
      ),
    ];

    const eveningPhotos = [
      ...new Set(
        [...parseDbJsonArray(target.gallery_urls), ...parseDbJsonArray(source.gallery_urls)].filter(
          (u) => u && !posters.includes(u)
        )
      ),
    ];

    const mergedVideos = [
      ...new Set(
        [
          target.video_url,
          ...parseDbJsonArray(target.video_urls),
          source.video_url,
          ...parseDbJsonArray(source.video_urls),
        ]
          .map((u) => String(u || '').trim())
          .filter(Boolean)
      ),
    ];

    const mergedSubtitle =
      (target.subtitle && String(target.subtitle).trim()) ||
      'Con Antonio Bellucci · Domenica 13 e Sabato 19 dicembre';

    await queryImpl(
      `UPDATE articles
       SET cover_url = $1,
           cover_urls = $2,
           gallery_urls = $3,
           video_url = $4,
           video_urls = $5,
           subtitle = $6,
           updated_at = NOW()
       WHERE id = $7`,
      [
        posters[0] || target.cover_url || null,
        JSON.stringify(posters),
        JSON.stringify(eveningPhotos),
        mergedVideos[0] || null,
        JSON.stringify(mergedVideos),
        mergedSubtitle,
        target.id,
      ]
    );

    await queryImpl(`UPDATE calendar_entries SET article_slug = $1 WHERE article_slug = $2`, [
      targetSlug,
      sourceSlug,
    ]).catch(() => {});
    await queryImpl(`UPDATE event_reviews SET article_slug = $1 WHERE article_slug = $2`, [
      targetSlug,
      sourceSlug,
    ]).catch(() => {});

    let redirects = {};
    const { rows: redRows } = await queryImpl(
      `SELECT value FROM site_settings WHERE key = 'slug_redirects_json'`
    );
    if (redRows[0]?.value) {
      try {
        redirects = JSON.parse(redRows[0].value) || {};
      } catch {
        redirects = {};
      }
    }
    redirects[sourceSlug] = targetSlug;
    await queryImpl(
      `INSERT INTO site_settings (key, value, updated_at)
       VALUES ('slug_redirects_json', $1, NOW())
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
      [JSON.stringify(redirects)]
    );

    await queryImpl(`DELETE FROM articles WHERE id = $1`, [source.id]);
  }

  await queryImpl(
    `INSERT INTO site_settings (key, value, updated_at)
     VALUES ('merge_live_violin_posters_v1', '1', NOW())
     ON CONFLICT (key) DO NOTHING`
  );
}

/** Se manca la locandina ma c’è almeno una foto in galleria, usa quella in home. */
async function ensureCoverFromGallery() {
  await queryImpl(`
    UPDATE articles
    SET cover_url = TRIM(BOTH '"' FROM (gallery_urls::json ->> 0)),
        updated_at = NOW()
    WHERE (cover_url IS NULL OR BTRIM(cover_url) = '')
      AND gallery_urls IS NOT NULL
      AND BTRIM(gallery_urls) <> ''
      AND BTRIM(gallery_urls) <> '[]'
      AND gallery_urls::json ->> 0 IS NOT NULL
      AND BTRIM(gallery_urls::json ->> 0) <> ''
  `);
}

async function ensureCalendarTables() {
  await queryImpl(`
    CREATE TABLE IF NOT EXISTS calendar_periods (
      id TEXT PRIMARY KEY,
      period_label TEXT NOT NULL,
      subtitle TEXT DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0
    )
  `);
  await queryImpl(`
    CREATE TABLE IF NOT EXISTS calendar_entries (
      id SERIAL PRIMARY KEY,
      period_id TEXT NOT NULL REFERENCES calendar_periods(id) ON DELETE CASCADE,
      iso_date DATE NOT NULL,
      dates_label TEXT NOT NULL DEFAULT '',
      title TEXT NOT NULL,
      detail TEXT DEFAULT '',
      time_badge TEXT DEFAULT '',
      poster TEXT DEFAULT '',
      category TEXT NOT NULL DEFAULT 'musica',
      extra_categories TEXT NOT NULL DEFAULT '[]',
      article_slug TEXT DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await queryImpl(
    `CREATE INDEX IF NOT EXISTS idx_calendar_entries_period_date
       ON calendar_entries (period_id, iso_date, sort_order)`
  );
  await queryImpl(`
    CREATE TABLE IF NOT EXISTS event_day_status (
      iso_date DATE PRIMARY KEY,
      status TEXT NOT NULL CHECK (status IN ('sospeso', 'annullato')),
      notice_slug TEXT DEFAULT '',
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  await queryImpl(`
    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL DEFAULT '',
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await queryImpl(
    `INSERT INTO site_settings (key, value)
     VALUES ('calendar_poster_url', '/eventi/natale-in-villa/calendario-natale-ufficiale.jpg')
     ON CONFLICT (key) DO NOTHING`
  );

  const { rows } = await queryImpl('SELECT COUNT(*)::int AS n FROM calendar_periods');
  if ((rows[0]?.n || 0) > 0) return;

  for (const block of CALENDAR_SEED) {
    await queryImpl(
      `INSERT INTO calendar_periods (id, period_label, subtitle, sort_order)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (id) DO NOTHING`,
      [block.id, block.period, block.subtitle || '', block.sort_order || 0]
    );
    let sort = 0;
    for (const en of block.entries || []) {
      sort += 1;
      await queryImpl(
        `INSERT INTO calendar_entries
           (period_id, iso_date, dates_label, title, detail, time_badge, poster,
            category, extra_categories, article_slug, sort_order)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
        [
          block.id,
          en.iso_date,
          en.dates_label || '',
          en.title,
          en.detail || '',
          en.time_badge || '',
          en.poster || '',
          en.category || 'musica',
          JSON.stringify(en.extra_categories || []),
          en.article_slug || '',
          sort,
        ]
      );
    }
  }
}

export const SIDEBAR_VIDEOS_SLUG = 'video-sidebar-home';

const KNOWN_STATIC_VIDEO_DATES = {
  '/eventi/natale-in-villa/video-natale-in-villa.mp4': Date.parse('2026-12-05T18:00:00Z'),
  '/video/sabati-in-villa.mp4': Date.parse('2026-12-05T17:00:00Z'),
  '/video/villa-27-novembre.mp4': Date.parse('2026-11-27T18:00:00Z'),
};

export function parseSidebarVideoMeta(bodyRaw) {
  const fallback = { sortMode: 'newest', titles: {}, dates: {} };
  if (!bodyRaw) return fallback;
  try {
    const parsed = typeof bodyRaw === 'string' ? JSON.parse(bodyRaw) : bodyRaw;
    if (parsed && typeof parsed === 'object') {
      const sortMode =
        parsed.sortMode === 'oldest' || parsed.sortMode === 'manual' || parsed.sortMode === 'newest'
          ? parsed.sortMode
          : 'newest';
      const titles =
        parsed.titles && typeof parsed.titles === 'object' && !Array.isArray(parsed.titles)
          ? parsed.titles
          : {};
      const dates =
        parsed.dates && typeof parsed.dates === 'object' && !Array.isArray(parsed.dates)
          ? parsed.dates
          : {};
      return { sortMode, titles, dates };
    }
  } catch {
    /* legacy plain-text body */
  }
  return fallback;
}

export function videoTimestampOf(url, customDates = {}) {
  const clean = String(url || '').trim();
  if (!clean) return 0;
  if (customDates && customDates[clean]) {
    const raw = String(customDates[clean]).trim();
    const parsed = Date.parse(/^\d{4}-\d{2}-\d{2}$/.test(raw) ? `${raw}T12:00:00Z` : raw);
    if (!Number.isNaN(parsed) && parsed > 0) return parsed;
  }
  const m = clean.match(/\/uploads\/(\d{10,15})-/);
  if (m) {
    const ts = Number(m[1]);
    if (ts > 0) return ts;
  }
  if (KNOWN_STATIC_VIDEO_DATES[clean]) {
    return KNOWN_STATIC_VIDEO_DATES[clean];
  }
  return 0;
}

export function sortSidebarVideoUrls(urls, sortMode = 'newest', customDates = {}) {
  const unique = [...new Set((urls || []).map((u) => String(u || '').trim()).filter(Boolean))];
  if (unique.length <= 1 || sortMode === 'manual') return unique;

  return unique
    .map((u, idx) => ({ u, idx, ts: videoTimestampOf(u, customDates) }))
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

async function ensureSidebarHomeVideos() {
  await queryImpl(
    `INSERT INTO articles
      (slug, title, subtitle, body, type, status, location, cover_url, video_url, video_urls, gallery_urls, published_at)
     VALUES ($1, $2, $3, $4, 'evento', 'published', $5, NULL, NULL, '[]', '[]', NOW())
     ON CONFLICT (slug) DO NOTHING`,
    [
      SIDEBAR_VIDEOS_SLUG,
      'Video sidebar Home',
      'Video in evidenza nella colonna destra della Home',
      JSON.stringify({ sortMode: 'manual', titles: {}, dates: {} }),
      'Villa Comunale di Lecce',
    ]
  );
  // Non sovrascrivere mai l'ordine salvato dall'utente tramite frecce o pulsanti in Admin.
}

async function ensureAdminFromEnv() {
  const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || '';
  if (!adminEmail || !adminPassword) return;
  const bcrypt = (await import('bcryptjs')).default;
  const hash = await bcrypt.hash(adminPassword, 10);
  const existing = await queryImpl('SELECT id FROM users WHERE email = $1', [adminEmail]);
  if (existing.rows[0]) {
    await queryImpl('UPDATE users SET password_hash = $1, role = $2 WHERE email = $3', [
      hash,
      'admin',
      adminEmail,
    ]);
  } else {
    await queryImpl(
      `INSERT INTO users (email, password_hash, name, role)
       VALUES ($1, $2, 'Amministratore', 'admin')`,
      [adminEmail, hash]
    );
  }
}

const DISPLAY_AD_SLOTS = [
  ['sidebar-home', 'Sidebar home', 'Riquadro pubblicità in colonna destra', 300, 250],
];

const DISPLAY_AD_CREATIVES = [
  {
    company: 'bppb',
    campaign: 'Display · BPPB',
    priority: 21,
    slots: [['sidebar-home', 'BPPB · Banca Popolare di Puglia e Basilicata', '/pubblicita/bppb.png', 'https://www.bppb.it/']],
  },
  {
    company: 'quarta-caffe',
    campaign: 'Display · Quarta Stefania',
    priority: 20,
    slots: [
      [
        'sidebar-home',
        'Quarta Stefania · Casa Quarta',
        '/pubblicita/quarta-stefania.png',
        '/articolo/stefania-quarta-casa-quarta',
      ],
    ],
  },
  {
    company: 'cristiana-vergari-academy',
    campaign: 'Display · Cristiana Vergari Academy',
    priority: 19,
    slots: [
      [
        'sidebar-home',
        'Cristiana Vergari Academy',
        '/pubblicita/cristiana-vergari-academy.png',
        '/articolo/cristiana-vergari-yoga-villa-comunale',
      ],
    ],
  },
  {
    company: 'simona-quarta',
    campaign: 'Display · Simona Quarta',
    priority: 19,
    slots: [
      [
        'sidebar-home',
        'Simona Quarta · Elevation™ Coach',
        '/pubblicita/simona-quarta.png',
        'https://www.simonaquarta.com/',
      ],
    ],
  },
  {
    company: 'le-mani-in-pasta',
    campaign: 'Display · Le Mani in Pasta',
    priority: 18,
    slots: [['sidebar-home', 'Le Mani in Pasta', '/pubblicita/le-mani-in-pasta.jpg', '/sponsor']],
  },
  {
    company: 'gazza-ladra',
    campaign: 'Display · Gazza Ladra',
    priority: 16,
    slots: [['sidebar-home', 'Gazza Ladra', '/pubblicita/gazza-ladra.jpg', '/sponsor']],
  },
  {
    company: 'le-mucche-volanti',
    campaign: 'Display · Le Mucche Volanti',
    priority: 14,
    slots: [['sidebar-home', 'Le Mucche Volanti', '/pubblicita/le-mucche-volanti.jpg', '/sponsor']],
  },
  {
    company: 'bein-partner',
    campaign: 'Display · Bein Partner',
    priority: 17,
    slots: [['sidebar-home', 'Bein Partner', '/pubblicita/bein-partner.svg', '/sponsor']],
  },
  {
    company: 'caffe-izzo',
    campaign: 'Display · Caffè Izzo',
    priority: 18,
    slots: [['sidebar-home', 'Caffè Izzo', '/pubblicita/caffe-izzo.png', 'https://www.caffeizzo.it/']],
  },
];

async function ensureDisplayAdSlots() {
  for (const [code, name, description, width, height] of DISPLAY_AD_SLOTS) {
    await queryImpl(
      `INSERT INTO ad_slots (code, name, description, width, height)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (code) DO UPDATE
         SET name = EXCLUDED.name,
             description = EXCLUDED.description,
             width = EXCLUDED.width,
             height = EXCLUDED.height`,
      [code, name, description, width, height]
    );
  }

  await queryImpl(
    `UPDATE ad_creatives cr
     SET active = FALSE
     FROM ad_slots s
     WHERE cr.slot_id = s.id
       AND s.code IN ('skyscraper-left', 'skyscraper-right', 'header-leaderboard')`
  );
  await queryImpl(
    `UPDATE ad_creatives
     SET active = FALSE
     WHERE image_url LIKE '/pubblicita/banner-side-%.svg'
        OR image_url LIKE '/pubblicita/banner-sky-%.svg'
        OR image_url LIKE '/pubblicita/banner-leader-%.svg'
        OR image_url = '/pubblicita/quarta-caffe.png'`
  );
  await queryImpl(
    `UPDATE ad_creatives cr
     SET active = FALSE
     FROM ad_slots s, ad_campaigns ca, companies co
     WHERE cr.slot_id = s.id
       AND cr.campaign_id = ca.id
       AND ca.company_id = co.id
       AND s.code = 'sidebar-home'
       AND co.slug IN ('bar-del-parco', 'andromeda-prog', 'tele-norba', 'radio-norba')`
  );
  await queryImpl(
    `UPDATE ad_creatives
     SET active = FALSE
     WHERE image_url IN ('/pubblicita/andromeda-prog.png', '/pubblicita/telenorba.png', '/pubblicita/radionorba.png')`
  );

  for (const item of DISPLAY_AD_CREATIVES) {
    const company = await queryImpl('SELECT id FROM companies WHERE slug = $1', [item.company]);
    if (!company.rows.length) continue;
    const companyId = company.rows[0].id;

    let campaign = await queryImpl(
      `SELECT id FROM ad_campaigns WHERE company_id = $1 AND name = $2 LIMIT 1`,
      [companyId, item.campaign]
    );
    if (!campaign.rows.length) {
      campaign = await queryImpl(
        `INSERT INTO ad_campaigns (company_id, name, status, starts_at, ends_at, priority)
         VALUES ($1, $2, 'active', NOW() - INTERVAL '1 day', NOW() + INTERVAL '90 days', $3)
         RETURNING id`,
        [companyId, item.campaign, item.priority]
      );
    }
    const campaignId = campaign.rows[0].id;

    for (const [slotCode, title, image, clickUrl] of item.slots) {
      const slot = await queryImpl('SELECT id FROM ad_slots WHERE code = $1', [slotCode]);
      if (!slot.rows.length) continue;
      const existing = await queryImpl(
        `SELECT id FROM ad_creatives
         WHERE campaign_id = $1 AND slot_id = $2 AND image_url = $3
         LIMIT 1`,
        [campaignId, slot.rows[0].id, image]
      );
      if (existing.rows.length) {
        // Non riattivare creatività disattivate dall’admin
        continue;
      }
      await queryImpl(
        `INSERT INTO ad_creatives
           (campaign_id, slot_id, title, image_url, click_url, kind, active)
         VALUES ($1, $2, $3, $4, $5, 'banner', TRUE)`,
        [campaignId, slot.rows[0].id, title, image, clickUrl || '/sponsor']
      );
    }
  }
}

async function ensureClientAccounts() {
  const columns = [
    'first_name',
    'last_name',
    'company_name',
    'vat_number',
    'city',
    'address',
    'communication',
  ];
  for (const column of columns) {
    await queryImpl(`ALTER TABLE users ADD COLUMN IF NOT EXISTS ${column} TEXT`);
  }
  await queryImpl('ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check');
  await queryImpl(
    `ALTER TABLE users ADD CONSTRAINT users_role_check
     CHECK (role IN ('admin', 'editor', 'cliente'))`
  );
}

const JEM_BODY = `Il gruppo musicale Jem Section arriva ai Giardini pubblici Giuseppe Garibaldi. Dal 5 al 10 novembre 2026 le serate si svolgono nella Villa Comunale di Lecce.

Tappe e serate
5 novembre — Giardini pubblici Giuseppe Garibaldi
6 novembre — Giardini pubblici Giuseppe Garibaldi
7 novembre — Giardini pubblici Giuseppe Garibaldi
8 novembre — Giardini pubblici Giuseppe Garibaldi
9 novembre — Giardini pubblici Giuseppe Garibaldi
10 novembre — Giardini pubblici Giuseppe Garibaldi`;

async function ensureJemSectionEvent() {
  const fields = [
    'jem-section-giardini-garibaldi',
    'Jem Section ai Giardini pubblici Giuseppe Garibaldi',
    'Tappe e serate dal 5 al 10 novembre',
    JEM_BODY,
    'Giardini pubblici Giuseppe Garibaldi, Lecce',
    '2026-11-05',
    '2026-11-10',
  ];
  await queryImpl(
    `UPDATE articles
     SET slug = $1, title = $2, subtitle = $3, body = $4, location = $5,
         event_start = $6, event_end = $7, type = 'evento', status = 'published'
     WHERE slug IN ($1, 'jaeim-secion-giardini-garibaldi')`,
    fields
  );
  await queryImpl(
    `INSERT INTO articles
       (slug, title, subtitle, body, type, status, location, event_start, event_end, published_at)
     VALUES ($1, $2, $3, $4, 'evento', 'published', $5, $6, $7, NOW())
     ON CONFLICT (slug) DO NOTHING`,
    fields
  );
}

const THE_DYTT_PHOTOS = [
  '/eventi/the-dytt/01.jpg',
  '/eventi/the-dytt/02.jpg',
  '/eventi/the-dytt/03.jpg',
  '/eventi/the-dytt/04.jpg',
  '/eventi/the-dytt/05.jpg',
  '/eventi/the-dytt/06.jpg',
];

const THE_DYTT_VIDEOS = [
  '/eventi/the-dytt/video-01.mp4',
  '/eventi/the-dytt/video-02.mp4',
  '/eventi/the-dytt/video-03.mp4',
];

const NITECITY_PHOTOS = [
  '/eventi/nitecity/nitecity-live-01.png',
  '/eventi/nitecity/nitecity-live-02.png',
  '/eventi/nitecity/nitecity-live-03.png',
  '/eventi/nitecity/nitecity-live-04.png',
];

const NITECITY_VIDEOS = ['/eventi/nitecity/intervista-spettacolo-cantanti.mp4'];

async function ensureTrhThisEvent() {
  await queryImpl('ALTER TABLE articles ADD COLUMN IF NOT EXISTS gallery_urls TEXT');
  await queryImpl('ALTER TABLE articles ADD COLUMN IF NOT EXISTS video_urls TEXT');
  await queryImpl(`DELETE FROM articles WHERE slug = 'trh-this'`);
}

const DECEMBER_CONCERTS = [
  {
    slug: 'metropolitan-trio-christmas',
    title: 'Metropolitan Trio',
    subtitle: 'Christmas Edition. Giusy Colì, Paco Carrieri e Alessio Borgia · 12 dicembre',
    body: `Sabato 12 dicembre il Metropolitan Trio porta in scena la speciale Christmas Edition nell’ambito degli appuntamenti musicali del periodo natalizio. Sul palco Giusy Colì alla voce, Paco Carrieri al pianoforte e alle tastiere, e Alessio Borgia alla batteria.

Giusy Colì e Paco Carrieri formano da anni un sodalizio artistico consolidato nella scena salentina: lei è una delle interpreti più apprezzate della black music del territorio, capace di muoversi con naturalezza tra jazz, soul, blues e funk; lui cura gli arrangiamenti e l’architettura armonica alle tastiere.

Con la spinta ritmica di Alessio Borgia alla batteria, il trio rilegge i brani simbolo della tradizione natalizia internazionale insieme a pagine scelte del repertorio soul e jazz contemporaneo, avvolgendo il pubblico in un’atmosfera calda, intima e luminosa nel pieno delle festività dicembrine.`,
    cover: '/eventi/metropolitan-trio/locandina.jpg',
    start: '2026-12-12',
  },
  {
    slug: 'nitecity',
    title: 'NiteCity',
    subtitle: 'Partenza sabato 5 dicembre · Ore 19:00 · Funk · Disco anni ’70 e ’80 · Pop',
    body: `Sabato 5 dicembre alle ore 19:00 inaugura il calendario musicale di dicembre NiteCity, il progetto nato dall’idea di Ciki Forchetti, dj e cantante salentino che ha trasformato il ritmo e lo spirito della sua storica trasmissione radiofonica Nite City in uno spettacolo dal vivo ad alta energia nella Villa Comunale di Lecce.

La scaletta attraversa cinquant’anni di grande musica da ballare e da cantare insieme: funk, classici intramontabili della disco anni ’70 e ’80 e pop contemporaneo, intrecciando soul e sonorità dal forte impatto ritmico.

Conosciuta e seguita in tutto il Salento per il coinvolgimento diretto del pubblico, la band trasforma ogni appuntamento in una vera festa collettiva a cielo aperto, ideale per aprire il primo fine settimana natalizio tra musica, luci e condivisione.`,
    cover: '/eventi/nitecity/locandina-nitecity.jpg',
    video: '/eventi/nitecity/intervista-spettacolo-cantanti.mp4',
    videos: JSON.stringify(NITECITY_VIDEOS),
    gallery: JSON.stringify(NITECITY_PHOTOS),
    start: '2026-12-05',
    location: 'Villa Comunale Lecce · Ore 19:00',
  },
  {
    slug: 'le-circostanze',
    title: 'Le Circostanze',
    subtitle: 'La musica italiana dagli anni ’70 a oggi, dal vivo · 19 dicembre',
    body: `Sabato 19 dicembre Le Circostanze portano dal vivo un ampio e appassionato tributo alla canzone d’autore e al pop-rock italiano dagli anni ’70 fino ai giorni nostri. Sul palco la formazione salentina composta da Paolo Liberti alla voce e chitarra, Ramona Ricchiuto alla voce, Mauro De Carlo alla chitarra, Luca Sarinelli al basso e Gianmarco Razzano alla batteria.

Il concerto ripercorre melodie e parole entrate nella memoria collettiva di più generazioni: dall’intensità senza tempo di Lucio Battisti e Ornella Vanoni all’ironia graffiante di Rino Gaetano, passando per le atmosfere di Cesare Cremonini, l’energia rock di Vasco Rossi e molti altri grandi interpreti italiani.

L’intreccio delle due voci soliste e una sezione strumentale affiatata restituiscono nuova freschezza a ogni brano, regalando al pubblico del sabato prenatalizio una serata tutta da cantare dal vivo.`,
    cover: '/eventi/le-circostanze/locandina.jpg',
    start: '2026-12-19',
  },
  {
    slug: 'the-dytt',
    title: 'The Dytt',
    subtitle: 'Sabato 26 dicembre 2026 · Musica dal vivo in Villa Comunale · Rock ’n’ Roll, Blues, Funk & Soul',
    body: `Sabato 26 dicembre 2026, per la giornata di Santo Stefano nell’ambito di Natale in Villa, i The Dytt portano la loro energia dal vivo nella Villa Comunale di Lecce (dopo l’anteprima autunnale a La Jam del Caffè del Teatro). Protagonisti sul palco Leo Gaballo, Alessio Vergari, Giorgio Campiti, Francesco Perrone e Filippo Trinchera, cinque musicisti affiatati uniti dal gusto per l’interplay dal vivo, l’improvvisazione e il suono caldo degli strumenti.

The Dytt propone un viaggio sonoro avvincente nel rock ’n’ roll, nel blues, nel funk e nel soul, rileggendo con carattere grandi classici della musica internazionale e italiana. Lo spettacolo alterna atmosfere blues avvolgenti e sonorità ricercate a ritmi funky serrati, groove trascinanti e momenti di puro rock ’n’ roll.

La scaletta attraversa decenni di grande musica passando dai Beatles ai Police, da Bill Withers a Stevie Ray Vaughan, fino a John Mayer, Prince, Oasis, Daft Punk e Red Hot Chili Peppers. Sul versante italiano trovano spazio l’anima mediterranea e blues di Pino Daniele insieme a Jovanotti, Neffa e Alex Britti, in un live dinamico pensato per chi ama la musica suonata dal vivo.`,
    cover: '/eventi/the-dytt/locandina.jpg',
    gallery: JSON.stringify(THE_DYTT_PHOTOS),
    videos: JSON.stringify(THE_DYTT_VIDEOS),
    start: '2026-12-26',
    location: 'Villa Comunale di Lecce',
  },
];

const YOGA_GALLERY = [
  '/eventi/yoga-cristiana-vergari/cover.jpg',
  '/eventi/yoga-cristiana-vergari/holistic-walking.jpg',
  '/eventi/yoga-cristiana-vergari/bosco-gruppo.jpg',
  '/eventi/yoga-cristiana-vergari/bosco-yoga.jpg',
  '/eventi/yoga-cristiana-vergari/pilates-postura.jpg',
  '/eventi/yoga-cristiana-vergari/yoga-mare.jpg',
  '/eventi/yoga-cristiana-vergari/libro-yoga-bambini.jpg',
  '/eventi/yoga-cristiana-vergari/yoga-bambini-festa.jpg',
  '/eventi/yoga-cristiana-vergari/logo-yoga-bambini.jpg',
  '/eventi/yoga-cristiana-vergari/logo-academy.jpg',
];

const VILLA_LAB_GALLERY = [
  ...Array.from(
    { length: 20 },
    (_, i) => `/eventi/villa-lab/foto-${String(i + 1).padStart(2, '0')}.jpg`
  ),
  '/eventi/villa-lab/villa-lab-foto-wa-01.png',
  '/eventi/villa-lab/villa-lab-foto-wa-02.png',
];

const VILLA_LAB_VIDEOS = [
  '/eventi/villa-lab/video-villa-lab.mp4',
  '/eventi/villa-lab/video-laboratori-creativi.mp4',
];

const SIMONA_QUARTA_PAGE = {
  slug: 'simona-quarta-elevation-coach',
  title: 'Simona Quarta · Elevation™ Coach | Leadership Realizzativa applicata allo Sport',
  subtitle:
    'Il metodo Stabilità in Campo™ per atleti, allenatori, famiglie e società sportive · Incontri, crescita personale e sport nella Villa Comunale di Lecce',
  body: `Il tuo prossimo risultato non inizia dalla prossima gara. Inizia da chi sei in campo.

Sono Simona Quarta, MentorCoach e Trainer di Leadership Realizzativa applicata allo Sport ed Elevation™ Coach a Lecce. Accompagno atleti, ragazzi, allenatori e società sportive a smettere di competere per evitare l’errore e a costruire un’identità competitiva solida, consapevole e capace di sostenere nel tempo i risultati desiderati.

«L’atleta in eccellenza non è quello che non sbaglia. È quello che non perde se stesso dopo l’errore. Il risultato racconta ciò che è successo, non definisce chi sei.»

Chi è Simona Quarta · Elevation™ Coach

Il percorso professionale di Simona Quarta unisce l’architettura (da cui nasce l’attenzione ai dettagli e la capacità di osservare), l’esperienza nelle relazioni e nella costruzione di reti (il confronto con obiettivi, aspettative e scelte) e il volontariato (il valore dell’accoglienza), integrati attraverso la formazione in Elevitude nell’ambito della Realization Leadership™ / Leadership Realizzativa.

Nello sport l’attenzione si concentra sul momento esatto in cui qualcosa cambia: un punto perso, un colpo sbagliato, un risultato che pesa o il timore del giudizio altrui. Non si tratta di motivazione superficiale né di reprimere le emozioni, ma di imparare a riconoscere i segnali del corpo e della mente sotto pressione per tornare presenti e liberi nell’azione successiva.

Il Metodo Stabilità in Campo™ · I 4 Principi

Dalla paura dell’errore alla libertà competitiva: Stabilità in Campo™ è il metodo sviluppato da Simona Quarta per portare la Leadership Realizzativa negli sport individuali e di squadra attraverso quattro pilastri fondamentali:

• 01 · RESET dopo l’errore — Riconoscere l’errore come un fatto già passato senza trasformarlo nella propria identità, tornando subito disponibili all’azione successiva.
• 02 · LUCIDITÀ nel presente — Distinguere l’episodio di gioco dai giudizi automatici («sto rovinando tutto», «non posso sbagliare ancora») per ritrovare chiarezza di scelta.
• 03 · FOCUS sotto pressione — Riportare attenzione a respiro, postura e intenzione su ciò che è possibile fare adesso, quando il punteggio e la gara contano di più.
• 04 · LIBERTÀ competitiva — Scegliere ed esprimere pienamente il proprio gioco con responsabilità e autonomia, senza trattenere il talento per paura di sbagliare.

I Percorsi · Cura, Autonomia e Azione

• Per gli Atleti (sport individuali e di squadra, giovani e agonisti) — Percorsi individuali e la community annuale Club Stabilità in Campo™ per superare blocchi, esitazioni e ansia da prestazione, portando in gara con continuità la qualità espressa in allenamento.
• Per Allenatori e Maestri — Un lavoro su presenza, ascolto e comunicazione nella guida tecnica, perché l’errore diventi occasione di apprendimento e autonomia per l’atleta.
• Per Club e Società Sportive — Progetti su misura per atleti, staff tecnico e dirigenti (in presenza a Lecce, presso i club o online), in piena integrazione con la preparazione tecnica, fisica e tattica dei professionisti dello sport.

Simona Quarta nella Villa Comunale di Lecce

All’interno del calendario di iniziative nei Giardini Pubblici Giuseppe Garibaldi di Lecce, Simona Quarta porta il progetto Elevation™ Coach tra i viali della Villa Comunale con appuntamenti esperienziali all’aria aperta — come «A Natale regala una possibilità» e «La prossima mossa è tua!» — dedicati a ragazzi, genitori, famiglie e sportivi di ogni età: giochi pratici, dialogo e momenti di condivisione per scoprire ciò che lo sport insegna dentro e fuori dal campo.

Riferimenti, Sito Web e Canali Social Ufficiali
Telefono (Live Coach): 327 707 6235
Sito ufficiale: https://www.simonaquarta.com/
Chi sono: https://www.simonaquarta.com/097329a4
Il metodo Stabilità in Campo™: https://www.simonaquarta.com/ad98ac74
Percorsi per Atleti: https://www.simonaquarta.com/atleti
Allenatori e Società sportive: https://www.simonaquarta.com/allenatori-societa
Blog Leadership Realizzativa Sportiva: https://blog.simonaquarta.com/
Prenota una call conoscitiva gratuita (15 min): https://www.simonaquarta.com/bookacall
Email: info@simonaquarta.com
Instagram (@simonaquartalrs): https://www.instagram.com/simonaquartalrs/
LinkedIn: https://www.linkedin.com/in/simona-quarta-289945297`,
  cover: '/eventi/simona-quarta/logo.png',
  gallery: null,
  start: null,
  end: null,
  location: 'Villa Comunale Giuseppe Garibaldi, Lecce · Sport & Leadership Realizzativa',
};

async function ensureSimonaQuartaPage() {
  const { rows: doneFlag } = await queryImpl(
    `SELECT value FROM site_settings WHERE key = 'seed_simona_quarta_partner_page_v1'`
  );
  if (doneFlag[0]) {
    const { rows: phoneFlag } = await queryImpl(
      `SELECT value FROM site_settings WHERE key = 'update_simona_quarta_phone_v1'`
    );
    if (!phoneFlag[0]) {
      await queryImpl(
        `UPDATE articles
         SET body = REPLACE(
           body,
           'Riferimenti, Sito Web e Canali Social Ufficiali\nSito ufficiale:',
           'Riferimenti, Sito Web e Canali Social Ufficiali\nTelefono (Live Coach): 327 707 6235\nSito ufficiale:'
         )
         WHERE slug = 'simona-quarta-elevation-coach'
           AND body NOT ILIKE '%327%707%6235%'`
      ).catch(() => {});
      await queryImpl(
        `INSERT INTO site_settings (key, value, updated_at)
         VALUES ('update_simona_quarta_phone_v1', '1', NOW())
         ON CONFLICT (key) DO NOTHING`
      );
    }
    return;
  }

  const { rows: compRows } = await queryImpl(
    `SELECT id FROM companies WHERE slug = 'simona-quarta' LIMIT 1`
  );
  const companyId = compRows[0]?.id || null;

  const { rows: relatedRows } = await queryImpl(
    `SELECT cover_url
     FROM articles
     WHERE slug IN ('la-prossima-mossa-e-tua-my5nayry', 'elevation-coach-mxpyf80q')
       AND cover_url IS NOT NULL
     ORDER BY published_at DESC NULLS LAST`
  );
  const relatedCovers = [
    ...new Set(relatedRows.map((r) => String(r.cover_url || '').trim()).filter(Boolean)),
  ];
  const galleryJson = relatedCovers.length ? JSON.stringify(relatedCovers) : null;

  await queryImpl(
    `INSERT INTO articles
       (slug, title, subtitle, body, type, status, cover_url, gallery_urls, location, company_id, published_at)
     VALUES ($1, $2, $3, $4, 'evento', 'published', $5, $6, $7, $8, NOW() - INTERVAL '1 day')
     ON CONFLICT (slug) DO UPDATE
       SET company_id = COALESCE(articles.company_id, EXCLUDED.company_id),
           cover_url = COALESCE(articles.cover_url, EXCLUDED.cover_url),
           gallery_urls = COALESCE(articles.gallery_urls, EXCLUDED.gallery_urls)`,
    [
      SIMONA_QUARTA_PAGE.slug,
      SIMONA_QUARTA_PAGE.title,
      SIMONA_QUARTA_PAGE.subtitle,
      SIMONA_QUARTA_PAGE.body,
      SIMONA_QUARTA_PAGE.cover,
      galleryJson,
      SIMONA_QUARTA_PAGE.location,
      companyId,
    ]
  );

  await queryImpl(
    `INSERT INTO site_settings (key, value, updated_at)
     VALUES ('seed_simona_quarta_partner_page_v1', '1', NOW())
     ON CONFLICT (key) DO NOTHING`
  );

  // Allinea una tantum anche eventuali voci calendario di Simona Quarta alla categoria "sport-e-crescita"
  const { rows: calSportFlag } = await queryImpl(
    `SELECT value FROM site_settings WHERE key = 'migrate_sport_e_crescita_cal_v1'`
  );
  if (!calSportFlag[0]) {
    await queryImpl(
      `UPDATE calendar_entries
       SET category = 'sport-e-crescita',
           article_slug = COALESCE(NULLIF(article_slug, ''), 'simona-quarta-elevation-coach')
       WHERE title ILIKE '%Elevation%coach%'
          OR detail ILIKE '%Simona Quarta%'`
    ).catch(() => {});
    await queryImpl(
      `INSERT INTO site_settings (key, value, updated_at)
       VALUES ('migrate_sport_e_crescita_cal_v1', '1', NOW())
       ON CONFLICT (key) DO NOTHING`
    );
  }
}

const VILLA_PROGRAM_EVENTS = [
  SIMONA_QUARTA_PAGE,
  {
    slug: 'stefania-quarta-casa-quarta',
    title: 'Presepe Contemporaneo · Stefania Quarta | Quarta Store & Casa Quarta',
    subtitle:
      'Il Presepe Contemporaneo nella Villa Comunale di Lecce curato da Stefania Quarta · Arte, tradizione e creatività dal 1943',
    body: `Il Presepe Contemporaneo nella Villa Comunale di Lecce · A cura di Stefania Quarta

All’interno della rassegna Natale in Villa nei Giardini Pubblici Giuseppe Garibaldi di Lecce, Stefania Quarta cura la sezione dedicata al Presepe Contemporaneo: un percorso artistico ed emozionale che rilegge la tradizione del presepe con sensibilità contemporanea, armonia estetica, stupore e meraviglia nel cuore storico della città.

Un’installazione pensata per accompagnare famiglie, cittadini e visitatori lungo i viali della Villa Comunale, unendo radici salentine, ricerca creativa e cura dei dettagli.

Quarta Store è Stefania Quarta
Un’esperienza fatta di passione che nasce nel 1943

La mia esperienza è l’esperienza di mio padre e prima ancora dei miei nonni. È il ricordo degli insegnamenti ereditati. Tra questi la cura nella selezione dei prodotti dai sapori autentici e l’attenzione speciale verso il cliente.

Quarta Store è l’unione tra il gusto autentico della tradizione e il potere della creatività.

La tradizione è quella tramandata da padre in figlia, fatta di passione nella selezione di sapori autentici e dedizione al cliente.

La creatività è nella scelta di non far mancare mai quei sapori da nessuna casa dotandosi degli strumenti di comunicazione più innovativi e dei mezzi di consegna più efficienti. Ma anche nella sapiente selezione di ceramiche, porcellane, tessuti, vetri e latte per completare la soddisfazione di una confezione fatta a regola d’arte.

In una delicata armonia tra passato e presente è racchiuso il segreto di un’azienda che ogni giorno coccola i propri clienti sparsi nel mondo, solleticandone anche i palati più esigenti e raffinati. Un’azienda che negli anni si è specializzata nella spedizione di prodotti d’eccellenza divenendo punto di riferimento per la passione e l’affidabilità con cui lavora.

Link Quarta Store
Sito web: www.quartastore.it
Facebook: https://www.facebook.com/QuartaStore/
Instagram: https://www.instagram.com/quartastore/

Casa Quarta

Casa Quarta è un nuovo concept store che ha la pretesa di essere unico ed inimitabile perché nasce dall’esigenza di soddisfare una richiesta sempre più evidente: un luogo in cui sentirsi a casa e dove si restituisca leggerezza e “joie de vivre”.

Alla nostra gamma di prodotti si aggiunge la possibilità di degustarli in spazi accoglienti e curati nei dettagli.

Dalla più classica tazzina di espresso alla cioccolata calda fondente passando per la nostra amatissima offerta di tea e tisane accompagnate dai nostri biscottini, tutto parla di autenticità e sapori veri.

A Casa Quarta troverete torte, muffin e colazioni salate per i più esigenti ma non solo: aperitivi a buffet, coppe gelato e yogurt con frutta serviti da uno staff sorridente ed accogliente.

Casa Quarta è gioco che si declina in cambi di abbigliamento del personale che seguono i diversi momenti della giornata con un unico obiettivo: restituire stupore e meraviglia.

Link Casa Quarta
Sito web: https://www.quartastore.it/casa-quarta/
Facebook: https://www.facebook.com/CasaQuarta/
Instagram: https://www.instagram.com/casaquartastore/`,
    cover: '/eventi/quarta-stefania/logo.png',
    gallery: null,
    start: null,
    end: null,
    location: 'Villa Comunale Giuseppe Garibaldi, Lecce · Presepe Contemporaneo',
  },
  {
    slug: 'cristiana-vergari-yoga-villa-comunale',
    title: 'Cristiana Vergari | Yoga, Pilates, Holistic Yoga Walking & Yoga Bambini',
    subtitle: 'Holistic Yoga Walking alla Villa · Yoga, Pilates & Yoga Bambini Educational · Prenota la tua cuffia: 348 85 77 048',
    body: `Ciao, sono Cristiana Vergari, insegnante di Yoga e Pilates, da oltre 23 anni nel mondo del benessere e del movimento.

Sono leccese di origine, ma ho vissuto per tanti anni in Lombardia, dove ho sviluppato il mio percorso professionale, formandomi sia in Italia che all’estero.

Oggi sono felice di portare la mia esperienza nella mia terra, a Lecce, attraverso diverse attività dedicate al benessere di grandi e piccoli.

Holistic Yoga Walking: una camminata olistica all’aria aperta, accompagnata dalla musica in cuffia, che unisce movimento, Yoga, Pilates e respirazione consapevole. Un’esperienza adatta a tutti, che aiuta a scaricare lo stress, migliorare la postura, ritrovare energia e soprattutto divertirsi!

Yoga: lezioni dedicate al benessere fisico e mentale. Attraverso il movimento, il respiro e l’ascolto del corpo, lavoreremo sulla centratura mentale, sulla flessibilità e sulla capacità di ritrovare calma ed equilibrio nella vita quotidiana.

Pilates: lezioni mirate alla tonificazione muscolare, al miglioramento della postura e alla mobilità articolare. Un lavoro completo che aiuta a rinforzare il corpo, con particolare attenzione alla muscolatura profonda e al benessere della schiena.

Yoga Bambini: sono anche un punto di riferimento in Italia nel mondo dello Yoga Bambini, ideatrice del metodo Yoga Bambini Educational e autrice di un libro dedicato a questo tema, che ha raggiunto il primo posto nelle classifiche Amazon.

Il mio percorso formativo Yoga Bambini Educational è riconosciuto dal MIM (Ministero dell’Istruzione e del Merito).

Da anni mi occupo della formazione degli insegnanti e della diffusione dello Yoga nelle scuole, aiutando i bambini a conoscere il proprio corpo, riconoscere le emozioni e sviluppare maggiore consapevolezza attraverso il gioco, il movimento e il respiro.

Per questo porteremo anche lo Yoga Bambini all’interno del progetto della Villa Comunale di Lecce, con attività pensate per i più piccoli, dove imparare e divertirsi insieme.

Il mio obiettivo? Far stare bene le persone, a qualsiasi età, attraverso il movimento, con semplicità, energia e un sorriso!

Sono davvero felice di far parte di questo bellissimo progetto e di poter condividere la mia esperienza proprio nella mia Lecce!

I miei riferimenti
Prenota la tua cuffia (Holistic Yoga Walking): 348 85 77 048
Sito web: www.cristianavergari.com
Instagram: https://www.instagram.com/cristianavergari_academy?exln=MXBqdjFpdzg5ODE1Yw%3D%3D&utm_source=qr`,
    cover: '/eventi/yoga-cristiana-vergari/locandina-holistic-yoga-walking.jpg',
    video: '/eventi/yoga-cristiana-vergari/video-yoga.mp4',
    gallery: JSON.stringify(YOGA_GALLERY),
    start: null,
    end: null,
    location: 'Villa Comunale di Lecce',
  },
  {
    slug: 'mercatini-di-natale-in-villa',
    title: 'Mercatini dell’Artigianato Salentino · Diciottesimomeridiano APS',
    subtitle: '5–6, 8, 12–13, 19–20, 23–27 dicembre 2026 · 1–3 e 6 gennaio 2027 · Vero fatto a mano salentino',
    body: `I Mercatini dell’Artigianato Salentino animano i viali alberati della Villa Comunale di Lecce nell’ambito di Natale in Villa, a cura dell’Associazione Culturale Diciottesimomeridiano APS, realtà impegnata da anni nella valorizzazione della cultura, delle arti manuali, delle mostre e delle tradizioni identitarie del Salento.

Il percorso espositivo nasce per celebrare il vero “fatto a mano” locale e restituire centralità al lavoro paziente delle botteghe, lontano dalla grande produzione standardizzata: lungo gli stand maestri artigiani e creativi del territorio presentano pezzi unici realizzati interamente a mano — sculture e manufatti in pietra leccese, opere in cartapesta, ceramiche e terrecotte dipinte, lavorazioni in legno, vetro e rame, cucito creativo, tessuti, pelletteria e preziosi merletti dell’antica arte del tombolo — offrendo a famiglie, cittadini e visitatori idee regalo autentiche e atmosfere natalizie da vivere passeggiando nel parco.

Date in calendario in Villa Comunale:
• 5 – 6 dicembre 2026 (sabato 5: Musica dal vivo NiteCity)
• 8 dicembre 2026 (Immacolata, con Holistic Yoga Walking, Yoga Bambini e Flamingo and the Rocket)
• 12 – 13 dicembre 2026 (sabato 12: Visite guidate e Metropolitan Trio; domenica 13: Passeggiate con i pony)
• 19 – 20 dicembre 2026 (sabato 19: Visite guidate, Yoga Bambini e Le Circostanze; domenica 20: Passeggiate con i pony)
• 23 – 24 – 25 – 26 – 27 dicembre 2026 (con Il Villaggio di Babbo Natale, Spettacolo con i falchi il 24 e The Dytt il 26)
• 1 – 2 – 3 gennaio 2027 (1 gen Spettacolo con i falchi; 2 gen Laboratorio “La Calza Incalza” e Groovejet; 3 gen Pony e Yoga Bambini)
• 6 gennaio 2027 (Epifania, con Laboratorio Yoga Bambini ore 17:00–18:00)

Riferimenti e canali ufficiali Diciottesimomeridiano
Sito web: https://www.diciottesimomeridiano.it/
Facebook: https://www.facebook.com/Diciottesimomeridiano/`,
    cover: '/eventi/mercatini-artigianato/logo-mercatini.jpg',
    video: '/eventi/mercatini-artigianato/video-interviste-mercatini.mp4',
    videos: JSON.stringify([
      '/eventi/mercatini-artigianato/video-interviste-mercatini.mp4',
      '/eventi/mercatini-artigianato/video-inizia-il-natale-mercatini.mp4',
    ]),
    gallery: JSON.stringify([
      '/eventi/mercatini-artigianato/foto-01.jpg',
      '/eventi/mercatini-artigianato/foto-02.jpg',
      '/eventi/mercatini-artigianato/foto-03.jpg',
      '/eventi/mercatini-artigianato/foto-04.jpg',
      '/eventi/mercatini-artigianato/foto-05.jpg',
      '/eventi/mercatini-artigianato/foto-06.jpg',
    ]),
    start: '2026-12-05',
    end: '2027-01-06',
    location: 'Villa Comunale di Lecce',
  },
  {
    slug: 'festa-immacolata-villa-comunale',
    title: 'Festa dell’Immacolata Concezione',
    subtitle: '8 dicembre 2026 · Mercatini di Natale, Holistic Yoga Walking, Yoga Bambini e Musica Live (Flamingo and the Rocket)',
    body: `Martedì 8 dicembre 2026 la Villa Comunale di Lecce inaugura il cuore tradizionale delle festività con la giornata dedicata alla Festa dell’Immacolata Concezione: un appuntamento pensato per riunire generazioni diverse nel parco storico cittadino, tra il calore delle usanze salentine, la passeggiata tra gli alberi illuminati e la riscoperta dello stare insieme.

Per l’intera giornata i viali dei Giardini pubblici Giuseppe Garibaldi si animano con gli stand dei Mercatini di Natale, il benessere all’aria aperta, le attività per i più piccoli e la musica dal vivo.

In programma martedì 8 dicembre:
• Mercatini di Natale lungo i viali della Villa
• Holistic Yoga Walking (ore 9:30–10:30 e 19:00–20:00)
• Yoga Bambini (ore 17:00–18:00)
• Musica dal vivo: Flamingo and the Rocket`,
    cover: null,
    gallery: null,
    start: '2026-12-08',
    end: null,
    location: 'Villa Comunale di Lecce',
  },
  {
    slug: 'villaggio-di-babbo-natale',
    title: 'Il Villaggio di Babbo Natale',
    subtitle: '23 – 27 dicembre 2026 · Cinque giornate dedicate alla magia delle feste',
    body: `Dal 23 al 27 dicembre 2026 il cuore della Villa Comunale di Lecce si trasforma ne Il Villaggio di Babbo Natale: cinque giornate consecutive interamente dedicate allo stupore dei più piccoli, ai racconti natalizi e alla serenità delle famiglie nei giorni più attesi dell’anno.

Tra luminarie, allestimenti a tema e i profumi dei mercatini natalizi, i bambini possono vivere l’emozione dell’incontro dal vivo con Babbo Natale, partecipare a laboratori creativi e manuali pensati per stimolare fantasia e condivisione, e assistere agli appuntamenti speciali nel parco, con lo Spettacolo con i falchi nella vigilia del 24 dicembre (ore 17:00–20:00) e la musica dal vivo dei The Dytt a Santo Stefano il 26 dicembre.

In programma (23 – 27 dicembre):
• 23 dicembre: Mercatini di Natale e apertura Villaggio di Babbo Natale
• 24 dicembre: Mercatini di Natale, Villaggio di Babbo Natale e Spettacolo con i falchi (17:00–20:00)
• 25 dicembre: Mercatini di Natale e Villaggio di Babbo Natale
• 26 dicembre: Mercatini di Natale, Villaggio di Babbo Natale e Musica dal vivo con The Dytt
• 27 dicembre: Mercatini di Natale, Villaggio di Babbo Natale, Passeggiate con i pony e Laboratorio Yoga Bambini`,
    cover: '/eventi/villaggio-babbo-natale/locandina.jpg',
    gallery: null,
    start: '2026-12-23',
    end: '2026-12-27',
    location: 'Villa Comunale di Lecce',
  },
  {
    slug: 'laboratorio-cartapesta-e-argilla',
    title: 'Villa Lab · Piccole mani, grandi meraviglie — Laboratori del Legno, Cartapesta, Creta e La Calza Incalza',
    subtitle: '7, 28 e 29 dicembre 2026 · 2, 4 e 5 gennaio 2027 · Ore 10:00–12:00 e 15:00–17:00',
    body: `Villa Lab – Piccole mani, grandi meraviglie porta nella Villa Comunale di Lecce il fascino senza tempo delle botteghe artigiane salentine tradotto a misura di bambino (dai 6 anni), a cura dell’Associazione Culturale Diciottesimomeridiano: uno spazio accogliente dove giocare, creare e immaginare mettendo letteralmente le mani nella materia, tra legno, cartapesta leccese, creta, colori e tanta fantasia.

Accompagnati passo dopo passo nelle attività manuali, bambini e ragazzi scoprono come da materiali semplici e naturali possano nascere forme, decorazioni natalizie e piccoli manufatti da portare a casa come ricordo vivo dell’esperienza.

Appuntamenti e orari in calendario:
• Lunedì 7 dicembre 2026 (ore 10:00–12:00 e 15:00–17:00): Laboratorio del legno
• Lunedì 28 dicembre 2026 (ore 10:00–12:00 e 15:00–17:00): Laboratorio della cartapesta + Lupiae Comix
• Martedì 29 dicembre 2026 (ore 10:00–12:00 e 15:00–17:00): Laboratorio della creta + Collettivo Monogatari Comics
• Sabato 2 gennaio 2027: Laboratorio “La Calza Incalza” – Realizzazione della calza della Befana
• Lunedì 4 gennaio 2027: Laboratorio del legno
• Martedì 5 gennaio 2027: Laboratorio della creta

Info e prenotazioni Villa Lab
Betty: 328 617 8251`,
    cover: '/eventi/villa-lab/locandina.jpg',
    video: '/eventi/villa-lab/video-villa-lab.mp4',
    videos: JSON.stringify(VILLA_LAB_VIDEOS),
    gallery: JSON.stringify(VILLA_LAB_GALLERY),
    start: '2026-12-07',
    end: '2027-01-05',
    location: 'Villa Comunale di Lecce · Ore 10:00–12:00 e 15:00–17:00',
  },
  {
    slug: 'passeggiata-con-i-pony',
    title: 'Passeggiata con i Pony',
    subtitle: 'Tutte le domeniche · Passeggiate con pony nel parco per bambini e famiglie · Info: 327 178 0661',
    body: `Tutte le domeniche tra gli eventi della Villa Comunale di Lecce torna uno degli appuntamenti più amati dalle famiglie e dai bambini: le passeggiate con pony lungo i viali alberati dei Giardini pubblici Giuseppe Garibaldi, a cura del Centro Ippico A.S.D. Colò, pensate per avvicinare i più piccoli al contatto dolce e rispettoso con gli animali.

Accompagnati in ogni passo da personale esperto e qualificato, i bambini vivono l’emozione di una passeggiata con i pony in sella nel verde del parco in totale tranquillità e sicurezza, trasformando la domenica mattina o il pomeriggio in Villa in un ricordo speciale da condividere con tutta la famiglia.

• Passeggiate con pony nel parco a misura di bambino lungo i viali della Villa
• Accompagnamento costante da parte degli istruttori del Centro Ippico A.S.D. Colò
• Un’esperienza educativa all’aria aperta dedicata a tutta la famiglia

Info e riferimenti
Centro Ippico A.S.D. Colò · Info al 327 178 0661`,
    cover: '/eventi/passeggiata-pony/locandina-pony.png',
    gallery: null,
    start: null,
    end: null,
    location: 'Villa Comunale di Lecce · Tutte le domeniche',
  },
  {
    slug: 'spettacolo-con-i-falchi',
    title: 'Educazione Ambientale e Spettacolo con i Rapaci · Yuna Lucky Owl',
    subtitle: '11 e 24 dicembre 2026 · 1 gennaio 2027 · Volo con rapaci, Aquila delle steppe, Gufo bengalese e Falco pellegrino',
    body: `Nella cornice degli eventi della Villa Comunale di Lecce arriva l’appuntamento dedicato all’educazione ambientale e allo spettacolo e volo con rapaci in presenza, curato sul territorio tra attività didattiche, falconeria e rievocazioni storiche con Federico Quarta e il progetto salentino Yuna Lucky Owl, già raccontato anche dalle cronache per gli incontri ravvicinati dedicati a famiglie, bambini e scuole.

Durante le giornate in programma i visitatori potranno osservare da vicino tre straordinari esemplari — l’Aquila delle steppe (Aquila nipalensis), il Gufo bengalese (Bubo bengalensis) con la celebre Yuna e il Falco pellegrino (Falco peregrinus) — scoprendo i segreti del volo con i rapaci, la biologia diurna e notturna e il ruolo insostituibile che questi uccelli svolgono per la salute e l’equilibrio dell’ecosistema naturale.

Cosa prevede l’incontro in Villa:
• Sessioni didattiche interattive con osservazioni guidate da vicino e dimostrazioni sul volo con rapaci
• Esposizione di materiale, attrezzature tradizionali e libri dedicati ai rapaci e all’arte della falconeria (riconosciuta Patrimonio culturale immateriale dell’umanità UNESCO)
• Approfondimenti divulgativi sulla tutela della biodiversità e sul rispetto della fauna selvatica
• Possibilità per bambini, famiglie e visitatori di scattare foto ricordo insieme ai rapaci

Date in calendario (ore 17:00–20:00):
• Venerdì 11 dicembre 2026 (17:00–20:00)
• Giovedì 24 dicembre 2026 (17:00–20:00)
• Venerdì 1 gennaio 2027 (17:00–20:00)

Riferimenti e foto social
Instagram (@yuna.lucky.owl): https://www.instagram.com/yuna.lucky.owl`,
    cover: '/eventi/spettacolo-falchi/falco-pellegrino.jpg',
    video: '/eventi/spettacolo-falchi/video-falchi.mp4',
    gallery: JSON.stringify([
      '/eventi/spettacolo-falchi/aquila.jpg',
      '/eventi/spettacolo-falchi/gufo-reale.jpg',
    ]),
    start: '2026-12-11',
    end: '2027-01-01',
    location: 'Villa Comunale di Lecce',
  },
  {
    slug: 'musica-live-e-jam-session',
    title: 'Musica Live e Jam Session in Villa',
    subtitle: '5, 8, 12, 19 e 26 dicembre 2026 · 2 e 9 gennaio 2027 · NiteCity, Flamingo and the Rocket, Metropolitan Trio, Le Circostanze, The Dytt e Groovejet',
    body: `Per tutto il calendario delle festività gli eventi della Villa Comunale di Lecce accendono un vero palcoscenico a cielo aperto con serate musicali dal vivo, concerti e jam session dedicate all’incontro tra musicisti salentini, band affermate e giovani talenti del territorio.

Il cartellone unisce le serate musicali principali — con NiteCity, Flamingo and the Rocket, Metropolitan Trio (Christmas Edition), Le Circostanze, The Dytt e Groovejet — a momenti di condivisione musicale davanti alla storica cassa armonica, accompagnando la passeggiata tra i mercatini e gli spazi dei Giardini pubblici Giuseppe Garibaldi.

Date della musica dal vivo in calendario:
• Sabato 5 dicembre 2026: NiteCity
• Martedì 8 dicembre 2026: Flamingo and the Rocket
• Sabato 12 dicembre 2026: Metropolitan Trio
• Sabato 19 dicembre 2026: Le Circostanze
• Sabato 26 dicembre 2026: The Dytt
• Sabato 2 gennaio 2027: Groovejet
• Sabato 9 gennaio 2027: Musica dal vivo`,
    cover: '/eventi/jam-session-in-villa/locandina.jpg',
    video: '/video/sabati-in-villa.mp4',
    gallery: null,
    start: '2026-12-05',
    end: '2027-01-09',
    location: 'Villa Comunale di Lecce',
  },
  {
    slug: 'laboratorio-palline-di-natale',
    title: 'Laboratorio di Palline di Natale per Bambini · L’Albero di Natale dei Bambini',
    subtitle: 'Mercoledì 9 dicembre 2026 · Ore 16:00 · Vicino alle casette di legno · Prenotazioni: 348 8577048',
    body: `Ciao bambini! Mercoledì 9 dicembre 2026 alle ore 16:00 vi aspettiamo nella Villa Comunale di Lecce, vicino alle casette di legno, per creare insieme le vostre palline di Natale!

Appenderemo tutte le vostre creazioni a un albero speciale nel cuore dei Giardini pubblici Giuseppe Garibaldi: L’ALBERO DI NATALE DEI BAMBINI, decorato proprio da voi!

Sarà il vostro albero, nella Villa della nostra città.

Dettagli e prenotazioni:
• Data e orario: Mercoledì 9 dicembre 2026, alle ore 16:00
• Luogo: Villa Comunale di Lecce, vicino alle casette di legno
• Attività: Laboratorio creativo di palline di Natale per bambini e decorazione de L’Albero di Natale dei Bambini
• Per prenotazioni: 348 8577048`,
    cover: '/eventi/laboratorio-palline-natale/locandina.jpg',
    gallery: null,
    start: '2026-12-09',
    end: null,
    location: 'Villa Comunale di Lecce · Vicino alle casette di legno · Ore 16:00',
  },
  {
    slug: 'runcore-christmas-run',
    title: 'RUNCORE Give More · Christmas Run',
    subtitle: '20 dicembre 2026 · Villa Comunale di Lecce · 5 km non competitiva e gratuita',
    body: `Domenica 20 dicembre 2026 la Villa Comunale di Lecce, nel cuore del centro storico, ospita RUNCORE Give More · Christmas Run: una corsa natalizia di 5 km aperta a tutti, non competitiva e gratuita, pensata per unire sport, solidarietà e la magia delle feste nei Giardini pubblici Giuseppe Garibaldi.

Orari della giornata:
• Ritrovo ore 8:00
• Partenza ore 9:00

La corsa:
• 5 km per tutti
• Non competitiva · gratuita
• Iscrizione obbligatoria · massimo 100 posti

Raccolta solidale: i partecipanti sono invitati a portare indumenti nuovi o in ottime condizioni destinati alle famiglie del territorio.

Ristoro finale offerto da Andiamo S.r.l. In caso di maltempo intenso o allerta meteo l’evento potrebbe essere annullato.`,
    cover: '/eventi/runcore-christmas-run/locandina.png',
    gallery: null,
    start: '2026-12-20',
    end: null,
    location: 'Villa Comunale di Lecce · Centro storico',
  },
];

async function ensureDecemberConcerts() {
  await queryImpl(`DELETE FROM articles WHERE slug = 'lecce-comic'`);
  await queryImpl(`DELETE FROM articles WHERE slug = 'oversound-music-festival-lecce'`);
  await queryImpl(`DELETE FROM articles WHERE slug = 'lecce-sotterranea-villa-comunale'`);
  await queryImpl(`DELETE FROM articles WHERE slug = 'fontana-villa-comunale'`);
  await queryImpl(
    `UPDATE articles SET video_url = NULL WHERE slug = 'nitecity' AND video_url = '/video/sabati-in-villa.mp4'`
  );

  // Pulizia una tantum dell'evento annullato "Le Circostanze" (già rimosso dal calendario dall'admin)
  const { rows: circCleanup } = await queryImpl(
    `SELECT value FROM site_settings WHERE key = 'cleanup_cancelled_le_circostanze_v1'`
  );
  if (!circCleanup[0]) {
    await queryImpl(`DELETE FROM articles WHERE slug = 'le-circostanze'`);
    await queryImpl(`DELETE FROM calendar_entries WHERE article_slug = 'le-circostanze'`);
    await queryImpl(
      `INSERT INTO site_settings (key, value, updated_at)
       VALUES ('cleanup_cancelled_le_circostanze_v1', '1', NOW())
       ON CONFLICT (key) DO NOTHING`
    );
  }

  // Seed iniziale eseguito SOLO una volta su database nuovo: gli eventi eliminati in Admin non vengono mai ricreati ai riavvii
  const { rows: seedFlag } = await queryImpl(
    `SELECT value FROM site_settings WHERE key = 'initial_articles_seeded_v1'`
  );
  if (seedFlag[0]) return;

  const { rows: existingEventsCount } = await queryImpl(
    `SELECT COUNT(*)::int AS n FROM articles WHERE type = 'evento' AND slug <> 'video-sidebar-home'`
  );
  if ((existingEventsCount[0]?.n || 0) > 0) {
    await queryImpl(
      `INSERT INTO site_settings (key, value, updated_at)
       VALUES ('initial_articles_seeded_v1', '1', NOW())
       ON CONFLICT (key) DO NOTHING`
    );
    return;
  }

  for (const concert of DECEMBER_CONCERTS) {
    if (concert.slug === 'le-circostanze') continue;
    await queryImpl(
      `INSERT INTO articles
         (slug, title, subtitle, body, type, status, cover_url, video_url, video_urls, gallery_urls, event_start, location, published_at)
       VALUES ($1, $2, $3, $4, 'evento', 'published', $5, $6, $7, $8, $9, $10, NOW() - INTERVAL '3 days')
       ON CONFLICT (slug) DO NOTHING`,
      [
        concert.slug,
        concert.title,
        concert.subtitle,
        concert.body,
        concert.cover,
        concert.video || null,
        concert.videos || null,
        concert.gallery || null,
        concert.start,
        concert.location || null,
      ]
    );
  }

  for (const item of VILLA_PROGRAM_EVENTS) {
    await queryImpl(
      `INSERT INTO articles
         (slug, title, subtitle, body, type, status, cover_url, video_url, video_urls, gallery_urls, event_start, event_end, location, published_at)
       VALUES ($1, $2, $3, $4, 'evento', 'published', $5, $6, $7, $8, $9, $10, $11, NOW() - INTERVAL '2 days')
       ON CONFLICT (slug) DO NOTHING`,
      [
        item.slug,
        item.title,
        item.subtitle,
        item.body,
        item.cover,
        item.video || null,
        item.videos || null,
        item.gallery,
        item.start,
        item.end,
        item.location,
      ]
    );
  }

  await queryImpl(
    `INSERT INTO articles
       (slug, title, subtitle, body, type, status, cover_url, video_url, gallery_urls, location, event_start, event_end, published_at)
     VALUES ($1, $2, $3, $4, 'evento', 'published', $5, $6, $7, $8, $9, $10, NOW())
     ON CONFLICT (slug) DO NOTHING`,
    [
      'un-natale-in-villa',
      'Natale in Villa',
      'Dicembre 2026 – Gennaio 2027 · Programma ufficiale Villa Comunale di Lecce: Mercatini di Natale, Villaggio di Babbo Natale, Musica dal vivo, Laboratori, Holistic Yoga Walking, Visite guidate, Pony e Falchi',
      `Gli eventi della Villa Comunale di Lecce (Giardini pubblici Giuseppe Garibaldi) animano la città dal 5 dicembre 2026 al 9 gennaio 2027 con il ricco programma ufficiale di Natale in Villa: durante tutte le giornate di apertura sarà possibile vivere la Villa, fermarsi al bar, mangiare e trascorrere del tempo insieme.`,
      '/eventi/natale-in-villa/locandina-natale-ufficiale.jpg',
      '/eventi/natale-in-villa/video-natale-in-villa.mp4',
      JSON.stringify(['/eventi/natale-in-villa/calendario-natale-ufficiale.jpg']),
      'Villa Comunale di Lecce',
      '2026-12-05',
      '2027-01-09',
    ]
  );

  await queryImpl(
    `INSERT INTO site_settings (key, value, updated_at)
     VALUES ('initial_articles_seeded_v1', '1', NOW())
     ON CONFLICT (key) DO NOTHING`
  );
}

export { pool };

export async function query(text, params) {
  if (!queryImpl) {
    throw new Error('Database non inizializzato: chiama initDb() all’avvio');
  }
  return queryImpl(text, params);
}
