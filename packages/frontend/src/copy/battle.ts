/** Textos da luta (SPEC-014 e SPEC-015). Os da loja e da run ficam em `run.ts`. */

import { RELIC_LEVELS, SHARP_MULT } from '@ttt/shared/battle';
import type { BattleConfig, BattleState, EnemyId, HitKind, OwnedRelic, RelicId, StrikeKind, TechniqueId } from '@ttt/shared/contracts';
import { pluralize, quadrantName } from './pt-br';

interface EnemyCopy {
  readonly name: string;
  readonly text: string;
}

export const ENEMY_COPY: Readonly<Record<EnemyId, EnemyCopy>> = {
  aprendiz: { name: 'O Aprendiz', text: 'Ainda está aprendendo. Não tem golpe especial.' },
  sentinela: { name: 'A Sentinela', text: 'Joga com atenção, mas não tem golpe especial.' },
  moinho: { name: 'O Moinho', text: 'Gira 90° o quadrante aberto em que você tem mais peças.' },
  moinho2: { name: 'O Moinho desperto', text: 'Gira os seus quadrantes com mais frequência e joga melhor.' },
  espelho: { name: 'O Espelho', text: 'Troca X por O no quadrante aberto em que você tem mais peças.' },
};

export const relicText = ({ id, level }: OwnedRelic): string => BATTLE_COPY.relics[id].text(RELIC_LEVELS[id][level]);

const STRIKE: Readonly<Record<StrikeKind, { readonly will: string; readonly did: string }>> = {
  none: { will: '', did: '' },
  rotate: { will: 'Gira', did: 'girou' },
  invert: { will: 'Inverte', did: 'inverteu' },
};

