/** Desenho de item: 16×16, uma pose só, com as cores dos personagens (SPEC-020 §2.6). */

import { palette } from '../characters/palette';
import type { Sprite } from '../characters/types';

export type ItemSprite = Sprite<'item'>;

export const item = (letters: string, rows: readonly string[]): ItemSprite => ({ palette: palette(letters), poses: { item: rows } });
