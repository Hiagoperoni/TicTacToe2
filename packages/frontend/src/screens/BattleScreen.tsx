/**
 * Tela da luta (SPEC-014 A3): chefe em cima, tabuleiro no meio, você embaixo. O painel
 * tem altura fixa para o tabuleiro não mudar de tamanho quando a mensagem muda.
 */

import { useEffect, useState, type MouseEvent } from 'react';
import { battleEngine } from '@ttt/shared/battle';
import type { AiPort, BattleEngine, MobileInputMode, RelicId } from '@ttt/shared/contracts';
import { BattleDialog, bossNews, hitsIn } from '../battle/BattleDialog';
import { BossBar, PlayerBar } from '../battle/BattleHud';
import { ScoreBreakdown } from '../battle/ScoreBreakdown';
import { TechniqueBar, TechniquePicker, pickBoard, techniqueUse, type Picking } from '../battle/TechniqueBar';
import { useBattle } from '../battle/use-battle';
import { BATTLE_COPY as B } from '../copy/battle';
import { Board } from '../ui/board';
import { FxCanvas } from '../ui/fx-canvas';

export type BattleFeedback = 'move' | 'hit' | 'hurt' | 'strike' | 'technique' | 'invalid' | 'won' | 'lost';

export interface BattleScreenProps {
  readonly relics: readonly RelicId[];
  readonly seed: number;
  readonly ai: AiPort;
  readonly inputMode: MobileInputMode;
  readonly onBack: () => void;
  readonly onAgain: () => void;
  readonly onChange: () => void;
  readonly onFeedback?: (event: BattleFeedback) => void;
  readonly engine?: BattleEngine;
  readonly hitPauseMs?: number;
}

export function BattleScreen({ relics, seed, ai, inputMode, onBack, onAgain, onChange, onFeedback, engine = battleEngine, hitPauseMs }: BattleScreenProps) {
  const session = useBattle({ relics, seed, ai, engine, hitPauseMs });
  const { battle, myTurn, mine, boss, step } = session;
  const [picking, setPicking] = useState<Picking | null>(null);

  useEffect(() => {
    if (step === 0) return;
    const has = (type: string) => battle.events.some((e) => e.type === type);
    if (battle.status !== 'fighting') onFeedback?.(battle.status);
    else if (has('playerHit')) onFeedback?.('hurt');
    else if (has('bossHit')) onFeedback?.('hit');
    else if (has('strike')) onFeedback?.('strike');
    else onFeedback?.(has('techniqueUsed') ? 'technique' : 'move');
    // `step` identifica a ação; o resto é lido no momento dela.
  }, [step]);

  const use = picking === null ? null : techniqueUse(picking);
  const preview = use === null ? null : engine.previewTechnique(battle, use);
  const target = engine.strikeTarget(battle);
  const hits = hitsIn(mine);
  const news = bossNews(boss);
  const lastHit = hits[hits.length - 1];

  const pick = (board: number) => setPicking((p) => (p === null ? p : pickBoard(p, board)));
  /** Mirando, qualquer toque no tabuleiro escolhe o quadrante em vez de jogar. */
  const aim = (event: MouseEvent<HTMLElement>) => {
    if (picking === null) return;
    event.stopPropagation();
    const board = (event.target as Element).closest<HTMLElement>('.ttt-quadrant')?.dataset.board;
    if (board !== undefined) pick(Number(board));
  };
  const confirm = () => {
    if (use === null || preview === null) return;
    setPicking(null);
    session.technique(use);
  };

  return (
    <section className="battle" data-testid="battle-screen" aria-label={B.boss}>
      <BossBar battle={battle} target={target} onBack={onBack} />

      <main
        className={`board-stage battle__board${news.length > 0 ? ' board-stage--shake' : ''}`}
        data-testid="battle-board"
        data-strike={picking === null ? (target ?? undefined) : undefined}
        data-soon={battle.strikeIn === 1 ? 'true' : undefined}
        data-aiming={picking === null ? undefined : 'true'}
        data-pick-a={picking?.boards[0]}
        data-pick-b={picking?.boards[1]}
        onClickCapture={aim}
      >
        <Board
          key={battle.boardNumber}
          state={preview ?? battle.game}
          inputMode={picking === null ? inputMode : 'direct'}
          disabled={!myTurn}
          lastMove={picking === null ? session.lastMove : null}
          hintMode={myTurn && picking === null ? 'play' : 'none'}
          onPlay={session.play}
          onInvalidMove={() => onFeedback?.('invalid')}
        />
        <FxCanvas
          burstKey={hits.length > 0 ? step : 0}
          boardIndex={lastHit?.board ?? null}
          color="var(--piece-x)"
          intensity={battle.status === 'won' || lastHit?.kind === 'execution' ? 'victory' : 'quadrant'}
        />
      </main>

      <PlayerBar battle={battle} />

      <div className="battle__panel" data-testid="battle-panel">
        {session.aiError ? (
          <div className="battle__error" role="alert">
            {B.aiError}
            <button type="button" className="secondary-btn" data-testid="ai-retry" onClick={session.retryAi}>{B.retry}</button>
          </div>
        ) : picking !== null ? (
          <TechniquePicker
            picking={picking}
            legal={use === null ? null : preview !== null}
            onPick={pick}
            onConfirm={confirm}
            onCancel={() => setPicking(null)}
          />
        ) : (
          <>
            <div className="battle__news" role="status" data-testid="battle-news">
              {hits.length > 0 ? <ScoreBreakdown key={battle.boardNumber * 1_000 + session.stats.damage} hits={hits} /> : null}
              {news.map((text) => (
                <p key={text} className="battle__bad">{text}</p>
              ))}
              {hits.length === 0 && news.length === 0 ? <p>{myTurn ? B.turn : B.thinking}</p> : null}
            </div>
            <TechniqueBar battle={battle} enabled={myTurn} onChoose={(id) => setPicking({ id, boards: [] })} />
          </>
        )}
      </div>

      <BattleDialog session={session} onAgain={onAgain} onChange={onChange} />
    </section>
  );
}
