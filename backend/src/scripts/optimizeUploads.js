/**
 * Comprime foto e video già caricati in /uploads e aggiorna gli URL nel database.
 * Uso: node src/scripts/optimizeUploads.js
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { initDb, query } from '../db.js';
import { optimizeImageFile, isOptimizableImage } from '../imageOptimize.js';
import {
  extractVideoPoster,
  hasFfmpeg,
  isVideoFile,
  walkVideoFiles,
} from '../videoPoster.js';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadRoot = path.resolve(__dirname, '..', '..', process.env.UPLOAD_DIR || 'uploads');
const VIDEO_EXT = new Set(['.mp4', '.webm', '.mov', '.m4v']);
const VIDEO_MIN_BYTES = 12 * 1024 * 1024;
const publicRoot = path.resolve(__dirname, '..', '..', '..', 'frontend', 'public');

function compressVideo(inputPath) {
  const tempPath = `${inputPath}.opt.mp4`;
  const result = spawnSync(
    'ffmpeg',
    [
      '-y',
      '-i',
      inputPath,
      '-vf',
      "scale='min(1280,iw)':-2",
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-crf',
      '28',
      '-c:a',
      'aac',
      '-b:a',
      '128k',
      '-movflags',
      '+faststart',
      tempPath,
    ],
    { encoding: 'utf8' }
  );
  if (result.status !== 0 || !fs.existsSync(tempPath)) {
    if (fs.existsSync(tempPath)) fs.unlinkSync(tempPath);
    return null;
  }
  const before = fs.statSync(inputPath).size;
  const after = fs.statSync(tempPath).size;
  if (after >= before * 0.92) {
    fs.unlinkSync(tempPath);
    return null;
  }
  const outputPath = inputPath.replace(/\.[^.]+$/, '.mp4');
  if (outputPath !== inputPath && fs.existsSync(inputPath)) fs.unlinkSync(inputPath);
  if (fs.existsSync(outputPath) && outputPath !== tempPath) fs.unlinkSync(outputPath);
  fs.renameSync(tempPath, outputPath);
  return {
    outputPath,
    filename: path.basename(outputPath),
    size: after,
    previousName: path.basename(inputPath),
  };
}

async function replaceUrlEverywhere(fromUrl, toUrl) {
  if (!fromUrl || !toUrl || fromUrl === toUrl) return;
  const tables = [
    ['articles', ['cover_url', 'cover_urls', 'gallery_urls', 'video_url', 'video_urls', 'body']],
    ['companies', ['logo_url']],
    ['ad_creatives', ['image_url', 'html_body']],
    ['site_settings', ['value']],
    ['calendar_entries', ['poster']],
  ];

  for (const [table, columns] of tables) {
    for (const column of columns) {
      try {
        await query(
          `UPDATE ${table}
           SET ${column} = REPLACE(${column}, $1, $2)
           WHERE ${column} LIKE $3`,
          [fromUrl, toUrl, `%${fromUrl}%`]
        );
      } catch (err) {
        console.warn(`[optimize] skip ${table}.${column}: ${err.message}`);
      }
    }
  }
}

async function main() {
  if (!fs.existsSync(uploadRoot)) {
    console.log(`[optimize] cartella assente: ${uploadRoot}`);
    return;
  }

  await initDb();
  const files = fs.readdirSync(uploadRoot).filter((name) => !name.endsWith('.opt.jpg') && !name.endsWith('.opt.png') && !name.endsWith('.opt.mp4'));
  const ffmpegOk = hasFfmpeg();
  let images = 0;
  let videos = 0;
  let saved = 0;

  for (const name of files) {
    const full = path.join(uploadRoot, name);
    if (!fs.statSync(full).isFile()) continue;
    const ext = path.extname(name).toLowerCase();
    const before = fs.statSync(full).size;

    if (isOptimizableImage(full)) {
      try {
        const result = await optimizeImageFile(full, { force: true });
        if (result?.changed) {
          images += 1;
          saved += Math.max(0, before - result.size);
          const fromUrl = `/uploads/${name}`;
          const toUrl = `/uploads/${result.filename}`;
          await replaceUrlEverywhere(fromUrl, toUrl);
          console.log(
            `[optimize] img ${name} -> ${result.filename} ${(before / 1024).toFixed(0)}KB -> ${(result.size / 1024).toFixed(0)}KB`
          );
        }
      } catch (err) {
        console.warn(`[optimize] img ${name}: ${err.message}`);
      }
      continue;
    }

    if (ffmpegOk && VIDEO_EXT.has(ext) && before >= VIDEO_MIN_BYTES) {
      try {
        const result = compressVideo(full);
        if (result) {
          videos += 1;
          saved += Math.max(0, before - result.size);
          if (result.filename !== name) {
            await replaceUrlEverywhere(`/uploads/${name}`, `/uploads/${result.filename}`);
          }
          console.log(
            `[optimize] video ${name} ${(before / 1024 / 1024).toFixed(1)}MB -> ${(result.size / 1024 / 1024).toFixed(1)}MB`
          );
        }
      } catch (err) {
        console.warn(`[optimize] video ${name}: ${err.message}`);
      }
    }
  }

  let posters = 0;
  if (ffmpegOk) {
    const posterTargets = [
      ...fs.readdirSync(uploadRoot)
        .map((name) => path.join(uploadRoot, name))
        .filter((full) => fs.existsSync(full) && fs.statSync(full).isFile() && isVideoFile(full)),
      ...walkVideoFiles(publicRoot),
    ];
    for (const videoPath of posterTargets) {
      try {
        const poster = extractVideoPoster(videoPath, { atSeconds: 2 });
        if (poster && !poster.skipped) {
          posters += 1;
          console.log(`[optimize] poster ${path.basename(videoPath)} -> ${poster.filename}`);
        }
      } catch (err) {
        console.warn(`[optimize] poster ${path.basename(videoPath)}: ${err.message}`);
      }
    }
  } else {
    console.log('[optimize] ffmpeg non trovato: i video restano invariati, il sito non li precarica più.');
  }
  console.log(
    `[optimize] fatto. immagini=${images} video=${videos} poster=${posters} risparmio=${(saved / 1024 / 1024).toFixed(1)}MB`
  );
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('[optimize] errore:', err);
    process.exit(1);
  });
