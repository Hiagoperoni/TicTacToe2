/**
 * Monta o `MatchRecord` (SPEC-009 §4.3) a partir das sessões local e online.
 * Rótulos genéricos e só o dia: nada de nome, sala ou id (Zero-PII, base 07).
 */

import { endingFromOnline, type GameSnapshot, type MatchRecord, type OnlineSnapshot, type OpponentKind, type TimeControlId, type VersusSnapshot } from '@ttt/shared/contracts';
import type { Player } from '@ttt/shared/domain';
import { endingOf } from '@ttt/shared/notation';
import { matchEnding } from '@ttt/shared/versus';
import { translate as t } from '../i18n/store';

const PAD = 2;

/** 'AAAA-MM-DD' no fuso do aparelho. */
export function dayOf(date: Date): string {
  const two = (n: number) => String(n).padStart(PAD, '0');
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

const sides = (me: Player, mine: string, theirs: string) => (me === 1 ? { x: mine, o: theirs } : { x: theirs, o: mine });

export function recordFromLocal(snapshot: GameSnapshot, day: string): MatchRecord {
  const labels =
    snapshot.mode === 'vs-ai'
      ? sides(snapshot.humanPlayer, t('common.you'), t('replay.aiLevel', { level: t(`difficulty.${snapshot.difficulty}`) }))
      : { x: 'X', o: 'O' };
  return {
    startFen: null,
    moves: snapshot.moves,
    ending: endingOf(snapshot.state),
    meta: { kind: snapshot.mode, date: day, timeControl: null, ...labels },
  };
}

export function recordFromVersus({ state, actions, humanPlayer, difficulty }: VersusSnapshot, day: string): MatchRecord {
  return {
    startFen: null,
    moves: actions.flatMap((a) => (a.kind === 'move' ? [a.move] : [])),
    ending: matchEnding(state),
    meta: { kind: 'vs-ai', date: day, timeControl: null, ...sides(humanPlayer, t('common.you'), t('replay.aiLevel', { level: t(`difficulty.${difficulty}`) })) },
    versus: { seed: state.seed, actions },
  };
}

/**
 * `null` quando o histórico está incompleto (sala anterior ao replay): o replay
 * mentiria sobre a partida, então a UI explica em vez de mostrar.
 */
export function recordFromOnline(snapshot: OnlineSnapshot, timeControl: TimeControlId, opponent: OpponentKind, day: string): MatchRecord | null {
  if (snapshot.moves.length !== snapshot.state.moveCount || snapshot.myPlayer === null) return null;
  return {
    startFen: null,
    moves: snapshot.moves,
    ending: snapshot.result === null ? endingOf(snapshot.state) : endingFromOnline(snapshot.result),
    meta: { kind: 'online', date: day, timeControl, ...sides(snapshot.myPlayer, t('common.you'), opponent === 'bot' ? t('common.bot') : t('common.opponent')) },
  };
}
