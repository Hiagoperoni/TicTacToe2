/**
 * Ícones SVG inline (SPEC-007 R7.3): catálogo por id, traço herdando `currentColor`,
 * zero assets externos. Adicionar ícone = adicionar entrada em `ICON_PATHS`.
 */

export type IconId =
  | 'menu'
  | 'settings'
  | 'undo'
  | 'reset'
  // SPEC-009: replay
  | 'replay'
  | 'first'
  | 'prev'
  | 'play'
  | 'pause'
  | 'next'
  | 'last'
  | 'share'
  | 'copy';

const ICON_PATHS: Record<IconId, readonly string[]> = {
  menu: ['M15 6 L9 12 L15 18'],
  settings: ['M4 7 H11 M15 7 H20', 'M4 17 H7 M11 17 H20', 'M13 4.5 V9.5', 'M9 14.5 V19.5'],
  undo: ['M9 14 L4 9 L9 4', 'M4 9 H14.5 A5.5 5.5 0 0 1 14.5 20 H11'],
  reset: ['M20 12 A8 8 0 1 1 17.66 6.34', 'M20 4 V8.5 H15.5'],
  replay: ['M4 12 A8 8 0 1 0 6.34 6.34', 'M4 4 V8.5 H8.5', 'M10.5 9 L15 12 L10.5 15 Z'],
  first: ['M6.5 5 V19', 'M18 5 L10.5 12 L18 19'],
  prev: ['M15 5 L8 12 L15 19'],
  play: ['M8 5 L19 12 L8 19 Z'],
  pause: ['M8.5 5 V19', 'M15.5 5 V19'],
  next: ['M9 5 L16 12 L9 19'],
  last: ['M17.5 5 V19', 'M6 5 L13.5 12 L6 19'],
  share: ['M12 15 V4', 'M8 8 L12 4 L16 8', 'M5 12 V20 H19 V12'],
  copy: ['M9 9 H19 V19 H9 Z', 'M5 15 V5 H15'],
};

export function Icon({ id }: { readonly id: IconId }) {
  return (
    <svg className="ttt-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" data-icon={id}>
      {ICON_PATHS[id].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
