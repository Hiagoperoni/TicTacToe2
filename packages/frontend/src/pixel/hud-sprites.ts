/** Desenhos miúdos do placar (SPEC-022 §2.1): 8×8, na grade dos personagens. */

import type { Sprite } from '../characters/types';

export const HEART: Sprite<'full' | 'lost'> = {
  palette: { k: 'var(--px-ink)', w: 'var(--px-pink)', r: 'var(--px-red)', R: 'var(--px-red2)', n: 'var(--px-night5)' },
  poses: {
    full: ['.kk..kk.', 'kwrkkrrk', 'kwrrrrRk', 'krrrrrRk', 'krrrrrRk', '.krrrRk.', '..krRk..', '...kk...'],
    lost: ['.nn..nn.', 'n..nn..n', 'n......n', 'n......n', 'n......n', '.n....n.', '..n..n..', '...nn...'],
  },
};
