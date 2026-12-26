/**
 * Marcas em SVG inline (SPEC-005, zero assets) com geometria da skin ativa
 * (SPEC-012 A2). Traços usam `pathLength={1}` para o desenho progressivo.
 */

import { useSkin } from '../skins/skin-context';
import { shapeFor, type ShapeId } from '../skins/mark-shapes';

export type MarkId = 'X' | 'O';
export type StampId = MarkId | 'D';

function Shape({ id, seed = 0, className }: { readonly id: ShapeId; readonly seed?: number; readonly className?: string }) {
  const skin = useSkin();
  return (
    <svg
      className={`ttt-mark ttt-mark--${skin}${className === undefined ? '' : ` ${className}`}`}
      viewBox="0 0 32 32"
      aria-hidden="true"
      focusable="false"
      data-mark={id}
      data-mark-skin={skin}
    >
      {shapeFor(skin, id, seed)}
    </svg>
  );
}

export function Mark({ id, seed, className }: { readonly id: MarkId; readonly seed?: number; readonly className?: string }) {
  return <Shape id={id} seed={seed} className={className} />;
}

export function MacroStamp({ id, seed = 0 }: { readonly id: StampId; readonly seed?: number }) {
  return (
    <div className={`ttt-stamp ttt-stamp--${id.toLowerCase()}`} data-mark={id}>
      <Shape id={id} seed={seed} />
    </div>
  );
}
