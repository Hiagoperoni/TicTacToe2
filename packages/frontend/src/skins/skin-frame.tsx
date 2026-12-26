/**
 * Enfeite da borda do tabuleiro, por skin (SPEC-013 R13.6 · SPEC-025 §2.4).
 * Puramente decorativo: fica na faixa `--bleed` e além dela, nunca sobre uma casa jogável.
 *   wood  → galhos com folhas que balançam, e uma que cai de vez em quando
 *   paper → espiral no topo, fita adesiva e o lápis de Dona Ana
 *   pixel → lâmpadas de fliperama que piscam nos cantos
 */

import type { CSSProperties } from 'react';
import { pixelImage, type PixelArt } from '../pixel/pixel-image';
import { BRANCH, LAMP_OFF, LAMP_ON, LEAF, PENCIL, RING, TAPE } from './frame-art';
import { useSkin } from './skin-context';

const image = (art: PixelArt) => ({ backgroundImage: pixelImage(art), '--w': art.rows[0]!.length, '--h': art.rows.length }) as CSSProperties;
const ART = { branch: image(BRANCH), leaf: image(LEAF), ring: image(RING), pencil: image(PENCIL), tape: image(TAPE), on: image(LAMP_ON), off: image(LAMP_OFF) };

function Art({ art, className }: { readonly art: keyof typeof ART; readonly className: string }) {
  return <i className={`skin-art ${className}`} style={ART[art]} />;
}

function Branch({ corner }: { readonly corner: 'tl' | 'br' }) {
  return (
    <span className={`skin-frame__branch skin-frame__branch--${corner}`}>
      <Art art="branch" className="skin-frame__bark" />
      {[1, 2, 3, 4].map((n) => <Art key={n} art="leaf" className={`skin-frame__leaf skin-frame__leaf--${n}`} />)}
    </span>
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
          <Art art="leaf" className="skin-frame__falling" />
        </>
      ) : null}
      {skin === 'paper' ? (
        <>
          <span className="skin-frame__rings">{Array.from({ length: 14 }, (_, i) => <Art key={i} art="ring" className="skin-frame__ring" />)}</span>
          <Art art="tape" className="skin-frame__tape" />
          <Art art="pencil" className="skin-frame__pencil" />
        </>
      ) : null}
      {skin === 'pixel'
        ? (['tl', 'tr', 'br', 'bl'] as const).map((corner) => (
            <span key={corner} className={`skin-frame__px skin-frame__px--${corner}`}>
              <Art art="off" className="skin-frame__lamp" />
              <Art art="on" className="skin-frame__lamp skin-frame__lamp--on" />
            </span>
          ))
        : null}
    </div>
  );
}
