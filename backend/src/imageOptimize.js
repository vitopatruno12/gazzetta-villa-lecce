import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const MAX_EDGE = 1600;
const JPEG_QUALITY = 82;
const SKIP_BYTES = 350 * 1024;
const IMAGE_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif']);

function safeUnlink(filePath) {
  try {
    if (filePath && fs.existsSync(filePath)) fs.unlinkSync(filePath);
  } catch {
    /* ignore */
  }
}

export function isOptimizableImage(filePath) {
  const base = path.basename(filePath || '');
  if (base.startsWith('site-logo-')) return false;
  return IMAGE_EXT.has(path.extname(filePath || '').toLowerCase());
}

/**
 * Ridimensiona e comprime una foto caricata.
 * PNG senza trasparenza diventano JPEG, molto più leggeri in pagina.
 */
export async function optimizeImageFile(inputPath, { force = false } = {}) {
  if (!inputPath || !fs.existsSync(inputPath) || !isOptimizableImage(inputPath)) {
    return null;
  }

  const originalStat = fs.statSync(inputPath);
  const image = sharp(inputPath, { failOn: 'none', animated: false }).rotate();
  const meta = await image.metadata();
  const width = meta.width || 0;
  const height = meta.height || 0;
  const tooLarge = width > MAX_EDGE || height > MAX_EDGE;
  if (!force && originalStat.size <= SKIP_BYTES && !tooLarge) {
    return {
      outputPath: inputPath,
      filename: path.basename(inputPath),
      size: originalStat.size,
      mimetype: meta.format === 'png' ? 'image/png' : 'image/jpeg',
      changed: false,
    };
  }

  const keepPng = Boolean(meta.hasAlpha) && meta.format === 'png';
  const dir = path.dirname(inputPath);
  const base = path.basename(inputPath, path.extname(inputPath));
  const outputExt = keepPng ? '.png' : '.jpg';
  const outputPath = path.join(dir, `${base}${outputExt}`);
  const tempPath = path.join(dir, `${base}.opt${outputExt}`);

  let pipeline = sharp(inputPath, { failOn: 'none', animated: false }).rotate().resize({
    width: MAX_EDGE,
    height: MAX_EDGE,
    fit: 'inside',
    withoutEnlargement: true,
  });

  if (keepPng) {
    pipeline = pipeline.png({ compressionLevel: 9, adaptiveFiltering: true });
  } else {
    pipeline = pipeline.jpeg({ quality: JPEG_QUALITY, mozjpeg: true });
  }

  await pipeline.toFile(tempPath);
  const nextStat = fs.statSync(tempPath);
  if (nextStat.size >= originalStat.size && !tooLarge && outputPath === inputPath) {
    safeUnlink(tempPath);
    return {
      outputPath: inputPath,
      filename: path.basename(inputPath),
      size: originalStat.size,
      mimetype: keepPng ? 'image/png' : 'image/jpeg',
      changed: false,
    };
  }

  if (outputPath !== inputPath) safeUnlink(inputPath);
  if (fs.existsSync(outputPath) && outputPath !== tempPath) safeUnlink(outputPath);
  fs.renameSync(tempPath, outputPath);

  return {
    outputPath,
    filename: path.basename(outputPath),
    size: fs.statSync(outputPath).size,
    mimetype: keepPng ? 'image/png' : 'image/jpeg',
    changed: true,
    previousPath: inputPath,
  };
}
