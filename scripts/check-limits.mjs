#!/usr/bin/env node
/**
 * Verificação de limites (SPEC-003/SPEC-005 + ADR-008):
 * - arquivos-fonte (.ts/.tsx) ≤ 300 linhas;
 * - bloqueio estrito de áudio/vídeo e de mídias em src/;
 * - allowlist apenas para ícones/fontes/splash de publicação PWA/Capacitor.
 */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, extname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(fileURLToPath(import.meta.url), '..', '..');
const SOURCE_EXT = new Set(['.ts', '.tsx']);
const AUDIO_VIDEO_EXT = new Set(['.mp3', '.wav', '.ogg', '.mp4', '.webm']);
const IMAGE_EXT = new Set(['.png', '.jpg', '.jpeg', '.svg', '.gif', '.webp']);
const PUBLISH_PREFIXES = [
  'packages/frontend/public/icons/',
  'packages/frontend/public/fonts/',
  'packages/frontend/resources/',
];

function walk(dir, files = []) {
  for (const entry of readdirSync(dir)) {
    if (
      entry === 'node_modules' ||
      entry === 'dist' ||
      entry === 'coverage' ||
      entry === '.git' ||
      entry === 'android' ||
      entry === 'ios'
    ) {
      continue;
    }
    const full = join(dir, entry);
    const stats = statSync(full);
    if (stats.isDirectory()) walk(full, files);
    else if (stats.isFile()) files.push(full);
  }
  return files;
}

const allFiles = walk(root);
const sourceFiles = allFiles.filter((f) => SOURCE_EXT.has(extname(f)));
const violations = [];

for (const file of sourceFiles) {
  const lines = readFileSync(file, 'utf8').split('\n').length;
  if (lines > 300) violations.push(`>${lines} linhas: ${file}`);
}

for (const file of allFiles) {
  const ext = extname(file).toLowerCase();
  if (AUDIO_VIDEO_EXT.has(ext)) {
    violations.push(`mídia de áudio/vídeo proibida: ${file}`);
    continue;
  }
  if (IMAGE_EXT.has(ext)) {
    const rel = relative(root, file).replace(/\\/g, '/');
    const allowed = PUBLISH_PREFIXES.some((prefix) => rel.startsWith(prefix));
    if (!allowed) violations.push(`mídia fora da allowlist de publicação: ${file}`);
  }
}

if (violations.length > 0) {
  console.error('check-limits: violações encontradas');
  for (const v of violations) console.error(`  - ${v}`);
  process.exit(1);
}

console.log(`check-limits: OK (${sourceFiles.length} arquivos-fonte ≤ 300 linhas, política ADR-008)`);
