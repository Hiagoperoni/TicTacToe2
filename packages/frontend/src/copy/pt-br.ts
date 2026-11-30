/**
 * Catálogo de textos pt-BR (SPEC-007 A1). Fonte única de cópia da UI: componentes
 * consomem daqui em vez de embutir strings — pronto para i18n e para agentes
 * localizarem/alterarem textos num só lugar.
 */

/** Nome espacial de cada quadrante, índice = `board` (0..8, linha a linha). */
export const QUADRANT_NAMES: readonly string[] = [
  'canto superior esquerdo',
  'superior do meio',
  'canto superior direito',
  'do meio à esquerda',
  'central',
  'do meio à direita',
  'canto inferior esquerdo',
  'inferior do meio',
  'canto inferior direito',
];

export function quadrantName(board: number): string {
  if (!Number.isInteger(board) || board < 0 || board >= QUADRANT_NAMES.length) {
    throw new RangeError(`quadrante inválido: ${board}`);
  }
  return QUADRANT_NAMES[board] as string;
}

export function pluralize(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

export const COPY = {
  hud: {
    menu: 'Menu',
    settings: 'Ajustes',
    undo: 'Desfazer',
    reset: 'Reiniciar',
    you: 'Você',
    ai: 'IA',
    scoreLabel: (a: string, aScore: number, b: string, bScore: number) =>
      `Quadrantes conquistados: ${a} ${aScore}, ${b} ${bScore}`,
  },
  turn: {
    yours: 'Sua vez',
    ai: 'Vez da IA',
    thinking: 'IA pensando…',
    of: (mark: string) => `Vez de ${mark}`,
    won: (mark: string) => `Vitória de ${mark}`,
    youWon: 'Você venceu',
    aiWon: 'A IA venceu',
    draw: 'Empate',
  },
  hint: {
    playIn: (board: number) => `Jogue no quadrante ${quadrantName(board)}`,
    free: 'Jogada livre — escolha qualquer quadrante aberto',
    sendsTo: (board: number) => `envia o oponente ao quadrante ${quadrantName(board)}`,
    sendsFree: 'envia o oponente para jogada livre',
    confirm: (effect: string) => `Toque de novo para confirmar (${effect})`,
    tapToSelect: 'Toque numa célula para selecionar',
  },
  home: {
    stats: (wins: number, streak: number) => `${pluralize(wins, 'vitória', 'vitórias')} · sequência ${streak}`,
  },
} as const;
