/**
 * Ícones SVG inline (SPEC-007 R7.3): catálogo por id, traço herdando `currentColor`,
 * zero assets externos. Adicionar ícone = adicionar entrada em `ICON_PATHS`.
 */

export type IconId = 'menu' | 'settings' | 'undo' | 'reset';

const ICON_PATHS: Record<IconId, readonly string[]> = {
  menu: ['M15 6 L9 12 L15 18'],
  settings: ['M4 7 H11 M15 7 H20', 'M4 17 H7 M11 17 H20', 'M13 4.5 V9.5', 'M9 14.5 V19.5'],
  undo: ['M9 14 L4 9 L9 4', 'M4 9 H14.5 A5.5 5.5 0 0 1 14.5 20 H11'],
  reset: ['M20 12 A8 8 0 1 1 17.66 6.34', 'M20 4 V8.5 H15.5'],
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
