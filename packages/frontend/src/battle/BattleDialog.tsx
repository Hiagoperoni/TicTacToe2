/** Pausas da luta (SPEC-014 I14): troca de tabuleiro e fim, com a conta do último golpe. */

import type { BattleEvent, ScoredHit } from '@ttt/shared/contracts';
import { BATTLE_COPY as B } from '../copy/battle';
import { ScoreBreakdown } from './ScoreBreakdown';
import type { BattleSession } from './use-battle';

export const hitsIn = (events: readonly BattleEvent[]): ScoredHit[] => events.flatMap((e) => (e.type === 'bossHit' ? [e.hit] : []));

export function bossNews(events: readonly BattleEvent[]): string[] {
  return events.flatMap((e) => {
    if (e.type === 'strike') return [e.board === null ? B.events.missed : B.events.struck(e.board)];
    if (e.type === 'playerHit') return [B.events[e.cause](e.amount)];
    return [];
  });
}

export interface BattleDialogProps {
  readonly session: BattleSession;
  readonly onAgain: () => void;
  readonly onChange: () => void;
}

export function BattleDialog({ session, onAgain, onChange }: BattleDialogProps) {
  const { battle, interlude, stats } = session;
  const over = battle.status !== 'fighting';
  if (!over && !interlude) return null;

  // Os eventos do motor são os da ação que encerrou o tabuleiro ou a luta.
  const hits = hitsIn(battle.events);
  const news = bossNews(battle.events);
  const [before, now] = [battle.config.phases[battle.boardNumber - 2], battle.config.phases[battle.boardNumber - 1]!];
  const title = !over ? B.interlude.title(battle.boardNumber) : battle.status === 'won' ? B.end.won : B.end.lost;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="battle-dialog-title" data-testid={over ? 'battle-end' : 'interlude'}>
      <div className={`modal-card battle-dialog battle-dialog--${battle.status}`}>
        <h2 id="battle-dialog-title" className="modal-card__title">{title}</h2>
        {hits.length > 0 ? <ScoreBreakdown hits={hits} /> : null}
        {news.map((text) => (
          <p key={text} className="battle-dialog__bad">{text}</p>
        ))}
        {over ? (
          <>
            {battle.status === 'lost' ? <p>{B.end.reason(battle.lossReason, battle.bossLife)}</p> : null}
            <div className="result-summary">
              {([['moves', stats.moves], ['damage', stats.damage], ['best', stats.best]] as const).map(([key, value]) => (
                <div key={key} className="result-stat">
                  <span className="result-stat__val">{value}</span>
                  <span className="result-stat__lbl">{B.end[key]}</span>
                </div>
              ))}
            </div>
            <div className="modal-card__actions">
              <button type="button" className="secondary-btn" data-testid="battle-change" onClick={onChange}>{B.end.change}</button>
              <button type="button" className="primary-btn" data-testid="battle-again" autoFocus onClick={onAgain}>{B.end.again}</button>
            </div>
          </>
        ) : (
          <>
            <p>{B.interlude.text} {before !== undefined && before.strikeEvery !== now.strikeEvery ? B.interlude.faster(now.strikeEvery) : B.interlude.same}</p>
            <button type="button" className="primary-btn" data-testid="interlude-go" autoFocus onClick={session.resume}>{B.interlude.go}</button>
          </>
        )}
      </div>
    </div>
  );
}
