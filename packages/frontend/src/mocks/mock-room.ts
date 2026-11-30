/**
 * Sala fake em memória (SPEC-004 A2 · guardrail de mocks do AGENTS.md). Implementa
 * `SocketFactory` com um oponente automático e regras do domínio compartilhado,
 * para a UI e os testes rodarem sem backend. Todo evento emitido passa pelo
 * `ServerEventSchema`: um mock fora do contrato quebra o teste, não a UI.
 */

import {
  ClientEventSchema,
  ServerEventSchema,
  encodeGameState,
  type ClientEvent,
  type GameStatePayload,
  type ServerEvent,
} from '@ttt/shared/contracts';
import { applyMove, createInitialState, isLegalMove, legalMoves, type GameState, type Move, type Player } from '@ttt/shared/domain';
import type { SocketFactory, SocketHandlers } from '../net/room-client';
import { toMovePayload } from '../net/move-payload';

export interface MockRoomOptions {
  readonly roomId: string;
  /** Lado do humano (padrão 1 = X, que começa). */
  readonly humanSide?: Player;
  /** Relógio inicial de cada lado em ms (padrão: blitz, 120 s). */
  readonly clockMs?: number;
  /** SPEC-008 (convite): o oponente só chega quando `opponentArrives()` for chamado. */
  readonly waitForOpponent?: boolean;
}

type Status = Extract<ServerEvent, { type: 'ROOM_STATE_SNAPSHOT' }>['status'];

const DEFAULT_CLOCK_MS = 120_000;
const other = (p: Player): Player => (p === 1 ? 2 : 1);
/** Entrega assíncrona, como numa rede real (evita reentrância no cliente). */
const later = (fn: () => void) => void Promise.resolve().then(fn);

export class MockRoom {
  readonly received: ClientEvent[] = [];
  private handlers: SocketHandlers | null = null;
  private game: GameState = createInitialState();
  private seq = 0;
  private status: Status = 'WAITING_PLAYERS';
  private tokens = 0;
  private token: string | null = null;
  private rejectReason: string | null = null;
  private readonly human: Player;
  private readonly clockMs: number;
  private opponentHere: boolean;

  constructor(private readonly opts: MockRoomOptions) {
    this.human = opts.humanSide ?? 1;
    this.clockMs = opts.clockMs ?? DEFAULT_CLOCK_MS;
    this.opponentHere = opts.waitForOpponent !== true;
  }

  readonly factory: SocketFactory = (_url, handlers) => {
    this.handlers = handlers;
    later(() => this.handlers === handlers && handlers.onOpen());
    return {
      send: (data) => later(() => this.handlers === handlers && this.receive(data)),
      close: () => {
        if (this.handlers === handlers) this.handlers = null;
      },
    };
  };

  /** Queda vinda do servidor/rede (código 1006 = anormal). */
  drop(code = 1006): void {
    const h = this.handlers;
    this.handlers = null;
    later(() => h?.onClose(code));
  }

  /** Convite: o amigo entra na sala (WAITING_PLAYERS ⇒ READY_CHECK). */
  opponentArrives(): void {
    this.opponentHere = true;
    if (this.status !== 'WAITING_PLAYERS' || this.handlers === null) return;
    this.status = 'READY_CHECK';
    this.snapshot();
  }

  /** A próxima jogada do humano é rejeitada com este motivo. */
  rejectNext(reason: string): void {
    this.rejectReason = reason;
  }

  /** Injeta um evento do contrato (ex.: `OPPONENT_STATUS`). */
  emit(event: ServerEvent): void {
    this.push(ServerEventSchema.parse(event));
  }

  /** Injeta um frame cru, inclusive inválido, para testar o cliente. */
  emitRaw(raw: string): void {
    const h = this.handlers;
    later(() => h?.onMessage(raw));
  }

  get state(): GameState {
    return this.game;
  }

