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
  /** SPEC-008: modo online (fila, convite, partida e resultado). */
  online: {
    mode: 'Online',
    pace: 'Ritmo',
    /** Nome + ritmo (min + incremento em s) em linhas separadas: cabe em 375 px. */
    timeControls: {
      bullet: { name: 'Bullet', pace: '1+1' },
      blitz: { name: 'Blitz', pace: '2+2' },
      rapid: { name: 'Rápido', pace: '3+3' },
      competitive: { name: 'Clássico', pace: '5+5' },
    },
    quick: 'Partida rápida',
    invite: 'Convidar amigo',
    searching: 'Procurando oponente…',
    inQueue: (seconds: number) => `${seconds}s na fila`,
    botIn: (seconds: number) => `Se ninguém aparecer em ${seconds}s, você joga contra o Bot.`,
    botSoon: 'Ninguém apareceu — chamando o Bot…',
    cancel: 'Cancelar',
    inviteTitle: 'Convide um amigo',
    inviteHint: 'Envie o link. A partida começa assim que seu amigo abrir.',
    share: 'Compartilhar link',
    copy: 'Copiar link',
    copied: 'Link copiado!',
    waitingFriend: 'Aguardando seu amigo…',
    you: 'Você',
    human: 'Oponente',
    bot: 'Bot',
    botBadge: 'IA do servidor',
    reconnecting: 'Conexão instável — reconectando…',
    opponentLeft: (seconds: number) => `Oponente desconectou — vitória por W.O. em ${seconds}s`,
    resign: 'Desistir',
    resignConfirm: 'Desistir desta partida? Conta como derrota.',
    resignYes: 'Sim, desistir',
    resignNo: 'Continuar jogando',
    turn: { yours: 'Sua vez', theirs: 'Vez do oponente', bot: 'Bot pensando…', starting: 'Preparando a partida…', sending: 'Enviando jogada…', over: 'Partida encerrada', paused: 'Partida pausada' },
    result: { win: 'Você venceu!', loss: 'Você perdeu', draw: 'Empate', again: 'Jogar de novo', menu: 'Menu', inspect: 'Ver tabuleiro', quadrants: 'Quadrantes', moves: 'Jogadas' },
    reason: {
      WIN: (won: boolean) => (won ? 'Você fechou três quadrantes em linha.' : 'O oponente fechou três quadrantes em linha.'),
      TIMEOUT: (won: boolean) => (won ? 'O tempo do oponente acabou.' : 'Seu tempo acabou.'),
      RESIGNATION: (won: boolean) => (won ? 'O oponente desistiu.' : 'Você desistiu.'),
      WO: (won: boolean) => (won ? 'O oponente não voltou a tempo (W.O.).' : 'Você não voltou a tempo (W.O.).'),
      draw: 'Ninguém fechou três quadrantes em linha.',
    },
    failed: {
      UNREACHABLE: 'Servidor online indisponível agora.',
      QUEUE_FULL: 'A fila está cheia. Tente de novo em instantes.',
      BOT_UNAVAILABLE: 'Não deu para chamar o Bot. Tente de novo.',
      ROOM_FULL: 'Essa sala já tem dois jogadores.',
      BAD_INVITE: 'Este link de convite é inválido.',
      EXPIRED: 'A sala expirou antes de a partida começar.',
    },
    retry: 'Tentar de novo',
    playAi: 'Jogar contra a IA',
    back: 'Voltar',
  },
  /** SPEC-010: puzzles táticos e Desafio do dia. */
  puzzles: {
    mode: 'Puzzles',
    daily: 'Desafio do dia',
    training: 'Treino',
    levels: { 1: 'Fácil', 2: 'Médio', 3: 'Difícil', 4: 'Mestre' },
    level: 'Nível',
    moves: (k: number) => (k === 1 ? '1 lance' : `${k} lances`),
    winIn: (k: number) => `vence em ${k === 1 ? '1 lance' : `${k} lances`}`,
    goal: (mark: string, k: number) => `${mark} joga e vence em ${k === 1 ? '1 lance' : `${k} lances`}`,
    left: (n: number) => (n === 1 ? 'Resta 1 lance' : `Restam ${n} lances`),
    find: 'Encontre o lance que força a vitória contra qualquer defesa.',
    replying: 'Oponente respondendo…',
    solved: 'Resolvido!',
    solvedHow: (k: number) => `Vitória forçada em ${k === 1 ? '1 lance' : `${k} lances`}.`,
    failed: 'Esse lance não força a vitória',
    failedHow: 'O oponente tem uma defesa. Tente outro caminho.',
    retry: 'Tentar de novo',
    solution: 'Ver solução',
    next: 'Próximo puzzle',
    back: 'Voltar',
    train: 'Treinar',
    play: 'Jogar',
    again: 'Jogar de novo',
    progress: (done: number, total: number) => `${done}/${total} resolvidos`,
    streak: (n: number) => (n === 1 ? 'Sequência: 1 dia' : `Sequência: ${n} dias`),
    status: { new: 'Novo hoje', solved: 'Resolvido hoje ✓', failed: 'Hoje não deu — volta amanhã' },
    dailyNote: 'Só a primeira tentativa do dia conta para a sequência.',
    solutionLabels: { attacker: 'Você', defender: 'Defesa' },
  },
  /** SPEC-009: replay, notação e compartilhamento. */
  replay: {
    open: 'Rever partida',
    title: 'Replay',
    back: 'Voltar',
    start: 'Início',
    /** Conta jogadas (meio-lance); a lista numera rodadas X+O, como o PGN. */
    step: (k: number, n: number) => `Jogada ${k} de ${n}`,
    played: (mark: string, dan: string) => `${mark} jogou ${dan}`,
    captured: (name: string) => `e fechou o quadrante ${name}`,
    capturedMark: 'fechou um quadrante',
    nextIn: (name: string) => `Próximo lance no quadrante ${name}`,
    nextFree: 'Próximo lance: jogada livre',
    controls: { first: 'Primeiro lance', prev: 'Lance anterior', play: 'Reproduzir', pause: 'Pausar', next: 'Próximo lance', last: 'Último lance', slider: 'Posição no replay' },
    moves: 'Lances',
    shareLink: 'Compartilhar',
    copyLink: 'Copiar link',
    copyPgn: 'Copiar PGN',
    shared: 'Replay compartilhado',
    copied: 'Copiado para a área de transferência',
    failed: 'Não deu para copiar aqui — o texto abaixo já está selecionado',
    manual: 'Texto para copiar',
    invalidLink: 'Link de replay inválido',
    broken: 'Este replay não pôde ser montado',
    incomplete: 'Histórico incompleto: esta partida começou antes da versão com replay',
    unfinished: 'Partida sem resultado',
    ending: {
      line: 'três quadrantes em linha',
      deadlock: 'desempate por quadrantes',
      draw: 'empate',
      time: 'tempo esgotado',
      resignation: 'desistência',
      abandon: 'W.O.',
    },
    result: (winner: string | null, how: string) => (winner === null ? `Empate — ${how}` : `${winner} venceu — ${how}`),
    labels: {
      you: 'Você',
      opponent: 'Oponente',
      bot: 'Bot',
      ai: (level: string) => `IA (${level})`,
      levels: { iniciante: 'Iniciante', casual: 'Casual', competitivo: 'Difícil', mestre: 'Mestre' },
      /** Partida local a dois: a marca já diz quem é. */
      player: (mark: string) => mark,
    },
  },
} as const;

/** "Blitz 2+2" — rótulo de uma linha do modo de tempo. */
export function timeControlLabel(id: keyof typeof COPY.online.timeControls): string {
  const tc = COPY.online.timeControls[id];
  return `${tc.name} ${tc.pace}`;
}
