import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const VIDEO_EXT = new Set(['.mp4', '.webm', '.mov', '.m4v']);

export function isVideoFile(filePath) {
  return VIDEO_EXT.has(path.extname(filePath || '').toLowerCase());
}

export function posterPathForVideo(videoPath) {
  return String(videoPath || '').replace(/\.[^.]+$/i, '-poster.jpg');
}

export function hasFfmpeg() {
  const probe = spawnSync('ffmpeg', ['-version'], { encoding: 'utf8' });
  return probe.status === 0;
}

function extractAt(videoPath, outputPath, seconds) {
  const result = spawnSync(
    'ffmpeg',
    [
      '-y',
      '-ss',
      String(seconds),
      '-i',
      videoPath,
      '-frames:v',
      '1',
      '-q:v',
      '3',
      outputPath,
    ],
    { encoding: 'utf8' }
  );
  return result.status === 0 && fs.existsSync(outputPath) && fs.statSync(outputPath).size > 800;
}

/**
 * Estrae un fotogramma intorno al 2° secondo, così il player non resta nero.
 */
export function extractVideoPoster(videoPath, { atSeconds = 2, force = false } = {}) {
  if (!videoPath || !fs.existsSync(videoPath) || !isVideoFile(videoPath)) return null;
  if (!hasFfmpeg()) return null;

  const outputPath = posterPathForVideo(videoPath);
  if (!force && fs.existsSync(outputPath) && fs.statSync(outputPath).size > 800) {
    return { outputPath, filename: path.basename(outputPath), skipped: true };
  }

  if (extractAt(videoPath, outputPath, atSeconds) || extractAt(videoPath, outputPath, 0.4)) {
    return {
      outputPath,
      filename: path.basename(outputPath),
      size: fs.statSync(outputPath).size,
      skipped: false,
    };
  }

  if (fs.existsSync(outputPath) && fs.statSync(outputPath).size <= 800) {
    try {
      fs.unlinkSync(outputPath);
    } catch {
      /* ignore */
    }
  }
  return null;
}

export function walkVideoFiles(rootDir) {
  if (!rootDir || !fs.existsSync(rootDir)) return [];
  const found = [];
  const stack = [rootDir];
  while (stack.length) {
    const current = stack.pop();
    for (const name of fs.readdirSync(current)) {
      const full = path.join(current, name);
      const stat = fs.statSync(full);
      if (stat.isDirectory()) {
        stack.push(full);
        continue;
      }
      if (stat.isFile() && isVideoFile(full)) found.push(full);
    }
  }
  return found;
}