  private push(event: ServerEvent): void {
    const raw = JSON.stringify(ServerEventSchema.parse(event));
    const h = this.handlers;
    later(() => h?.onMessage(raw));
  }

  private payload(): GameStatePayload {
    return encodeGameState(this.game);
  }

  private snapshot(): void {
    this.push({
      type: 'ROOM_STATE_SNAPSHOT',
      roomId: this.opts.roomId,
      state: this.payload(),
      turn: this.game.player,
      clocks: { p1: this.clockMs, p2: this.clockMs },
      sequence: this.seq,
      status: this.status,
    });
  }

  private issue(): void {
    this.token ??= `mock-token-${(this.tokens += 1)}`;
    this.push({ type: 'SESSION_ISSUED', player: this.human, resumeToken: this.token });
  }

  private receive(raw: string): void {
    const parsed = ClientEventSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return this.push({ type: 'ERROR', code: 'BAD_MESSAGE' });
    const event = parsed.data;
    this.received.push(event);
    switch (event.type) {
      case 'JOIN_ROOM':
        return this.join(event.token);
      case 'READY':
        return this.ready();
      case 'SUBMIT_MOVE':
        return this.submit(event.sequence, { board: event.payload.macroIndex, cell: event.payload.microIndex });
      case 'SURRENDER':
        return this.over(other(this.human), 'RESIGNATION');
      case 'PING_SYNC':
        return this.push({ type: 'PONG_SYNC', serverTime: event.clientTime });
    }
  }

  private join(token: string): void {
    if (token !== '') {
      if (token !== this.token) {
        this.push({ type: 'ERROR', code: 'BAD_TOKEN' });
        return this.drop(1008);
      }
      this.issue();
      return this.snapshot();
    }
    if (this.status === 'WAITING_PLAYERS' && this.opponentHere) this.status = 'READY_CHECK'; // oponente já está na sala
    this.snapshot();
  }

  private ready(): void {
    if (this.status !== 'READY_CHECK') return this.push({ type: 'ERROR', code: 'OUT_OF_PHASE' });
    this.status = 'IN_PROGRESS';
    this.issue();
    this.snapshot();
    if (this.game.player !== this.human) this.opponentMove();
  }

  private submit(sequence: number, move: Move): void {
    if (this.status !== 'IN_PROGRESS') return this.push({ type: 'ERROR', code: 'OUT_OF_PHASE' });
    if (sequence !== this.seq + 1) return this.push({ type: 'ERROR', code: 'OUT_OF_ORDER' });
    const reason =
      this.rejectReason ?? (this.game.player !== this.human ? 'NOT_YOUR_TURN' : isLegalMove(this.game, move) ? null : 'ILLEGAL_MOVE');
    this.rejectReason = null;
    if (reason !== null) return this.push({ type: 'MOVE_REJECTED', reason, state: this.payload() });
    if (this.play(move)) this.opponentMove();
  }

  /** Aplica e anuncia a jogada; `true` se a partida segue. */
  private play(move: Move): boolean {
    this.game = applyMove(this.game, move);
    this.seq += 1;
    this.push({
      type: 'MOVE_ACCEPTED',
      move: toMovePayload(move),
      state: this.payload(),
      turn: this.game.player,
      clocks: { p1: this.clockMs, p2: this.clockMs },
      sequence: this.seq,
    });
    if (this.game.status === 'in_progress') return true;
    this.over(this.game.winner, 'WIN');
    return false;
  }

  /** Oponente determinístico: primeira jogada legal em ordem canônica. */
  private opponentMove(): void {
    const move = legalMoves(this.game)[0];
    if (move !== undefined) this.play(move);
  }

  private over(winner: Player | null, reason: Extract<ServerEvent, { type: 'GAME_OVER' }>['reason']): void {
    this.status = 'FINISHED';
    this.token = null;
    this.push({ type: 'GAME_OVER', winner, reason });
  }
}
