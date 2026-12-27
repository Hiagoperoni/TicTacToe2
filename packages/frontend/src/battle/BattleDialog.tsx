/** Pausas da luta (SPEC-014 I14): troca de tabuleiro e fim, com a conta do último golpe. */

import type { ReactNode } from 'react';
import type { BattleEvent, StrikeKind } from '@ttt/shared/contracts';
import { quadrantName } from '../i18n/names';
import type { Translate } from '../i18n/types';
import { Dialog } from '../a11y/Dialog';
import { useT } from '../i18n/use-i18n';
import { ScoreBreakdown } from './ScoreBreakdown';
import { hitsIn } from './sequence';
import type { BattleSession } from './use-battle';

export function bossNews(t: Translate, events: readonly BattleEvent[], enemy: string): string[] {
  return events.flatMap((e) => {
    if (e.type === 'strike') {
      if (e.kind === 'rush') return [t('battle.struck.rush', { enemy })];
      if (e.use === null) return [t(e.open === true ? 'battle.missedOpen' : 'battle.missed', { enemy })];
      if (e.use.id === 'swap') return [t('battle.struck.swap', { enemy, a: quadrantName(t, e.use.a), b: quadrantName(t, e.use.b) })];
      if (e.use.id === 'tear' || e.use.id === 'detour') return []; // só o jogador usa
      return [t(`battle.struck.${e.use.id}`, { enemy, quadrant: 'board' in e.use ? quadrantName(t, e.use.board) : '', n: e.use.id === 'redo' ? e.use.amount : 0 })];
    }
    if (e.type === 'goldStolen') return [t('battle.stolen', { enemy, n: e.amount })];
    if (e.type === 'playerHit') return [t(`battle.hurt.${e.cause}`, { n: e.amount })];
    return [];
  });
}

/** Os outros golpes dividem uma frase: o nome do golpe já está no aviso do placar. */
const fasterKey = (kind: StrikeKind) => (kind === 'rotate' || kind === 'invert' || kind === 'rush' || kind === 'echo' ? (`interlude.faster.${kind}` as const) : 'interlude.faster.any');

export interface BattleDialogProps {
  readonly session: BattleSession;
  readonly enemy: string;
  /** O que vem depois da luta: renda, próxima tela. */
  readonly result: ReactNode;
  /** Final da história: toma o lugar da conta até ser lido. */
  readonly epilogue?: ReactNode;
}

export function BattleDialog({ session, enemy, result, epilogue }: BattleDialogProps) {
  const t = useT();
  const { battle, interlude, stats } = session;
  const over = battle.status !== 'fighting';
  // A conta termina de tocar antes de qualquer pausa cobrir o tabuleiro.
  if (session.playing || (!over && !interlude)) return null;

  if (battle.status === 'won' && epilogue) {
    return <Dialog key="epilogue" labelledBy="battle-dialog-title" testId="battle-end"><div className="modal-card battle-dialog battle-dialog--won">{epilogue}</div></Dialog>;
  }

  // Os eventos do motor são os da ação que encerrou o tabuleiro ou a luta.
  const hits = hitsIn(battle.events);
  const news = bossNews(t, battle.events, enemy);
  const [before, now] = [battle.config.phases[battle.boardNumber - 2], battle.config.phases[battle.boardNumber - 1]!];
  const title = !over ? t('interlude.title', { n: battle.boardNumber }) : battle.status === 'won' ? t('end.won', { enemy }) : t('end.lost');

  return (
    <Dialog key={over ? 'end' : 'interlude'} labelledBy="battle-dialog-title" testId={over ? 'battle-end' : 'interlude'}>
      <div className={`modal-card battle-dialog battle-dialog--${battle.status}`}>
        <h2 id="battle-dialog-title" className="modal-card__title">{title}</h2>
        {/* Na vitória a conta acabou de passar na tela: vem logo o que o chefe tem a dizer. */}
        {hits.length > 0 && battle.status !== 'won' ? <ScoreBreakdown hits={hits} /> : null}
        {news.map((text) => (
          <p key={text} className="battle-dialog__bad">{text}</p>
        ))}
        {over ? (
          <>
            {battle.status === 'lost' ? <p>{t(`end.reason.${battle.lossReason ?? 'life'}`, { n: battle.bossLife })}</p> : null}
            <div className="result-summary">
              {([['common.moves', stats.moves], ['end.damage', stats.damage], ['end.best', stats.best]] as const).map(([key, value]) => (
                <div key={key} className="result-stat">
                  <span className="result-stat__val">{value}</span>
                  <span className="result-stat__lbl">{t(key)}</span>
                </div>
              ))}
            </div>
            {result}
          </>
        ) : (
          <>
            <p>{t('interlude.text', { enemy })} {before !== undefined && before.strikeEvery !== now.strikeEvery && now.strike !== 'none' ? t(fasterKey(now.strike), { n: now.strikeEvery }) : t('interlude.same')}</p>
            <button type="button" className="primary-btn" data-testid="interlude-go" autoFocus onClick={session.resume}>{t('interlude.go')}</button>
          </>
        )}
      </div>
    </Dialog>
  );
}
