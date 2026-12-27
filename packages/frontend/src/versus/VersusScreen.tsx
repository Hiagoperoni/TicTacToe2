/**
 * Partida com poderes (SPEC-032 §4): a mesa da partida clássica com a oferta e as mãos.
 * Mirar um poder usa o mesmo painel da História.
 */

import { useContext, useEffect, useRef, useState, type MouseEvent } from 'react';
import type { EnemyId, MobileInputMode, VersusAction, VersusSnapshot } from '@ttt/shared/contracts';
import { bitCount, type Player } from '@ttt/shared/domain';
import { VERSUS_CONFIG, versusEngine } from '@ttt/shared/versus';
import { announce } from '../a11y/announcer';
import { focusLost, focusPlay, useScreenFocus } from '../a11y/focus';
import { useFreshTap } from '../a11y/use-fresh-tap';
import { useEscape } from '../a11y/use-escape';
import { useMoveAnnouncer } from '../a11y/use-move-announcer';
import { OpenSettings } from '../app/SettingsButton';
import { hazardsOf } from '../battle/marks';
import { TechniquePicker, pickBoard, techniqueUse, type Picking } from '../battle/TechniqueBar';
import { useT } from '../i18n/use-i18n';
import { ItemIcon } from '../items/ItemIcon';
import { AtticScene } from '../pixel/AtticScene';
import { Face, PieceTile, Sheet, useSheet } from '../pixel/Sheet';
import { Board } from '../ui/board';
import { FxCanvas } from '../ui/fx-canvas';
import { Icon } from '../ui/icons';
import { FoeHand, HeldCards, PowerHand } from './PowerHand';
import { PowerOffer } from './PowerOffer';
import { quadrantName } from '../i18n/names';
import { boardsOf, powerName, useText } from './texts';
import { useStage } from './use-stage';

export type VersusFeedback = 'move' | 'select' | 'power' | 'closed' | 'invalid';

export interface VersusScreenProps {
  readonly snapshot: VersusSnapshot;
  readonly inputMode: MobileInputMode;
  readonly onAct: (action: VersusAction) => void;
  readonly onUndo: () => void;
  readonly onRetry: () => void;
  readonly onReset: () => void;
  readonly onBack: () => void;
  readonly onFeedback: (event: VersusFeedback) => void;
  /** A partida acabou e o último poder da IA já se mostrou. */
  readonly onOver: () => void;
  /** Quem joga neste nível. */
  readonly rival?: EnemyId;
}

const markOf = (p: Player) => (p === 1 ? 'X' : 'O');

