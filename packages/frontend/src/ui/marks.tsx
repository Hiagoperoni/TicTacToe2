/**
 * Marcas vetoriais minimalistas em SVG inline (SPEC-005, zero assets).
 * Usa `pathLength={1}` para animação progressiva limpa do traço.
 */

export type MarkId = 'X' | 'O';
export type StampId = MarkId | 'D';

export function Mark({ id, className }: { readonly id: MarkId; readonly className?: string }) {
  return (
    <svg
      className={className === undefined ? 'ttt-mark' : `ttt-mark ${className}`}
      viewBox="0 0 32 32"
      aria-hidden="true"
      focusable="false"
      data-mark={id}
    >
      {id === 'X' ? (
        <>
          <path pathLength={1} d="M7.5 7.5 L24.5 24.5" />
          <path pathLength={1} d="M24.5 7.5 L7.5 24.5" />
        </>
      ) : (
        <path
          pathLength={1}
          d="M16 5.5 A 10.5 10.5 0 1 1 15.99 5.5 Z"
        />
      )}
    </svg>
  );
}

function DrawBar() {
  return (
    <svg className="ttt-mark" viewBox="0 0 32 32" aria-hidden="true" focusable="false" data-mark="D">
      <path pathLength={1} d="M8 16 L24 16" />
    </svg>
  );
}

export function MacroStamp({ id }: { readonly id: StampId }) {
  return (
    <div className={`ttt-stamp ttt-stamp--${id.toLowerCase()}`} data-mark={id}>
      {id === 'D' ? <DrawBar /> : <Mark id={id} />}
    </div>
  );
}
