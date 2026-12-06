/**
 * Filtros SVG compartilhados pelas skins (ADR-014 §1), montados uma única vez.
 * Aplicados por CSS (`filter: url(#…)`) sobre elementos estáticos — nunca animados.
 *
 * - `ttt-pencil`: traço de grafite — leve tremor da mão + falhas do grão do papel.
 */

export function SkinDefs() {
  return (
    <svg className="skin-defs" width="0" height="0" aria-hidden="true" focusable="false">
      <defs>
        <filter id="ttt-pencil" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="3" result="wobble" />
          <feDisplacementMap in="SourceGraphic" in2="wobble" scale="2.4" xChannelSelector="R" yChannelSelector="G" result="shaky" />
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="11" result="grain" />
          <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.6 1.35" result="holes" />
          <feComposite in="shaky" in2="holes" operator="in" />
        </filter>
      </defs>
    </svg>
  );
}
