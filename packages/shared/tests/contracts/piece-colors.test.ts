import { describe, expect, it } from 'vitest';
import { DEFAULT_PREFERENCES, PIECE_COLOR_IDS, isPieceColorId, parsePieceColors } from '@ttt/shared/contracts';

describe('cores de peça (SPEC-013 B1)', () => {
  it('começa em default (cor nativa da skin) para X e O', () => {
    expect(PIECE_COLOR_IDS[0]).toBe('default');
    expect(DEFAULT_PREFERENCES.pieceColors).toEqual({ x: 'default', o: 'default' });
  });

  it('valida ids', () => {
    expect(PIECE_COLOR_IDS.every(isPieceColorId)).toBe(true);
    expect(isPieceColorId('verde')).toBe(false);
    expect(isPieceColorId(undefined)).toBe(false);
  });

  it('X e O são independentes; inválido volta a default campo a campo', () => {
    expect(parsePieceColors({ x: 'green', o: 'gold' })).toEqual({ x: 'green', o: 'gold' });
    expect(parsePieceColors({ x: 'green', o: 'neon' })).toEqual({ x: 'green', o: 'default' });
    expect(parsePieceColors(null)).toEqual({ x: 'default', o: 'default' });
  });
});
