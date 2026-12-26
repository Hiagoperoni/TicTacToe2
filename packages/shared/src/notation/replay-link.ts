/**
 * Link de replay `#replay=1.<pares>[&end=<X|O><t|r|a>]` (SPEC-009 R9.6 · ADR-011 §4).
 * Só lances e o fim externo às regras: nenhum nome, sala, data ou id (Zero-PII).
 */

import type { MatchRecord } from '../contracts/match-record';
import { EXTERNAL_TERMINATIONS, NOTATION_LIMITS, REPLAY_LINK, type ExternalTermination } from './config';
import { buildReplay } from './replay';
import { fail, ok, type Parsed } from './result';

const MOVES_RE = new RegExp(`^${REPLAY_LINK.version}\\.((?:[0-8]{2}){0,${NOTATION_LIMITS.maxMoves}})$`);
const END_RE = /^([XO])([a-z])$/;

const isExternal = (t: string): t is ExternalTermination => (EXTERNAL_TERMINATIONS as readonly string[]).includes(t);

/** Fragmento sem `#`; `null` quando a partida não parte da posição inicial. */
export function toReplayHash(record: MatchRecord): string | null {
  if (record.startFen !== null) return null;
  const pairs = record.moves.map((m) => `${m.board}${m.cell}`).join('');
  let hash = `${REPLAY_LINK.key}=${REPLAY_LINK.version}.${pairs}`;
  const end = record.ending;
  if (end !== null && end.winner !== null && isExternal(end.termination)) {
    hash += `&${REPLAY_LINK.endKey}=${end.winner === 1 ? 'X' : 'O'}${REPLAY_LINK.reason[end.termination]}`;
  }
  return hash;
}

/** `null` = o hash não é de replay; senão o registro validado ou o erro tipado. */
export function parseReplayHash(hash: string): Parsed<MatchRecord> | null {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const value = params.get(REPLAY_LINK.key);
  if (value === null) return null;
  const moves = MOVES_RE.exec(value);
  if (moves === null) return fail('BAD_FORMAT', 'lances do link malformados ou versão desconhecida');
  const digits = moves[1] as string;
  const list = Array.from({ length: digits.length / 2 }, (_, i) => ({
    board: Number(digits[2 * i]),
    cell: Number(digits[2 * i + 1]),
  }));

  let ending: MatchRecord['ending'] = null;
  const endText = params.get(REPLAY_LINK.endKey);
  if (endText !== null) {
    const m = END_RE.exec(endText);
    const termination = EXTERNAL_TERMINATIONS.find((t) => REPLAY_LINK.reason[t] === m?.[2]);
    if (m === null || termination === undefined) return fail('BAD_FORMAT', `fim do link inválido: ${endText}`);
    ending = { winner: m[1] === 'X' ? 1 : 2, termination };
  }
  const record: MatchRecord = {
    startFen: null,
    moves: list,
    ending,
    meta: { kind: 'shared', date: null, timeControl: null, x: 'X', o: 'O' },
  };
  const replay = buildReplay(record);
  if (!replay.ok) return replay;
  return ok({ ...record, ending: replay.value.ending });
}
