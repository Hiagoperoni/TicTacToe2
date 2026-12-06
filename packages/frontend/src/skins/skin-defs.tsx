/**
 * Filtros SVG compartilhados pelas skins (ADR-014 §1), montados uma única vez.
 * Aplicados por CSS (`filter: url(#…)`) sobre elementos estáticos — nunca animados.
 * Unidades em px de tela (filtro CSS num elemento HTML/SVG externo).
 *
 * - `ttt-pencil`: traço de grafite — leve tremor da mão + falhas do grão do papel.
 * - `ttt-carve`: sulco entalhado — luz no canto superior esquerdo, então a parede
 *   de cima/esquerda do sulco fica na sombra e a borda de baixo/direita brilha.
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
        <filter id="ttt-carve" x="-3%" y="-3%" width="106%" height="106%">
          <feOffset in="SourceAlpha" dx="1.3" dy="1.8" result="shifted" />
          <feComposite in="shifted" in2="SourceAlpha" operator="out" result="lipMask" />
          <feFlood floodColor="#fff0d4" floodOpacity="0.6" />
          <feComposite in2="lipMask" operator="in" result="lip" />
          <feComposite in="SourceAlpha" in2="shifted" operator="out" result="wallMask" />
          <feFlood floodColor="#150800" floodOpacity="0.85" />
          <feComposite in2="wallMask" operator="in" result="wall" />
          <feTurbulence type="fractalNoise" baseFrequency="0.5" numOctaves="2" seed="5" result="chips" />
          <feColorMatrix in="chips" type="matrix" values="0 0 0 0 0.1  0 0 0 0 0.05  0 0 0 0 0  0 0 0 0.9 -0.35" result="chipTone" />
          <feComposite in="chipTone" in2="SourceAlpha" operator="in" result="rough" />
          <feMerge>
            <feMergeNode in="lip" />
            <feMergeNode in="SourceGraphic" />
            <feMergeNode in="rough" />
            <feMergeNode in="wall" />
          </feMerge>
        </filter>
      </defs>
    </svg>
  );
}
