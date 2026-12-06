import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const DIR = fileURLToPath(new URL('../../src/notation/', import.meta.url));
const ALLOWED = /^\.\.\/(domain|contracts\/[\w-]+)$|^\.\/[\w-]+$/;

describe('notation é pura (SPEC-009 B1)', () => {
  it('só importa domain, contracts e a si mesma; sem timer, rede, DOM ou aleatoriedade', () => {
    for (const file of readdirSync(DIR)) {
      const src = readFileSync(DIR + file, 'utf8');
      for (const [, spec] of src.matchAll(/from '([^']+)'/g)) expect(spec, `${file}: ${spec}`).toMatch(ALLOWED);
      expect(src, file).not.toMatch(/\b(setTimeout|setInterval|fetch|window|document|Math\.random|Date\.now)\b/);
    }
  });
});
