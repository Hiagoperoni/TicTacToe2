import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC = join(__dirname, '..', 'src');
const CORE_DIRS = ['room', 'clock', 'net', 'bot', 'lobby'];
const FORBIDDEN = [/from ['"]cloudflare:/, /from ['"]node:/, /from ['"]ws['"]/, /\bsetTimeout\(/, /\bsetInterval\(/, /\bDate\.now\(/];

function filesIn(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? filesIn(path) : path.endsWith('.ts') ? [path] : [];
  });
}

describe('núcleo puro (SPEC-004 invariante 7 · ADR-009)', () => {
  it('room/, clock/, net/, bot/ e lobby/ não importam runtime nem usam timers ou relógio do sistema', () => {
    const offenders = CORE_DIRS.flatMap((d) => filesIn(join(SRC, d))).flatMap((file) => {
      const text = readFileSync(file, 'utf8');
      return FORBIDDEN.filter((re) => re.test(text)).map((re) => `${file}: ${re}`);
    });
    expect(offenders).toEqual([]);
  });
});
