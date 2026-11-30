/**
 * Constantes da notação (SPEC-009 · ADR-011). Nenhum número mágico solto nos
 * codificadores: limites de entrada externa e tokens dos formatos vivem aqui.
 */

import type { MatchKind, MatchTermination } from '../contracts/match-record';

export const NOTATION_LIMITS = {
  /** Maior FEN canônica tem ~150 caracteres; folga para espaços extras. */
  fenMax: 256,
  /** PGN de 81 lances + cabeçalhos cabe em ~1 KB; 8 KB barra abuso. */
  pgnMax: 8_192,
  maxMoves: 81,
  /** Rótulos de jogador no PGN são cortados aqui. */
  labelMax: 40,
  /** Quebra das linhas de lances do PGN. */
  pgnLineWidth: 80,
} as const;

export const FEN_TOKENS = {
  fields: 5,
  quadrantSep: '|',
  rowSep: '/',
  free: '*',
  noPie: '-',
  wonX: '[X]',
  wonO: '[O]',
  tied: '[N]',
} as const;

export const RESULT_TOKENS = { x: '1-0', o: '0-1', draw: '1/2-1/2', open: '*' } as const;
export type ResultToken = (typeof RESULT_TOKENS)[keyof typeof RESULT_TOKENS];

/** Términos que as regras deduzem da posição final. */
export const RULE_TERMINATIONS: readonly MatchTermination[] = ['line', 'deadlock', 'draw'];
/** Términos externos às regras (relógio, desistência, W.O.). */
export const EXTERNAL_TERMINATIONS = ['time', 'resignation', 'abandon'] as const;
export type ExternalTermination = (typeof EXTERNAL_TERMINATIONS)[number];

export const PGN_TOKENS = {
  site: 'Ultimate Tic-Tac-Toe',
  variant: 'standard',
  unknownDate: '????.??.??',
  unknownLabel: '?',
  unterminated: 'unterminated',
  pie: 'SWAP',
  freeMove: /^FREE_MOVE\((.*)\)$/,
} as const;

export const PGN_EVENT: Record<MatchKind, string> = {
  'vs-ai': 'Partida contra a IA',
  'local-2p': 'Partida local',
  online: 'Partida online',
  shared: 'Replay compartilhado',
  puzzle: 'Puzzle tático',
};

export const REPLAY_LINK = {
  key: 'replay',
  version: '1',
  endKey: 'end',
  reason: { time: 't', resignation: 'r', abandon: 'a' } satisfies Record<ExternalTermination, string>,
} as const;
