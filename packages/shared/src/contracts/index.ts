/**
 * Contratos client ↔ engine/rede (SPEC-004 / SPEC-005).
 * Frontend e backend conversam EXCLUSIVAMENTE por `@ttt/shared/contracts`.
 */

export {
  GameStatePayloadSchema,
  encodeGameState,
  decodeGameState,
} from './game-state';
export type { GameStatePayload } from './game-state';
export {
  MovePayloadSchema,
  RoomStatusSchema,
  ClientEventSchema,
  ServerEventSchema,
  MoveHistorySchema,
} from './server-protocol';
export type {
  MovePayload,
  ClientEvent,
  ServerEvent,
  RoomStatus,
} from './server-protocol';
export {
  TIME_CONTROLS,
  TIME_CONTROL_IDS,
  TimeControlIdSchema,
  DEFAULT_TIME_CONTROL,
  isTimeControl,
} from './time-control';
export type { TimeControl, TimeControlId } from './time-control';
export { danOf, toMovePayload } from './move-payload';
export { OpponentKindSchema, LobbyServerEventSchema, LOBBY_ERRORS } from './lobby-protocol';
export type { OpponentKind, LobbyServerEvent } from './lobby-protocol';
export type { ConnectionState, OnlineResult, OnlineSnapshot, OnlineSession } from './online-session';
export { MATCH_TERMINATIONS, MatchTerminationSchema, endingFromOnline } from './match-record';
export type { MatchEnding, MatchKind, MatchMeta, MatchRecord, MatchTermination } from './match-record';
export { PUZZLE_LEVELS, isPuzzleLevel } from './puzzle';
export type { Puzzle, PuzzleLevel, PuzzleRunState, PuzzleRunStatus } from './puzzle';
export { FINISH_IDS, RELIC_IDS, TECHNIQUE_IDS } from './battle';
export type {
  BattleConfig,
  BattleLoadout,
  BattleEngine,
  BattleEvent,
  BattlePhase,
  BattleState,
  HitKind,
  OwnedRelic,
  OwnedTechnique,
  FinishId,
  Greed,
  RelicId,
  RelicLevel,
  ScoredHit,
  ScoreStep,
  StrikeKind, StrikePlan,
  TechniqueId,
  TechniqueUse,
  Techniques,
} from './battle';
export { RunStateSchema, SUPPLY_IDS } from './run';
export type { BuyCheck, Income, InterestInfo, RunEngine, RunRules, RunSetup, StartOptions, RunState, ShopCard, ShopOffer, SupplyId } from './run';
export { INKS, INK_FROM_SIX, NOTEBOOK_IDS, ProgressSchema } from './progress';
export type { Ink, NotebookId, NotebookRecord, Progress, ProgressEngine, Unlock, UnlockStep } from './progress';
export type { AiRequest, AiResponse, AiPort } from './ai-worker';
export type {
  MatchMode,
  GameSnapshot,
  GameSession,
  ResetOptions,
} from './game-session';
export { DEFAULT_PREFERENCES, DEFAULT_STATS, LANGUAGE_CODES, isLanguageChoice } from './preferences';
export { SKIN_IDS, DEFAULT_SKIN, isSkinId } from './skins';
export type { SkinId } from './skins';
export { PIECE_COLOR_IDS, DEFAULT_PIECE_COLORS, isPieceColorId, parsePieceColors } from './piece-colors';
export type { PieceColorId, PieceColors } from './piece-colors';
export type {
  HitPace,
  LanguageChoice,
  LanguageCode,
  ReducedMotionChoice,
  ThemeId,
  MobileInputMode,
  UserPreferences,
  LocalStats,
  PreferencesPort,
} from './preferences';
export type { HapticEvent, HapticsPort } from './feedback';
export { createLocalSession } from '../session/local-session';
export { ENEMY_IDS, FIGHT_COUNT } from './enemies';
export type { EnemyId } from './enemies';
