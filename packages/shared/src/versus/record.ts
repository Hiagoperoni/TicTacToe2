/**
 * Replay e link da partida com poderes (SPEC-032 §5). Mora aqui, e não em `notation/`, para a
 * notação clássica continuar sem depender da luta: estas três funções atendem os dois formatos.
 * Link: `#replay=2.<semente base 36>.<ações>` — lance `48`, escolha `c2`, uso `u208`. Zero-PII.
 */

import { TECHNIQUE_IDS, type TechniqueUse } from '../contracts/battle';
import type { MatchRecord } from '../contracts/match-record';
import type { VersusAction, VersusState } from '../contracts/versus';
import type { Move } from '../domain';
import { buildReplay, endingOf, parseReplayHash, reconcileEnding, toDan, toReplayHash, REPLAY_LINK, type Parsed, type Replay, type ReplayFrame } from '../notation';
import { versusEngine as engine } from './engine';

const VERSION = '2';
/** 97 lances, seis escolhas e seis usos. */
const MAX_ACTIONS = 109;
const LINK_RE = /^2\.([0-9a-z]{1,7})\.([cu\d]{0,400})$/;
const MAX_SEED = 0xffff_ffff;

type Failed = Extract<Parsed<never>, { readonly ok: false }>;
const fail = (code: Failed['error']['code'], detail: string): Failed => ({ ok: false, error: { code, detail } });

/** Quantos alvos cada poder escreve no link. */
const targetsOf = (use: TechniqueUse): readonly number[] => (use.id === 'swap' ? [use.a, use.b] : use.id === 'carousel' ? [] : [use.board]);

function encode(action: VersusAction): string {
  if (action.kind === 'move') return `${action.move.board}${action.move.cell}`;
  if (action.kind === 'choose') return `c${action.option}`;
  return `u${TECHNIQUE_IDS.indexOf(action.use.id)}${targetsOf(action.use).join('')}`;
}

/**
 * Lê as ações da esquerda para a direita. O número de alvos sai do poder, porque o uso seguido
 * de um lance (`u3` + `48`) não tem separador. `null` = texto malformado.
 */
function decode(text: string): readonly VersusAction[] | null {
  const actions: VersusAction[] = [];
  let at = 0;
  const digit = (): number => {
    const n = Number(text[at++] ?? NaN);
    return n <= 8 ? n : NaN;
  };
  while (at < text.length) {
    if (actions.length >= MAX_ACTIONS) return null;
    if (text[at] === 'c') {
      at++;
      const option = digit();
      if (!(option <= 3)) return null;
      actions.push({ kind: 'choose', option: option as 0 | 1 | 2 | 3 });
    } else if (text[at] === 'u') {
      const id = TECHNIQUE_IDS[Number(text[at + 1])];
      at += 2;
      if (id === undefined) return null;
      const use: TechniqueUse = id === 'carousel' ? { id } : id === 'swap' ? { id, a: digit(), b: digit() } : { id, board: digit() };
      if (targetsOf(use).some(Number.isNaN)) return null;
      actions.push({ kind: 'use', use });
    } else {
      const move: Move = { board: digit(), cell: digit() };
      if (Number.isNaN(move.board) || Number.isNaN(move.cell)) return null;
      actions.push({ kind: 'move', move });
    }
  }
  return actions;
}

function frameOf(prev: VersusState, next: VersusState, action: VersusAction, ply: number): ReplayFrame {
  const move = action.kind === 'move' ? action.move : null;
  const closed = (next.game.macroX | next.game.macroO) & ~(prev.game.macroX | prev.game.macroO);
  const captured = closed === 0 ? null : 31 - Math.clz32(closed & -closed);
  return { ply, state: next.game, move, dan: move === null ? null : toDan(move), player: prev.game.player, capturedBoard: captured, action, seals: next.seals };
}

/** Um quadro por escolha, uso e lance (P1); partida clássica segue para a notação de sempre. */
export function buildMatchReplay(record: MatchRecord): Parsed<Replay> {
  if (record.versus === undefined) return buildReplay(record);
  const { seed, actions } = record.versus;
  if (actions.length > MAX_ACTIONS) return fail('TOO_LONG', 'ações demais');
  let state = engine.start(seed);
  const frames: ReplayFrame[] = [{ ply: 0, state: state.game, move: null, dan: null, player: null, capturedBoard: null }];
  for (const [i, action] of actions.entries()) {
    try {
      const next = engine.apply(state, action);
      frames.push(frameOf(state, next, action, i + 1));
      state = next;
    } catch (cause) {
      if (cause instanceof RangeError) return fail('ILLEGAL_MOVE', `ação ${i + 1}: ${cause.message}`);
      throw cause;
    }
  }
  const ending = reconcileEnding(state.game, record.ending);
  return ending.ok ? { ok: true, value: { frames, ending: ending.value } } : ending;
}

export function toMatchHash(record: MatchRecord): string | null {
  if (record.versus === undefined) return toReplayHash(record);
  return `${REPLAY_LINK.key}=${VERSION}.${(record.versus.seed >>> 0).toString(36)}.${record.versus.actions.map(encode).join('')}`;
}

/** `null` = o hash não é de replay. */
export function parseMatchHash(hash: string): Parsed<MatchRecord> | null {
  const value = new URLSearchParams(hash.replace(/^#/, '')).get(REPLAY_LINK.key);
  if (value === null || !value.startsWith(`${VERSION}.`)) return parseReplayHash(hash);
  const found = LINK_RE.exec(value);
  const seed = parseInt(found?.[1] ?? '', 36);
  const actions = found === null || seed > MAX_SEED ? null : decode(found[2]!);
  if (actions === null) return fail('BAD_FORMAT', 'link de partida com poderes malformado');
  const record: MatchRecord = {
    startFen: null,
    moves: actions.flatMap((a) => (a.kind === 'move' ? [a.move] : [])),
    ending: null,
    meta: { kind: 'shared', date: null, timeControl: null, x: 'X', o: 'O' },
    versus: { seed, actions },
  };
  const replay = buildMatchReplay(record);
  return replay.ok ? { ok: true, value: { ...record, ending: replay.value.ending } } : replay;
}

/** Fim da partida, para montar o registro. */
export const matchEnding = (state: VersusState): MatchRecord['ending'] => endingOf(state.game);
