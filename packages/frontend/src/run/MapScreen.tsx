/** Mapa da campanha (SPEC-023 §2.7): onde se está, no máximo duas opções e o próximo passo. */

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { STAGE_COUNT, type Branch, type MapView, type RunState } from '@ttt/shared/contracts';
import { BASE_RULES, RISK, RIVALS, pageOf, runEngine as engine } from '@ttt/shared/run';
import { Dialog } from '../a11y/Dialog';
import { useScreenFocus } from '../a11y/focus';
import { useEscape } from '../a11y/use-escape';
import { foeAbout, inkName } from '../i18n/names';
import { useFreshTap } from '../a11y/use-fresh-tap';
import { Coach } from '../lessons/Coach';
import { mapLessons } from '../lessons/lessons';
import { SettingsButton } from '../app/SettingsButton';
import { useT } from '../i18n/use-i18n';
import { motionReduced } from '../platform/motion';
import { AtticScene } from '../pixel/AtticScene';
import { Icon } from '../ui/icons';
import { lifeNow } from './battle-storage';
import { BossCard } from './BossCard';
import { Facts } from './Facts';
import { Gold } from './Gold';
import { Life } from './Life';
import { MapChoiceCard } from './MapChoice';
import { MapPicture } from './MapPicture';
import { factsOf } from './rule-facts';

export interface MapScreenProps {
  readonly run: RunState;
  /** O que o motor deixa ver; nos testes, o mapa de mentira. */
  readonly view?: MapView;
  readonly onBack: () => void;
  readonly onChoose: (choice: Branch) => void;
  /** De volta à luta ou à loja em curso, ou à página seguinte depois da vitória. */
  readonly onResume: () => void;
  /** Larga a run: abandonada, ou encerrada depois da vitória. */
  readonly onClose: () => void;
}

