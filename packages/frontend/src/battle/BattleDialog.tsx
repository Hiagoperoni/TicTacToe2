/** Pausas da luta (SPEC-014 I14): troca de tabuleiro e fim, com a conta do último golpe. */

import type { ReactNode } from 'react';
import type { BattleEvent } from '@ttt/shared/contracts';
import { BATTLE_COPY as B } from '../copy/battle';
import { ScoreBreakdown } from './ScoreBreakdown';
import { hitsIn } from './sequence';
import type { BattleSession } from './use-battle';

export function bossNews(events: readonly BattleEvent[], enemy: string): string[] {
  return events.flatMap((e) => {
    if (e.type === 'strike') return [e.board === null ? B.events.missed(enemy) : B.events.struck(enemy, e.kind, e.board)];
    if (e.type === 'playerHit') return [B.events[e.cause](e.amount)];
    return [];
  });
}

export interface BattleDialogProps {
  readonly session: BattleSession;
  readonly enemy: string;
  /** O que vem depois da luta: renda, próxima tela. */
  readonly result: ReactNode;
}

export function BattleDialog({ session, enemy, result }: BattleDialogProps) {
  const { battle, interlude, stats } = session;
  const over = battle.status !== 'fighting';
  // A conta termina de tocar antes de qualquer pausa cobrir o tabuleiro.
  if (session.frame !== null || (!over && !interlude)) return null;

  // Os eventos do motor são os da ação que encerrou o tabuleiro ou a luta.
  const hits = hitsIn(battle.events);
  const news = bossNews(battle.events, enemy);
  const [before, now] = [battle.config.phases[battle.boardNumber - 2], battle.config.phases[battle.boardNumber - 1]!];
  const title = !over ? B.interlude.title(battle.boardNumber) : battle.status === 'won' ? B.end.won(enemy) : B.end.lost;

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
            {result}
          </>
        ) : (
          <>
            <p>{B.interlude.text(enemy)} {before !== undefined && before.strikeEvery !== now.strikeEvery ? B.interlude.faster(now.strike, now.strikeEvery) : B.interlude.same}</p>
            <button type="button" className="primary-btn" data-testid="interlude-go" autoFocus onClick={session.resume}>{B.interlude.go}</button>
          </>
        )}
      </div>
    </div>
  );
}
