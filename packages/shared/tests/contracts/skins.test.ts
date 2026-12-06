import { describe, expect, it } from 'vitest';
import { DEFAULT_PREFERENCES, DEFAULT_SKIN, SKIN_IDS, isSkinId } from '@ttt/shared/contracts';

describe('catálogo de skins (SPEC-012 B1)', () => {
  it('tem as 4 skins na ordem de exibição, com clássica como padrão', () => {
    expect(SKIN_IDS).toEqual(['classic', 'wood', 'pixel', 'paper']);
    expect(DEFAULT_SKIN).toBe('classic');
    expect(DEFAULT_PREFERENCES.skin).toBe('classic');
  });

  it.each(SKIN_IDS)('isSkinId aceita %s', (id) => {
    expect(isSkinId(id)).toBe(true);
  });

  it.each([undefined, null, '', 'gold', 'WOOD', 3, {}])('isSkinId rejeita %s', (value) => {
    expect(isSkinId(value)).toBe(false);
  });
});