export function VersusScreen({ snapshot, inputMode, onAct, onUndo, onRetry, onReset, onBack, onFeedback, onOver, rival }: VersusScreenProps) {
  const t = useT();
  const screen = useScreenFocus<HTMLElement>();
  const settings = useContext(OpenSettings);
  const root = useRef<HTMLElement>(null);
  const [picking, setPicking] = useState<Picking | null>(null);
  const [shake, setShake] = useState(0);
  const [burst, setBurst] = useState<{ readonly key: number; readonly board: number | null; readonly color: string }>({ key: 0, board: null, color: 'var(--piece-x)' });
  const { stage, skip } = useStage(snapshot);
  const { humanPlayer: me, aiPending, aiError } = snapshot;
  const state = stage?.state ?? snapshot.state;
  const { game } = state;
  const foe: Player = me === 1 ? 2 : 1;
  const over = game.status !== 'in_progress';
  const myTurn = !over && stage === null && !aiPending && aiError === null && game.player === me;
  const offer = myTurn ? state.offer : null;

  const use = picking === null ? null : techniqueUse(picking);
  const preview = use === null ? null : versusEngine.preview(state, use);
  const aimed = stage?.phase === 'aim' ? boardsOf(stage.use) : (picking?.boards ?? []);
  const rivalName = rival === undefined ? t('hud.ai') : t(`enemy.${rival}.name`);
  const label = (p: Player): string => (p === me ? t('common.you') : rivalName);
  useMoveAnnouncer(game, stage === null ? snapshot.lastMove : null, label);

  // Escolhas e usos entram na narração na ordem em que se veem.
  const told = useRef(0);
  useEffect(() => {
    const fresh = snapshot.actions.slice(told.current);
    const before = versusEngine.replay(state.seed, snapshot.actions.slice(0, Math.min(told.current, snapshot.actions.length)));
    told.current = snapshot.actions.length;
    let at = before.at(-1)!;
    for (const action of fresh) {
      const who = label(at.game.player);
      if (action.kind === 'choose') announce(t('versus.chose', { who, power: powerName(t, at.offer!.cards[action.option]) }));
      if (action.kind === 'use') announce(useText(t, who, action.use));
      const next = versusEngine.apply(at, action);
      // Poder pode fechar quadrante; o que só mudou de lugar não conta.
      if (action.kind === 'use')
        for (const [p, was, is] of [[1, at.game.macroX, next.game.macroX], [2, at.game.macroO, next.game.macroO]] as const)
          if (bitCount(is) > bitCount(was)) for (let b = 0; b < 9; b += 1) if ((is & ~was & (1 << b)) !== 0) announce(t('say.closed', { who: label(p), quadrant: quadrantName(t, b) }));
      at = next;
    }
  }, [snapshot.actions]);

  // Depois do lance da IA, que veio antes: por isso aqui, e não no painel.
  useEffect(() => {
    if (offer !== null) announce(t('versus.offered', { cards: offer.cards.map((id) => powerName(t, id)).join(', ') }));
  }, [offer?.round]);
  useEscape(root, () => (picking === null ? onBack() : setPicking(null)));

  // A peça da IA soa ao cair; quadrante fechado, de qualquer lado, soa e solta tinta.
  const heard = useRef(game);
  const acted = useRef(snapshot.actions.length);
  useEffect(() => {
    const before = heard.current;
    heard.current = game;
    const [x, o] = [game.macroX & ~before.macroX, game.macroO & ~before.macroO];
    if (game.moveCount < before.moveCount || snapshot.actions.length <= acted.current) return void (acted.current = snapshot.actions.length);
    acted.current = snapshot.actions.length;
    if ((x | o) !== 0) {
      setBurst((b) => ({ key: b.key + 1, board: 31 - Math.clz32(x | o), color: x !== 0 ? 'var(--piece-x)' : 'var(--piece-o)' }));
      if (!over) onFeedback('closed');
    } else if (game.moveCount > before.moveCount && !over) onFeedback('move');
  }, [game]);

  useEffect(() => {
    if (stage?.phase === 'aim') onFeedback('power');
  }, [stage?.phase]);
  useEffect(() => {
    if (over && stage === null) onOver();
  }, [over, stage === null]);
  // Fechada a oferta ou a mira, o botão usado some: o foco volta ao tabuleiro.
  useEffect(() => {
    if (offer === null && picking === null && focusLost() && root.current !== null) focusPlay(root.current);
  }, [offer === null, picking === null]);
  useEffect(() => {
    if (!myTurn) setPicking(null);
  }, [myTurn]);

  const pick = (board: number) => setPicking((p) => (p === null ? p : pickBoard(p, board)));
  const aim = (event: MouseEvent<HTMLElement>) => {
    if (stage !== null) {
      event.stopPropagation();
      return skip();
    }
    if (picking === null) return;
    event.stopPropagation();
    const board = (event.target as Element).closest<HTMLElement>('.ttt-quadrant')?.dataset.board;
    if (board !== undefined) pick(Number(board));
  };
  const fresh = useFreshTap(offer !== null ? 'offer' : picking !== null ? 'aim' : 'hand');
  const act = (action: VersusAction, sound?: VersusFeedback) => {
    setPicking(null);
    onAct(action);
    if (sound !== undefined) onFeedback(sound);
  };
  const undo = <button type="button" className="icon-btn" data-testid="undo-btn" disabled={!snapshot.canUndo || stage !== null} onClick={(e) => (fresh(e) ? undefined : onUndo())}><Icon id="undo" />{t('hud.undo')}</button>;
  const lock = preview !== null && use?.id === 'lock' ? [{ board: use.board, turns: VERSUS_CONFIG.lockPlies }] : [];
  const status = over ? (game.winner === null ? t('turn.draw') : game.winner === me ? t('turn.youWon') : t('result.rivalWon', { winner: rivalName })) : stage !== null ? useText(t, rivalName, stage.use) : offer !== null ? t('versus.offer') : aiPending ? t('battle.thinking', { enemy: rivalName }) : game.player === me ? t('turn.yours') : t('turn.ai');

  return (
    <section ref={root} className="desk desk--match desk--versus px-ui" data-testid="versus-screen" data-stage={stage?.phase} aria-label={t('versus.title')} onClickCapture={stage === null ? undefined : (e) => (e.stopPropagation(), skip())}>
      <h1 className="ttt-visually-hidden">{t('versus.title')}</h1>
      <AtticScene scene="desk" />
      <header className="game-hud">
        <button type="button" className="icon-btn icon-btn--square" data-testid="back-home" aria-label={t('common.menu')} onClick={onBack}><Icon id="menu" /></button>
        <div className="score-pill plank" data-testid="score-pill" role="img" aria-label={t('hud.score', { a: label(1), aScore: bitCount(game.macroX), b: label(2), bScore: bitCount(game.macroO) })}>
          {([1, 2] as const).map((p) => (
            <span key={p} className={`score-pill__side score-pill__${markOf(p).toLowerCase()}${!over && game.player === p ? ' score-pill__side--turn' : ''}`}>
              <Face who={p === me ? 'me' : 'computer'} rival={rival} className="score-pill__face" />
              <PieceTile mark={markOf(p)} className="score-pill__mark" />
              <span className="score-pill__name">{label(p)}</span>
              <strong>{bitCount(p === 1 ? game.macroX : game.macroO)}</strong>
            </span>
          ))}
        </div>
        {settings === null ? null : <button type="button" className="icon-btn icon-btn--square" data-testid="game-settings-btn" aria-label={t('hud.settings')} onClick={settings}><Icon id="settings" /></button>}
      </header>

      <div className="desk__news plank">
        <div className="turn-banner" role="status" data-testid="turn-banner">
          {stage !== null ? <ItemIcon id={stage.use.id} /> : over ? null : <PieceTile mark={markOf(game.player)} className={`turn-banner__mark${aiPending ? ' turn-banner__mark--thinking' : ''}`} />}
          <span data-testid="turn-status">{status}</span>
        </div>
      </div>
      <FoeHand hand={state.hands[foe]} name={rivalName} />

      <section
        ref={screen}
        tabIndex={-1}
        data-screen
        aria-label={t('skins.board')}
        className={`board-stage battle__board${shake > 0 ? ' board-stage--shake' : ''}`}
        data-notebook={useSheet()}
        data-aiming={picking === null ? undefined : 'true'}
        data-pick-a={aimed[0]}
        data-pick-b={aimed[1]}
        onClickCapture={aim}
        onAnimationEnd={() => setShake(0)}
      >
        <Sheet>
          <Board
            state={preview ?? game}
            inputMode={picking === null ? inputMode : 'direct'}
            disabled={!myTurn || offer !== null}
            lastMove={picking !== null || stage !== null ? null : snapshot.lastMove}
            hazards={hazardsOf({ seals: [...state.seals, ...lock], blank: null })}
            hintMode={myTurn && offer === null && picking === null ? 'play' : 'none'}
            onPlay={(move) => act({ kind: 'move', move })}
            onSelect={() => onFeedback('select')}
            onInvalidMove={() => (setShake((n) => n + 1), onFeedback('invalid'))}
          />
        </Sheet>
        <FxCanvas burstKey={burst.key} boardIndex={burst.board} color={burst.color} intensity={over ? 'victory' : 'quadrant'} />
      </section>

      <div className="versus__panel" data-testid="versus-panel">
        {aiError !== null ? (
          <div className="battle__error" role="alert" data-testid="ai-error">
            {t('battle.aiError')}
            <button type="button" className="secondary-btn" data-testid="ai-retry" onClick={onRetry}>{t('common.retry')}</button>
          </div>
        ) : offer !== null ? (
          <PowerOffer key={offer.round} cards={offer.cards} held={<HeldCards hand={state.hands[me]} />} undo={undo} onSelect={() => onFeedback('select')} onChoose={(option) => act({ kind: 'choose', option }, 'power')} />
        ) : picking !== null ? (
          <TechniquePicker picking={picking} legal={use === null ? null : preview !== null} onPick={pick} onCancel={() => setPicking(null)} onConfirm={() => use !== null && preview !== null && act({ kind: 'use', use }, 'power')} />
        ) : (
          <>
            <PowerHand state={state} me={me} enabled={myTurn} onUse={(id) => setPicking({ id, boards: [] })} />
            <nav className="game-actions">
              {undo}
              <button type="button" className="icon-btn" data-testid="reset-btn" onClick={(e) => (fresh(e) ? undefined : onReset())}><Icon id="reset" />{t('hud.reset')}</button>
            </nav>
          </>
        )}
      </div>
    </section>
  );
}
