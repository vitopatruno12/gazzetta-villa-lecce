import { execSync } from 'node:child_process';

const ports = [4000, 5173, 5174];

function pidsOnPort(port) {
  try {
    const out = execSync(
      `powershell -NoProfile -Command "(Get-NetTCPConnection -LocalPort ${port} -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique) -join ','"`,
      { encoding: 'utf8' }
    ).trim();
    if (!out) return [];
    return out
      .split(',')
      .map((x) => Number(x.trim()))
      .filter((n) => Number.isFinite(n) && n > 0);
  } catch {
    return [];
  }
}

const killed = new Set();
for (const port of ports) {
  for (const procId of pidsOnPort(port)) {
    if (killed.has(procId)) continue;
    try {
      execSync(`taskkill /PID ${procId} /T /F`, { stdio: 'ignore' });
      killed.add(procId);
      console.log(`Freed port ${port} (pid ${procId})`);
    } catch {
      console.log(`Could not kill pid ${procId} on port ${port}`);
    }
  }
}

if (!killed.size) {
  console.log('Ports 4000/5173/5174 already free');
}
