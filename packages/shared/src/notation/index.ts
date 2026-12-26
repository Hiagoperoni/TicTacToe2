/**
 * Notação da partida (SPEC-009 · ADR-011): DAN, UTTT-FEN v1, PGN-UTTT, replay e
 * link de replay. Puro: depende só de `domain` e de `contracts`.
 */

export { NOTATION_LIMITS, REPLAY_LINK, RESULT_TOKENS } from './config';
export { boardName, parseBoardName, parseDan, toDan } from './dan';
export { INITIAL_FEN, parseFen, toFen } from './fen';
export { parsePgn, toPgn } from './pgn';
export { buildReplay, endingOf, reconcileEnding } from './replay';
export type { Replay, ReplayFrame } from './replay';
export { parseReplayHash, toReplayHash } from './replay-link';
export type { NotationError, NotationErrorCode, Parsed } from './result';
