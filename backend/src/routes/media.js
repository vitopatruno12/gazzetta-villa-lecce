import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { requireStaff } from '../middleware/auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadRoot = path.resolve(
  __dirname,
  '..',
  '..',
  process.env.UPLOAD_DIR || 'uploads'
);

if (!fs.existsSync(uploadRoot)) {
  fs.mkdirSync(uploadRoot, { recursive: true });
}

try {
  fs.accessSync(uploadRoot, fs.constants.W_OK);
} catch {
  console.error(`[media] Cartella upload non scrivibile: ${uploadRoot}`);
}

const MAX_BYTES = 150 * 1024 * 1024;
const VIDEO_EXT = new Set(['.mp4', '.webm', '.mov', '.m4v', '.avi']);
const IMAGE_EXT = new Set(['.jpg', '.jpeg', '.png', '.gif', '.webp', '.avif']);

function isAllowedFile(file) {
  const mime = String(file.mimetype || '').toLowerCase();
  const ext = path.extname(file.originalname || '').toLowerCase();
  if (mime.startsWith('image/') || mime.startsWith('video/')) return true;
  // iPhone/Windows a volte mandano application/octet-stream
  if (mime === 'application/octet-stream' || mime === '' || mime === 'application/mp4') {
    return VIDEO_EXT.has(ext) || IMAGE_EXT.has(ext);
  }
  return false;
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadRoot),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.bin';
    const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`;
    cb(null, name);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: MAX_BYTES },
  fileFilter: (_req, file, cb) => {
    if (!isAllowedFile(file)) {
      return cb(new Error('Sono consentiti solo file immagine o video (MP4/WebM/MOV)'));
    }
    cb(null, true);
  },
});

const router = Router();

router.post('/upload', requireStaff, (req, res) => {
  upload.single('file')(req, res, (err) => {
    if (err) {
      console.error('[media] upload error:', err.message || err);
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(413).json({ error: 'File troppo grande (max 150 MB)' });
        }
        return res.status(400).json({ error: err.message || 'Errore upload' });
      }
      if (err.code === 'EACCES' || err.code === 'EPERM') {
        return res.status(500).json({
          error: `Permessi cartella upload: non scrivibile (${uploadRoot})`,
        });
      }
      return res.status(400).json({ error: err.message || 'Errore upload' });
    }
    if (!req.file) return res.status(400).json({ error: 'File mancante' });
    console.log(
      `[media] OK ${req.file.filename} (${req.file.size} bytes, ${req.file.mimetype})`
    );
    return res.status(201).json({
      url: `/uploads/${req.file.filename}`,
      filename: req.file.filename,
      mimetype: req.file.mimetype,
      size: req.file.size,
    });
  });
});

export default router;
