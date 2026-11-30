/**
 * PGN-UTTT (SPEC-009 R9.3 · ADR-011 §3). Escrita canônica; leitura tolerante ao
 * estilo da base 01 §8.2 (`FREE_MOVE(...)`, `{comentários}`, `White`/`Black`), mas
 * cada lance é validado pelas regras e o resultado reconciliado com a posição.
 */

import type { MatchKind, MatchRecord, MatchTermination } from '../contracts/match-record';
import { MATCH_TERMINATIONS } from '../contracts/match-record';
import { TIME_CONTROLS, TIME_CONTROL_IDS, type TimeControlId } from '../contracts/time-control';
import type { Move, Player } from '../domain';
import { NOTATION_LIMITS, PGN_EVENT, PGN_TOKENS, RESULT_TOKENS, type ResultToken } from './config';
import { parseDan, toDan } from './dan';
import { buildReplay, startOf } from './replay';
import { fail, ok, type Parsed } from './result';

const MS = 1_000;
const HEADER_RE = /^\s*\[([A-Za-z]\w*)\s+"((?:[^"\\]|\\.)*)"\]\s*$/;
const MOVE_NUMBER_RE = /^\d+\.+/;
const DATE_RE = /^(\d{4})\.(\d{2})\.(\d{2})$/;
const KINDS: readonly MatchKind[] = ['vs-ai', 'local-2p', 'online', 'shared', 'puzzle'];
const RESULTS: readonly string[] = Object.values(RESULT_TOKENS);

const escapeValue = (v: string): string => v.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
const unescapeValue = (v: string): string => v.replace(/\\(.)/g, '$1');
const label = (v: string): string => v.slice(0, NOTATION_LIMITS.labelMax);

function resultToken(record: MatchRecord): ResultToken {
  if (record.ending === null) return RESULT_TOKENS.open;
  if (record.ending.winner === null) return RESULT_TOKENS.draw;
  return record.ending.winner === 1 ? RESULT_TOKENS.x : RESULT_TOKENS.o;
}

const timeControlText = (id: TimeControlId): string =>
  `${TIME_CONTROLS[id].baseMs / MS}+${TIME_CONTROLS[id].incrementMs / MS}`;

function wrap(tokens: readonly string[]): string {
  const lines: string[] = [];
  let line = '';
  for (const token of tokens) {
    if (line !== '' && line.length + 1 + token.length > NOTATION_LIMITS.pgnLineWidth) {
      lines.push(line);
      line = token;
    } else line = line === '' ? token : `${line} ${token}`;
  }
  return [...lines, line].join('\n');
}

export function toPgn(record: MatchRecord): string {
  const { meta } = record;
  const headers: Array<[string, string]> = [
    ['Event', PGN_EVENT[meta.kind]],
    ['Site', PGN_TOKENS.site],
    ['Date', meta.date === null ? PGN_TOKENS.unknownDate : meta.date.replace(/-/g, '.')],
    ['Mode', meta.kind],
    ['X', label(meta.x)],
    ['O', label(meta.o)],
    ['Result', resultToken(record)],
    ['Termination', record.ending?.termination ?? PGN_TOKENS.unterminated],
  ];
  if (meta.timeControl !== null) headers.push(['TimeControl', timeControlText(meta.timeControl)]);
  headers.push(['Variant', PGN_TOKENS.variant]);
  if (record.startFen !== null) headers.push(['FEN', record.startFen]);

  const start = startOf(record);
  const startPly = start.ok ? start.value.moveCount : 0;
  const tokens: string[] = [];
  record.moves.forEach((move, i) => {
    const ply = startPly + i;
    const number = Math.floor(ply / 2) + 1;
    if (ply % 2 === 0) tokens.push(`${number}.`);
    else if (i === 0) tokens.push(`${number}...`);
    tokens.push(toDan(move));
  });
  tokens.push(resultToken(record));
  return `${headers.map(([k, v]) => `[${k} "${escapeValue(v)}"]`).join('\n')}\n\n${wrap(tokens)}\n`;
}

interface Body {
  readonly moves: Move[];
  readonly result: string | null;
}

