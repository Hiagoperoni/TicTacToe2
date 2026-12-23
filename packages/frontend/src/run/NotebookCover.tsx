/** Capa de cada caderno, em pixels (SPEC-018 A1): cor, etiqueta e um desenho próprio. */

import type { Ink, NotebookId } from '@ttt/shared/contracts';

/** Desenho da etiqueta, em quadradinhos de 1×1 numa área de 8×8. */
const MOTIFS: Readonly<Record<NotebookId, readonly string[]>> = {
  velho: ['..#..#..', '..#..#..', '########', '..#..#..', '..#..#..', '########', '..#..#..', '..#..#..'],
  receitas: ['..#..#..', '...#..#.', '..#..#..', '........', '########', '.######.', '.######.', '..####..'],
  contas: ['..####..', '.#....#.', '#..##..#', '#.#....#', '#..##..#', '#....#.#', '.#.##.#.', '..####..'],
  caligrafia: ['......##', '.....##.', '....##..', '...##...', '..##....', '.##.....', '##......', '........'],
  rascunho: ['.##..##.', '#..##..#', '........', '##.###.#', '........', '.#.#.#.#', '#.#.#.#.', '........'],
  capadura: ['########', '#......#', '#.####.#', '#.#..#.#', '#.#..#.#', '#.####.#', '#......#', '########'],
  rasgado: ['...#....', '..##....', '...##...', '..##....', '...##...', '....##..', '...##...', '....#...'],
};

export interface NotebookCoverProps {
  readonly id: NotebookId;
  readonly locked?: boolean;
  /** Maior tinta vencida: vira o selo. */
  readonly seal?: Ink | 0;
}

export function NotebookCover({ id, locked = false, seal = 0 }: NotebookCoverProps) {
  return (
    <svg className={`cover cover--${id}`} viewBox="0 0 18 23" shapeRendering="crispEdges" aria-hidden="true" data-locked={locked}>
      <path className="cover__pages" d="M3 2h14v20H3z" />
      <path className="cover__front" d={id === 'rasgado' ? 'M1 1h15v17h-2v1h-3v-1h-3v2H5v1H1z' : 'M1 1h15v20H1z'} />
      <path className="cover__spine" d="M1 1h3v20H1z" />
      <path className="cover__shine" d="M4 1h12v1H4z" />
      <path className="cover__label" d="M5 4h10v10H5z" />
      <path className="cover__motif" d={MOTIFS[id].flatMap((row, y) => Array.from(row, (c, x) => (c === '#' ? `M${6 + x} ${5 + y}h1v1h-1z` : ''))).join('')} />
      {locked ? <path className="cover__lock" d="M8 15h4v2h1v4H7v-4h1zm1 1v1h2v-1z" /> : null}
      {seal > 0 ? <path className="cover__seal" data-ink={seal} d="M12 15h3v1h1v3h-1v1h-3v-1h-1v-3h1z" /> : null}
    </svg>
  );
}
