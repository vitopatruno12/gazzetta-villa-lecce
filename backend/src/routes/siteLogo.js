import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Router } from 'express';
import multer from 'multer';
import sharp from 'sharp';
import { query } from '../db.js';
import { requireStaff } from '../middleware/auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadRoot = path.resolve(__dirname, '..', '..', process.env.UPLOAD_DIR || 'uploads');
const publicRoot = path.resolve(__dirname, '..', '..', '..', 'frontend', 'public');

if (!fs.existsSync(uploadRoot)) {
  fs.mkdirSync(uploadRoot, { recursive: true });
}

export const DEFAULT_SITE_LOGO_URL = '/assets/logo-villa-comunale.png';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 30 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const mime = String(file.mimetype || '').toLowerCase();
    const ext = path.extname(file.originalname || '').toLowerCase();
    const okExt = new Set(['.png', '.jpg', '.jpeg', '.webp', '.avif', '.gif', '.svg']);
    if (mime.startsWith('image/') || okExt.has(ext)) {
      return cb(null, true);
    }
    return cb(new Error('Carica un file immagine valido (PNG, JPG, WebP o SVG).'));
  },
});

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

export async function loadSiteLogoConfig() {
  const { rows } = await query(
    `SELECT key, value, updated_at
     FROM site_settings
     WHERE key IN ('site_logo_url', 'site_logo_shape')`
  );
  const map = new Map(rows.map((r) => [r.key, r]));
  const rawUrl = String(map.get('site_logo_url')?.value || '').trim();
  const isCustom = Boolean(rawUrl && rawUrl !== DEFAULT_SITE_LOGO_URL);
  const logoUrl = isCustom ? rawUrl : DEFAULT_SITE_LOGO_URL;
  const rawShape = String(map.get('site_logo_shape')?.value || '').trim();
  const shape = rawShape === 'free' ? 'free' : 'circle';
  const updatedAt = map.get('site_logo_url')?.updated_at || null;
  return {
    logoUrl,
    defaultLogoUrl: DEFAULT_SITE_LOGO_URL,
    isCustom,
    shape,
    updatedAt,
  };
}

function resolveLocalLogoFile(logoUrl) {
  const clean = String(logoUrl || '').split('?')[0].trim();
  if (clean.startsWith('/uploads/')) {
    const rel = path.basename(clean);
    const full = path.join(uploadRoot, rel);
    if (fs.existsSync(full)) return full;
  }
  const cleanRel = clean.replace(/^\/+/, '');
  if (cleanRel) {
    const fullPub = path.join(publicRoot, cleanRel);
    if (fs.existsSync(fullPub)) return fullPub;
  }
  const fallback = path.join(publicRoot, 'assets', 'logo-villa-comunale.png');
  return fs.existsSync(fallback) ? fallback : null;
}

const router = Router();

/** Pubblico: configurazione logo ufficiale della testata */
router.get('/', async (_req, res) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate');
  try {
    const cfg = await loadSiteLogoConfig();
    res.json(cfg);
  } catch {
    res.json({
      logoUrl: DEFAULT_SITE_LOGO_URL,
      defaultLogoUrl: DEFAULT_SITE_LOGO_URL,
      isCustom: false,
      shape: 'circle',
      updatedAt: null,
    });
  }
});

/** Download diretto in PNG senza perdita di qualità (attuale, originale o scontornato rotondo) */
router.get('/download', async (req, res) => {
  try {
    const forceOriginal = req.query.original === '1';
    const maskCircle = req.query.circle === '1';
    const cfg = await loadSiteLogoConfig();
    const targetUrl = forceOriginal ? DEFAULT_SITE_LOGO_URL : cfg.logoUrl;
    const localFile = resolveLocalLogoFile(targetUrl);

    if (!localFile) {
      return res.status(404).json({ error: 'File del logo non trovato sul server' });
    }

    let img = sharp(localFile, { failOn: 'none', density: 300 }).rotate();
    const meta = await img.metadata();
    const w = meta.width || 1024;
    const h = meta.height || 1024;

    if (maskCircle) {
      const size = Math.min(w, h);
      const r = size / 2;
      const circleSvg = Buffer.from(
        `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg"><circle cx="${r}" cy="${r}" r="${r - 1}" fill="#fff"/></svg>`
      );
      img = img
        .resize(size, size, { fit: 'cover' })
        .ensureAlpha()
        .composite([{ input: circleSvg, blend: 'dest-in' }]);
    }

    const outBuffer = await img.png({ compressionLevel: 9 }).toBuffer();
    const fileName = forceOriginal
      ? maskCircle
        ? 'logo-villa-comunale-originale-rotondo.png'
        : 'logo-villa-comunale-originale.png'
      : maskCircle
        ? 'logo-villa-comunale-rotondo-trasparente.png'
        : 'logo-villa-comunale-lecce.png';

    res.set('Content-Type', 'image/png');
    res.set('Content-Disposition', `attachment; filename="${fileName}"`);
    res.set('Cache-Control', 'no-store');
    return res.send(outBuffer);
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Errore download logo' });
  }
});

/** Admin: carica un nuovo logo ufficiale (salvato in PNG lossless ad alta definizione) */
router.post('/upload', requireStaff, (req, res) => {
  upload.single('file')(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ error: err.message || 'Errore caricamento logo' });
    }
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({ error: 'Nessun file selezionato' });
    }

    try {
      const filename = `site-logo-${Date.now()}.png`;
      const outputPath = path.join(uploadRoot, filename);

      const processed = sharp(req.file.buffer, { failOn: 'none', density: 300 })
        .rotate()
        .resize({
          width: 2048,
          height: 2048,
          fit: 'inside',
          withoutEnlargement: true,
        })
        .png({ compressionLevel: 9 });

      const info = await processed.toFile(outputPath);
      const newUrl = `/uploads/${filename}`;

      await upsertSetting('site_logo_url', newUrl);
      if (req.body?.shape === 'free' || req.body?.shape === 'circle') {
        await upsertSetting('site_logo_shape', req.body.shape);
      }

      const cfg = await loadSiteLogoConfig();
      return res.status(201).json({
        ...cfg,
        width: info.width,
        height: info.height,
        size: info.size,
      });
    } catch (saveErr) {
      return res.status(500).json({
        error: saveErr.message || 'Impossibile elaborare l’immagine del logo',
      });
    }
  });
});

/** Admin: aggiorna impostazioni logo (forma o ripristino stemma predefinito) */
router.put('/', requireStaff, async (req, res) => {
  try {
    const b = req.body || {};
    if (b.logoUrl !== undefined) {
      const clean = String(b.logoUrl || '').trim();
      const nextVal = !clean || clean === DEFAULT_SITE_LOGO_URL ? '' : clean;
      await upsertSetting('site_logo_url', nextVal);
    }
    if (b.shape === 'circle' || b.shape === 'free') {
      await upsertSetting('site_logo_shape', b.shape);
    }
    const updated = await loadSiteLogoConfig();
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message || 'Errore salvataggio impostazioni logo' });
  }
});

export default router;