export const BATTLE_COPY = {
  back: 'Voltar',
  relics: {
    esquadro: { name: 'Esquadro', text: (n: number) => `Fechou com diagonal: +${n} Mult` },
    cantoneira: { name: 'Cantoneira', text: (n: number) => `Fechou um quadrante de canto: Mult ×${n}` },
    emboscada: { name: 'Emboscada', text: (n: number) => `Fechou mandando o inimigo para um quadrante que você já ameaça fechar: +${n} Mult` },
    brasa: { name: 'Brasa', text: (n: number) => `Fechou em turnos seguidos: +${n} Mult a mais por elo` },
    cicatriz: { name: 'Cicatriz', text: (n: number) => `+${n} de Força por ponto de vida perdido` },
  } satisfies Record<RelicId, { readonly name: string; readonly text: (n: number) => string }>,
  level: (n: number) => (n > 1 ? ` ${'I'.repeat(n)}` : ''),
  noRelics: 'Sem relíquias ainda',
  sharp: 'Técnica afiada',
  sharpText: `Afiada: fechar neste turno dá +${SHARP_MULT} Mult.`,
  relicAlways: 'Relíquia: age sozinha sempre que a condição acontece.',
  techniques: {
    invert: { name: 'Inversão', text: 'troca X por O num quadrante aberto. Um quadrante cheio de O vira seu.', pick: 'Escolha um quadrante aberto para trocar X por O' },
    rotate: { name: 'Giro', text: 'gira um quadrante aberto 90° no sentido horário. Muda quais casas completam trinca.', pick: 'Escolha um quadrante aberto para girar 90°' },
    swap: { name: 'Permuta', text: 'troca dois quadrantes de lugar, com peças e dono. Pode alinhar três quadrantes seus.', pick: 'Escolha dois quadrantes para trocar de lugar' },
  } satisfies Record<TechniqueId, { readonly name: string; readonly text: string; readonly pick: string }>,
  technique: {
    title: 'Técnicas',
    when: 'Use na sua vez, antes de jogar a peça. Não gasta o turno; só uma por turno.',
    gain: 'Você ganha técnicas na loja, depois de cada vitória. Os usos voltam a cada luta.',
    none: 'Você ainda não tem técnicas. Vença para abrir a loja.',
    ready: 'Pronta para usar agora.',
    spent: 'Você já usou nesta luta.',
    oncePerTurn: 'Você já usou uma técnica neste turno. Jogue sua peça.',
    wait: 'Espere a sua vez.',
    uses: (n: number) => (n > 0 ? pluralize(n, 'uso', 'usos') : 'usada'),
    preview: 'Prévia do resultado. Usar não gasta o turno.',
    illegal: 'Esse alvo não muda nada ou já está fechado',
    confirm: 'Usar',
    cancel: 'Cancelar',
    target: (board: number) => `Quadrante ${quadrantName(board)}`,
  },
  kinds: { straight: 'Trinca reta', diagonal: 'Trinca diagonal', double: 'Trinca dupla', execution: 'Execução' } satisfies Record<HitKind, string>,
  chain: 'Corrente',
  chainText: 'Corrente: feche quadrantes em turnos seguidos. O 2º seguido dá +1 Mult, o 3º +2, e assim por diante. Um turno sem fechar zera.',
  chainLabel: (n: number) => `Corrente ${n}`,
  force: 'Força',
  mult: 'Mult',
  damage: (n: number) => `${n} de dano`,
  bossLife: (now: number, max: number) => `Vida do inimigo: ${now} de ${max}`,
  playerLife: (now: number, max: number) => `Sua vida: ${now} de ${max}`,
  board: (n: number, total: number) => `Tabuleiro ${n} de ${total}`,
  strikeIn: (kind: StrikeKind, n: number) => `${STRIKE[kind].will} em ${pluralize(n, 'turno', 'turnos')}`,
  noStrike: 'Sem golpe especial',
  strikeAt: (board: number | null) => (board === null ? 'sem alvo' : `alvo: ${quadrantName(board)}`),
  turn: 'Sua vez: feche quadrantes para causar dano',
  skip: 'Toque no tabuleiro para pular',
  thinking: (enemy: string) => `${enemy} está jogando…`,
  gold: (n: number) => `${n} de ouro`,
  help: {
    open: 'Como funciona a luta',
    title: 'Como funciona',
    damage: 'Dano',
    formula: 'Dano = Força × Mult. O fechamento dá a base; corrente e relíquias aumentam, da esquerda para a direita.',
    bases: ({ base }: BattleConfig) => [
      `Trinca reta: ${base.straight.force}×${base.straight.mult}. Diagonal: ${base.diagonal.force}×${base.diagonal.mult}. Dupla: ${base.double.force}×${base.double.mult}.`,
      `Execução, três quadrantes seus em linha: ${base.execution.force}×${base.execution.mult}.`,
    ],
    relics: 'Suas relíquias (sempre ativas)',
    techniques: 'Técnicas (você escolhe quando usar)',
    close: 'Voltar à luta',
  },
  events: {
    used: (id: TechniqueId) => `Você usou ${id === 'invert' ? 'Inversão' : id === 'rotate' ? 'Giro' : 'Permuta'}. Agora jogue sua peça.`,
    struck: (enemy: string, kind: StrikeKind, board: number) => `${enemy} ${STRIKE[kind].did} o quadrante ${quadrantName(board)}`,
    missed: (enemy: string) => `O golpe não teve efeito: ${enemy} errou`,
    quadrant: (n: number) => `O inimigo fechou um quadrante: −${n} de vida`,
    line: (n: number) => `O inimigo alinhou três quadrantes: −${n} de vida`,
  },
  aiError: 'O inimigo não conseguiu jogar.',
  retry: 'Tentar de novo',
  interlude: {
    title: (n: number) => `Tabuleiro ${n}`,
    text: (enemy: string) => `O tabuleiro acabou, mas ${enemy} segue de pé.`,
    faster: (kind: StrikeKind, n: number) => `Agora ${STRIKE[kind].will.toLowerCase()} a cada ${n} turnos e joga melhor.`,
    same: 'O ritmo continua o mesmo.',
    go: 'Continuar a luta',
  },
  end: {
    won: (enemy: string) => `${enemy} caiu!`,
    lost: 'Você caiu',
    reason: (reason: BattleState['lossReason'], bossLife: number) =>
      `${reason === 'boards' ? 'Os tabuleiros acabaram' : 'Sua vida acabou'}. Faltavam ${bossLife} de vida do inimigo.`,
    moves: 'Lances',
    damage: 'Dano total',
    best: 'Maior golpe',
  },
} as const;
