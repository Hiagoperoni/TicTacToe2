/**
 * "#" do jogo da velha em SVG (SPEC-007 R7.1): 2 traços verticais + 2 horizontais
 * com pontas arredondadas e sem moldura. O mesmo componente desenha o "#" grande
 * (macro) e o "#" pequeno de cada quadrante — espessura, recuo e cor vêm de tokens
 * CSS (`--line-*-width`, `--grid-inset-*`), nunca daqui.
 */

export type GridLinesVariant = 'macro' | 'micro';

/** Posições dos traços em % do viewBox 0..100 (terços). */
const THIRDS = [100 / 3, 200 / 3] as const;

export function GridLines({ variant }: { readonly variant: GridLinesVariant }) {
  const lines = THIRDS.flatMap((p) => [
    { key: `v${p}`, x1: p, y1: 0, x2: p, y2: 100 },
    { key: `h${p}`, x1: 0, y1: p, x2: 100, y2: p },
  ]);
  return (
    <svg
      className={`ttt-gridlines ttt-gridlines--${variant}`}
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
      data-testid={`grid-lines-${variant}`}
    >
      {lines.map((l) => (
        <line key={l.key} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} vectorEffect="non-scaling-stroke" />
      ))}
    </svg>
  );
}
