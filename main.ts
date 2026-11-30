// Gale & Gunpowder — a pirate sailing game. Hand-in program (Node 22, standard library only).
// Copies this repository's game/ and screenshots/ into the output directory
// (MAKEFUN_OUTPUT_DIR outside the grader, /output inside it) and writes
// dossier.json with the vendored buildDossier. Both grader runs must produce
// identical bytes, so nothing here depends on time, randomness or locale.
import { cpSync, existsSync, lstatSync, mkdirSync, openSync, readSync, closeSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const repoDir = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyEntryIntoOutput(): void {
  mkdirSync(outDir, { recursive: true });
  cpSync(join(repoDir, 'game'), join(outDir, 'game'), { recursive: true });
  mkdirSync(join(outDir, 'screenshots'), { recursive: true });
  const shots = join(repoDir, 'screenshots');
  if (existsSync(shots)) cpSync(shots, join(outDir, 'screenshots'), { recursive: true });
}

function countGameTree(root: string): { entries: number; bytes: number; indexBytes: number } {
  let entries = 0;
  let bytes = 0;
  let indexBytes = -1;
  const stack: string[] = [''];
  while (stack.length > 0) {
    const rel = stack.pop() as string;
    const dir = rel === '' ? root : join(root, rel);
    let names: string[] = [];
    try { names = readdirSync(dir); } catch { continue; }
    for (const name of names) {
      const path = rel === '' ? name : `${rel}/${name}`;
      entries += 1;
      let st;
      try { st = lstatSync(join(root, path)); } catch { continue; }
      if (st.isDirectory()) stack.push(path);
      else if (st.isFile()) {
        bytes += st.size;
        if (path === 'index.html') indexBytes = st.size;
      }
    }
  }
  return { entries, bytes, indexBytes };
}

function describeRefusal(err: Error): string {
  // Print every cap we can measure locally, not just buildDossier's first refusal,
  // so one local run shows everything that needs fixing before submission.
  const lines: string[] = ['main.ts: dossier.json was not written.'];
  const game = countGameTree(join(outDir, 'game'));
  lines.push(`game/ holds ${game.entries} entries and ${game.bytes} bytes (caps: ${caps.game_max_files} entries, ${caps.game_max_bytes} bytes).`);
  if (game.indexBytes < 0) lines.push('game/index.html is missing.');
  else lines.push(`game/index.html is ${game.indexBytes} bytes.`);
  try {
    const shots = readdirSync(join(outDir, 'screenshots')).filter((n) => !n.startsWith('.')).sort();
    lines.push(`screenshots/ holds ${shots.length} file(s): ${shots.join(', ') || '(none)'}.`);
    for (const name of shots) {
      const p = join(outDir, 'screenshots', name);
      const size = lstatSync(p).size;
      const head = Buffer.alloc(8);
      const fd = openSync(p, 'r');
      try { readSync(fd, head, 0, 8, 0); } finally { closeSync(fd); }
      const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47;
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      lines.push(`  ${name}: ${size} bytes, ${isPng ? 'PNG' : isJpeg ? 'JPEG' : 'neither PNG nor JPEG'} (cap ${caps.screenshots?.max_bytes} bytes).`);
    }
  } catch {
    lines.push('screenshots/ cannot be read.');
  }
  lines.push(`buildDossier said: ${err.message}`);
  return lines.join('\n');
}

copyEntryIntoOutput();
try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(describeRefusal(err));
  process.exitCode = 1;
}