function parseBody(text: string): Parsed<Body> {
  const tokens = text
    .replace(/\{[^}]*\}/g, ' ')
    .split(/\s+/)
    .filter((t) => t !== '');
  const moves: Move[] = [];
  let result: string | null = null;
  for (const raw of tokens) {
    if (result !== null) return fail('BAD_FORMAT', `texto depois do resultado: ${raw}`);
    const token = raw.replace(MOVE_NUMBER_RE, '');
    if (token === '') continue;
    if (RESULTS.includes(token)) {
      result = token;
      continue;
    }
    if (token === PGN_TOKENS.pie) return fail('PIE_UNSUPPORTED', 'Pie Rule (SWAP) ainda não existe neste jogo');
    const inner = PGN_TOKENS.freeMove.exec(token)?.[1] ?? token;
    const move = parseDan(inner);
    if (move === null) return fail('BAD_FORMAT', `lance ${moves.length + 1} ilegível: ${raw}`);
    moves.push(move);
    if (moves.length > NOTATION_LIMITS.maxMoves) return fail('TOO_LONG', 'mais de 81 lances');
  }
  return ok({ moves, result });
}

function winnerOfToken(token: string): Player | null {
  return token === RESULT_TOKENS.x ? 1 : token === RESULT_TOKENS.o ? 2 : null;
}

function timeControlOf(text: string | undefined): TimeControlId | null {
  return TIME_CONTROL_IDS.find((id) => timeControlText(id) === text) ?? null;
}

/** Sem `Termination`, a posição decide (o replay confere linha × desempate). */
function inferredTermination(token: string): MatchTermination {
  return token === RESULT_TOKENS.draw ? 'draw' : 'line';
}

export function parsePgn(text: string): Parsed<MatchRecord> {
  if (typeof text !== 'string') return fail('BAD_FORMAT', 'PGN não é texto');
  if (text.length > NOTATION_LIMITS.pgnMax) return fail('TOO_LONG', `PGN com mais de ${NOTATION_LIMITS.pgnMax} caracteres`);
  const headers = new Map<string, string>();
  const bodyLines: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    const m = bodyLines.length === 0 ? HEADER_RE.exec(line) : null;
    if (m !== null) headers.set(m[1] as string, unescapeValue(m[2] as string));
    else if (line.trim() !== '' || bodyLines.length > 0) bodyLines.push(line);
  }
  const body = parseBody(bodyLines.join(' '));
  if (!body.ok) return body;

  const declared = headers.get('Result') ?? body.value.result ?? RESULT_TOKENS.open;
  if (!RESULTS.includes(declared)) return fail('BAD_FORMAT', `resultado inválido: ${declared}`);
  if (body.value.result !== null && body.value.result !== declared) {
    return fail('RESULT_MISMATCH', 'Result do cabeçalho ≠ resultado do texto');
  }

  const termText = headers.get('Termination');
  const termination = MATCH_TERMINATIONS.find((t) => t === termText);
  if (termText !== undefined && termText !== PGN_TOKENS.unterminated && termination === undefined) {
    return fail('BAD_FORMAT', `Termination desconhecido: ${termText}`);
  }
  const ending =
    declared === RESULT_TOKENS.open
      ? null
      : { winner: winnerOfToken(declared), termination: termination ?? inferredTermination(declared) };

  const date = DATE_RE.exec(headers.get('Date') ?? '');
  const mode = headers.get('Mode');
  const record: MatchRecord = {
    startFen: headers.get('FEN') ?? null,
    moves: body.value.moves,
    ending,
    meta: {
      kind: KINDS.find((k) => k === mode) ?? 'local-2p',
      date: date === null ? null : `${date[1]}-${date[2]}-${date[3]}`,
      timeControl: timeControlOf(headers.get('TimeControl')),
      x: label(headers.get('X') ?? headers.get('White') ?? PGN_TOKENS.unknownLabel),
      o: label(headers.get('O') ?? headers.get('Black') ?? PGN_TOKENS.unknownLabel),
    },
  };
  const replay = buildReplay(record);
  if (!replay.ok) return replay;
  return ok({ ...record, ending: replay.value.ending });
}