export function MapScreen({ run, view = engine.view(run), onBack, onChoose, onResume, onClose }: MapScreenProps) {
  const t = useT();
  const screen = useScreenFocus<HTMLElement>();
  useEscape(screen, onBack);
  const options = useRef<HTMLDivElement>(null);
  const [sure, setSure] = useState(false);
  /** O segundo toque de um toque duplo não confirma a desistência. */
  const fresh = useFreshTap(sure ? 'sure' : 'ask');
  const [about, setAbout] = useState(false);
  const { choices, boss, stepsToBoss, locked } = view;
  /** Com uma opção só não há o que escolher: ela já vem marcada. */
  const [chosen, setChosen] = useState<number | null>(choices.length === 1 ? 0 : null);
  useEffect(() => setChosen(choices.length === 1 ? 0 : null), [run.place]);

  const detail = useRef<HTMLDivElement>(null);
  // Coluna baixa (celular deitado): a ficha da escolha entra à vista, sem ninguém precisar adivinhar que há mais.
  useEffect(() => {
    if (chosen !== null) detail.current?.scrollIntoView?.({ block: 'nearest', behavior: motionReduced() ? 'auto' : 'smooth' });
  }, [chosen, run.place]);

  const { playerLife } = engine.rules(run);
  const { life, gold } = useMemo(() => lifeNow(run), [run]);
  const page = pageOf(run);
  const turning = run.stage === 'turn';
  const choice = chosen === null ? undefined : choices[chosen];
  const way =
    turning ? t('run.won')
    : boss === null ? t(choices.length === 1 && locked === null ? 'map.next' : 'map.pickIsland')
    : stepsToBoss === null ? t('map.bossDone')
    : stepsToBoss === 0 ? t('map.bossNext')
    : t('map.toBoss', { n: stepsToBoss });
  const go = choice === undefined ? t(boss === null ? 'map.pickIsland' : 'map.pickPath') : choice.kind === 'island' ? t('map.goIsland') : choice.kind === 'shop' ? t('map.goShop') : t('run.fight');
  const [walking, setWalking] = useState(false);
  const take = (i: number) => {
    if (walking) return;
    setSure(false);
    // Dona Ana vai até lá; sem animação ou sem desenho na tela, entra direto.
    if (motionReduced() || (screen.current?.querySelector('.map-picture')?.clientWidth ?? 0) === 0) onChoose(i as Branch);
    else setWalking(true);
  };

  /** Setas andam entre as opções; Enter na que já está marcada segue em frente. */
  const onKeyDown = (event: KeyboardEvent, i: number) => {
    const move = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
    if (move !== undefined) {
      event.preventDefault();
      const next = (i + move + choices.length) % choices.length;
      setChosen(next);
      options.current?.querySelectorAll<HTMLElement>('[role="radio"]')[next]?.focus();
    } else if (event.key === 'Enter' && chosen === i) {
      event.preventDefault();
      take(i);
    }
  };

  const danger = t(choice?.kind === 'island' && choice.payer === 'boss' ? 'map.dangerousBoss' : 'map.dangerousText', { life: Math.round((RISK.dangerous.life - 1) * 100), gold: RISK.dangerous.prize });
  const rival = locked === null ? undefined : RIVALS.find(([, id]) => id === locked)?.[0];

  return (
    <section ref={screen} tabIndex={-1} data-screen className="run-page run-page--map px-ui" data-testid="map" aria-label={t('map.title')}>
      <AtticScene scene="desk" />
      <header className="run-top">
        <button type="button" className="icon-btn icon-btn--square" aria-label={t('common.back')} data-testid="path-back" onClick={onBack}>
          <Icon id="menu" />
        </button>
        <h2 data-testid="map-stage">{page > 0 ? t('run.page', { n: page }) : t('run.step', { stage: run.place.stage + 1, total: STAGE_COUNT })}</h2>
        <Life now={life} max={playerLife} />
        <Gold value={gold} />
        <SettingsButton />
      </header>

      <div className="notebook map-sheet">
        <MapPicture view={view} resting={run.stage === 'fight' || run.stage === 'shop'} chosen={chosen} walking={walking} onArrive={() => { setWalking(false); onChoose(chosen as Branch); }} onPick={setChosen} />
        <p className="map-way" data-testid="map-way">
          <span>{way}</span>
          {boss === null || turning ? null : <button type="button" className="map-about" aria-label={t('map.about', { enemy: t(`enemy.${boss}.name`) })} data-testid="map-about" onClick={() => setAbout(true)}>?</button>}
        </p>
      </div>

      <div className="map-side">
        {turning ? <p className="map-note">{t('run.turnText')}</p> : null}
        {choices.length === 0 ? null : (
          <div ref={options} className="map-choices" role="radiogroup" aria-label={t(choices.length === 1 ? 'map.next' : boss === null ? 'map.pickIsland' : 'map.pickPath')}>
            {choices.map((c, i) => (
              <MapChoiceCard key={i} choice={c} index={i} total={choices.length} chosen={chosen === i} tabbable={chosen === null ? i === 0 : chosen === i} onChoose={() => (walking ? undefined : setChosen(i))} onKeyDown={(e) => onKeyDown(e, i)} />
            ))}
          </div>
        )}
        {locked === null || rival === undefined ? null : <p className="map-note" data-testid="map-locked">{t('map.locked', { enemy: t(`enemy.${locked}.name`), rival: t(`enemy.${rival}.name`) })}</p>}
        <div ref={detail} className="map-detail" aria-live="polite" data-testid="map-detail">
          {choice?.kind === 'island' ? <BossCard boss={choice.boss} life={choice.life} {...(choice.risk === 'dangerous' ? { note: danger } : {})} /> : null}
          {choice?.kind === 'fight' && choice.rank === 'boss' ? <BossCard boss={choice.enemy} /> : null}
          {choice?.kind === 'fight' && choice.rank !== 'boss' ? foeAbout(t, choice.enemy, choice.rank, choice.quirk).map((line) => <p key={line}>{line}</p>) : null}
        </div>
        <details className="map-setup" data-testid="run-setup">
          <summary>{t('run.setup', { notebook: t(`notebook.${run.notebook}.name`), ink: inkName(t, run.ink) })}</summary>
          <Facts facts={factsOf(t, BASE_RULES, engine.rules(run))} />
          <p>{t('run.rule.life')}</p>
          <p>{t('run.rule.restart')}</p>
          {/* Longe de Lutar: desistir não é o caminho de ninguém com pressa. */}
          {turning ? null : (
            <button type="button" className="text-btn" data-testid="path-abandon" onClick={(e) => (!sure ? setSure(true) : fresh(e) ? undefined : onClose())} onBlur={() => setSure(false)}>
              {t(pageOf(run) > 0 ? (sure ? 'run.finishSure' : 'run.finish') : sure ? 'run.abandonSure' : 'run.abandon')}
            </button>
          )}
        </details>
      </div>

      <div className="run-actions map-actions">
        {turning ? (
          <button type="button" className="secondary-btn" data-testid="path-finish" onClick={onClose}>{t('run.finish')}</button>
        ) : null}
        {run.stage === 'map' ? (
          <button type="button" className="primary-btn" data-testid="path-go" disabled={chosen === null} onClick={() => chosen !== null && take(chosen)}>{go}</button>
        ) : (
          <button type="button" className="primary-btn" data-testid="path-go" onClick={onResume}>{t(turning ? 'run.turn' : run.stage === 'shop' ? 'run.shop' : 'map.backFight')}</button>
        )}
      </div>

      {about ? null : <Coach moment={`${run.place.stage}-${run.place.trail.length}`} limit={2} lessons={mapLessons(run, view)} />}
      {about && boss !== null ? (
        <Dialog labelledBy="map-boss-title" testId="map-boss" onClose={() => setAbout(false)}>
          <div className="modal-card">
            <BossCard boss={boss} titleId="map-boss-title" />
            <button type="button" className="primary-btn" autoFocus data-testid="map-boss-close" onClick={() => setAbout(false)}>{t('common.close')}</button>
          </div>
        </Dialog>
      ) : null}
    </section>
  );
}
