/**
 * Ornamento da borda externa do tabuleiro, por skin (SPEC-013 R13.6).
 * Puramente decorativo: absoluto ao redor da superfície, `pointer-events: none`,
 * nunca cobre células jogáveis (fica na faixa `--bleed` e além dela).
 *   wood  → galhos com folhas brotando de dois cantos
 *   paper → espiral de caderno no topo + fita adesiva no canto
 *   pixel → cantoneiras de pixel nos quatro cantos
 */

import type { ReactNode } from 'react';
import { useSkin } from './skin-context';

const LEAF = 'M0 0 C3 -4.5 10 -5 15 0 C10 5 3 4.5 0 0 Z';
const LEAVES: readonly (readonly [number, number, number])[] = [
  [27, 4, -72],
  [7, 25, 118],
  [41, 23, -105],
  [13, 9, -150],
  [48, 27, 70],
];

function Branch({ corner }: { readonly corner: 'tl' | 'br' }) {
  return (
    <svg className={`skin-frame__branch skin-frame__branch--${corner}`} viewBox="0 0 100 100" aria-hidden="true">
      <path className="skin-frame__bark" d="M62 31 C46 25 31 20 17 12 C11 9 6 6 1 2" strokeWidth="5" />
      <path className="skin-frame__bark-lit" d="M60 29.6 C45 24 31.5 19 17.5 11" strokeWidth="1.3" />
      <path className="skin-frame__bark" d="M31 19.5 C28 13 26.5 8.5 27.5 4" strokeWidth="2.4" />
      <path className="skin-frame__bark" d="M19 13.5 C14 16.5 10 20.5 7.5 25" strokeWidth="2" />
      <path className="skin-frame__bark" d="M44 24.5 C44 21 42.5 18 41 16" strokeWidth="1.6" />
      {LEAVES.map(([x, y, r], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}>
          <g className="skin-frame__leaf" style={{ animationDelay: `${i * 0.7}s` }}>
            <path d={LEAF} className="skin-frame__leaf-body" />
            <path d="M1 0 L13 0" className="skin-frame__leaf-vein" />
          </g>
        </g>
      ))}
    </svg>
  );
}

function Rings() {
  const rings: ReactNode[] = [];
  for (let i = 0; i < 15; i += 1) {
    const x = i * 20;
    rings.push(
      <g key={i}>
        <ellipse cx={x + 10} cy={19} rx={3} ry={2.2} className="skin-frame__hole" />
        <path d={`M${x + 8.5} 19 C${x + 6} 5 ${x + 15.5} 1 ${x + 14} 11`} className="skin-frame__coil" />
        <path d={`M${x + 8.2} 16 C${x + 6.8} 6 ${x + 13} 3.5 ${x + 13.6} 8`} className="skin-frame__coil-lit" />
      </g>,
    );
  }
  return (
    <svg className="skin-frame__rings" viewBox="0 0 300 24" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      {rings}
    </svg>
  );
}

const BRACKET = 'M0 0h6v2H2v4H0z';

function PixelCorners() {
  return (
    <>
      {(['tl', 'tr', 'br', 'bl'] as const).map((c) => (
        <svg key={c} className={`skin-frame__px skin-frame__px--${c}`} viewBox="-1 -1 9 9" shapeRendering="crispEdges" aria-hidden="true">
          <path d={BRACKET} transform="translate(1 1)" className="skin-frame__px-shadow" />
          <path d={BRACKET} className="skin-frame__px-body" />
          <path d="M0 0h1v1H0z" className="skin-frame__px-lit" />
        </svg>
      ))}
    </>
  );
}

export function SkinFrame() {
  const skin = useSkin();
  if (skin === 'classic') return null;
  return (
    <div className={`skin-frame skin-frame--${skin}`} aria-hidden="true" data-testid="skin-frame" data-frame={skin}>
      {skin === 'wood' ? (
        <>
          <Branch corner="tl" />
          <Branch corner="br" />
        </>
      ) : null}
      {skin === 'paper' ? (
        <>
          <Rings />
          <span className="skin-frame__tape" />
        </>
      ) : null}
      {skin === 'pixel' ? <PixelCorners /> : null}
    </div>
  );
}
