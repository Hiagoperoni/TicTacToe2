/** Textos da luta (SPEC-014). Separados de `pt-br.ts` para o protótipo sair sem rastro. */

import { BATTLE_CONFIG } from '@ttt/shared/battle';
import type { BattleState, HitKind, RelicId, TechniqueId } from '@ttt/shared/contracts';
import { pluralize, quadrantName } from './pt-br';

const C = BATTLE_CONFIG;

export const BATTLE_COPY = {
  card: { title: 'Campanha', tag: 'protótipo', text: 'Combos e relíquias contra O Espelho', cta: 'Lutar' },
  back: 'Voltar',
  boss: 'O Espelho',
  loadout: {
    title: 'Prepare a luta',
    rules: [
      `Feche quadrantes com X para causar dano. O chefe tem ${C.bossLife} de vida.`,
      `Cada quadrante que ele fecha tira ${C.quadrantDamage} da sua vida; uma linha no tabuleiro grande tira mais ${C.lineDamage}. Você tem ${C.playerLife}.`,
      `A cada ${C.phases[0]!.strikeEvery} turnos ele inverte o quadrante aberto em que você tem mais peças.`,
    ],
    choose: `Escolha ${C.relicSlots} relíquias`,
    order: 'A conta segue esta ordem, da esquerda para a direita',
    empty: 'vazio',
    earlier: (name: string) => `Mover ${name} para antes`,
    later: (name: string) => `Mover ${name} para depois`,
    start: 'Enfrentar O Espelho',
    missing: (n: number) => `Falta escolher ${pluralize(n, 'relíquia', 'relíquias')}`,
  },
  relics: {
    esquadro: { name: 'Esquadro', text: 'Fechou com diagonal: +4 Mult' },
    cantoneira: { name: 'Cantoneira', text: 'Fechou um quadrante de canto: Mult ×2' },
    emboscada: { name: 'Emboscada', text: 'Fechou mandando o chefe para um quadrante que você já ameaça fechar: +2 Mult' },
    brasa: { name: 'Brasa', text: 'Fechou em turnos seguidos: +2 Mult a mais por elo' },
    cicatriz: { name: 'Cicatriz', text: '+10 de Força por ponto de vida perdido' },
  } satisfies Record<RelicId, { readonly name: string; readonly text: string }>,
  techniques: {
    invert: { name: 'Inversão', pick: 'Escolha um quadrante aberto para trocar X por O' },
    rotate: { name: 'Giro', pick: 'Escolha um quadrante aberto para girar 90°' },
    swap: { name: 'Permuta', pick: 'Escolha dois quadrantes para trocar de lugar' },
  } satisfies Record<TechniqueId, { readonly name: string; readonly pick: string }>,
  technique: {
    uses: (n: number) => (n > 0 ? pluralize(n, 'uso', 'usos') : 'usada'),
    preview: 'Prévia do resultado. Usar não gasta o turno.',
    illegal: 'Esse alvo não muda nada ou já está fechado',
    confirm: 'Usar',
    cancel: 'Cancelar',
    target: (board: number) => `Quadrante ${quadrantName(board)}`,
  },
  kinds: { straight: 'Trinca reta', diagonal: 'Trinca diagonal', double: 'Trinca dupla', execution: 'Execução' } satisfies Record<HitKind, string>,
  chain: 'Corrente',
  chainLabel: (n: number) => `Corrente ${n}`,
  force: 'Força',
  mult: 'Mult',
  damage: (n: number) => `${n} de dano`,
  bossLife: (now: number, max: number) => `Vida do chefe: ${now} de ${max}`,
  playerLife: (now: number, max: number) => `Sua vida: ${now} de ${max}`,
  board: (n: number, total: number) => `Tabuleiro ${n} de ${total}`,
  strikeIn: (n: number) => `Inverte em ${pluralize(n, 'turno', 'turnos')}`,
  strikeAt: (board: number | null) => (board === null ? 'sem alvo' : `alvo: ${quadrantName(board)}`),
  turn: 'Sua vez: feche quadrantes para causar dano',
  thinking: 'O Espelho está jogando…',
  events: {
    struck: (board: number) => `O Espelho inverteu o quadrante ${quadrantName(board)}`,
    missed: 'O golpe do Espelho não achou alvo',
    quadrant: (n: number) => `Ele fechou um quadrante: −${n} de vida`,
    line: (n: number) => `Ele alinhou três quadrantes: −${n} de vida`,
  },
  aiError: 'O chefe não conseguiu jogar.',
  retry: 'Tentar de novo',
  interlude: {
    title: (n: number) => `Tabuleiro ${n}`,
    text: 'O tabuleiro acabou, mas O Espelho segue de pé.',
    faster: (n: number) => `Agora ele inverte a cada ${n} turnos e joga melhor.`,
    same: 'Ele continua no mesmo ritmo.',
    go: 'Continuar a luta',
  },
  end: {
    won: 'O Espelho caiu!',
    lost: 'Você caiu',
    reason: (reason: BattleState['lossReason'], bossLife: number) =>
      `${reason === 'boards' ? 'Os tabuleiros acabaram' : 'Sua vida acabou'}. Faltavam ${bossLife} de vida do chefe.`,
    moves: 'Lances',
    damage: 'Dano total',
    best: 'Maior golpe',
    again: 'Lutar de novo',
    change: 'Trocar relíquias',
  },
} as const;
