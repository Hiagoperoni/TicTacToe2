/** Prévia de um item da loja (SPEC-030 §2.2): o item funcionando, a conta e a diferença que ele faz. */

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import type { BuyCheck, RunState, ShopOffer, TechniqueId } from '@ttt/shared/contracts';
import { Dialog } from '../../a11y/Dialog';
import { stepGain, stepName } from '../../battle/ScoreBreakdown';
import { FOE_SPRITES } from '../../characters/blots';
import { PixelSprite } from '../../characters/PixelSprite';
import { useT } from '../../i18n/use-i18n';
import type { Translate } from '../../i18n/types';
import { ItemIcon, type ItemId } from '../../items/ItemIcon';
import { motionReduced } from '../../platform/motion';
import { battleColors } from '../../skins/campaign-colors';
import { useSkin } from '../../skins/skin-context';
import { cardText } from '../card-text';
import { Gold } from '../Gold';
import { Life } from '../Life';
import { Numbers } from '../Numbers';
import { demoOf, type Gauge, type Measure } from './demos';
import { filmOf, isMine, outcomeOf, type Outcome, type Shot } from './film';
import { Stage } from './Stage';

const HEARTS = 5;
/** Descanso no último quadro, antes de recomeçar. */
const REST_MS = 1_600;

function valueText(t: Translate, measure: Measure, n: number): string {
  switch (measure) {
    case 'damage': return t('battle.damage', { n });
    case 'life': return t('run.life', { n });
    case 'gold': return t('battle.gold', { n });
    case 'velha': return `${t('battle.velha')}: ${n}`;
    case 'strike': return t('battle.strike.invert', { n });
    case 'foeLife': return t('run.life', { n });
    case 'slots': return t('preview.slots', { n });
  }
}

/** O que o item mudou, para saltar no tabuleiro: ganho somado ou o valor novo. */
const gainText = (t: Translate, { measure, without, with: now }: Outcome): string => (measure === 'life' || measure === 'gold' ? `+${valueText(t, measure, now - without)}` : valueText(t, measure, now));

function Compare({ outcome, labels, title, on }: { readonly outcome: Outcome; readonly labels: readonly [string, string]; readonly title?: string; /** Qual das duas passadas está no palco. */ readonly on: boolean }) {
  const t = useT();
  const { measure } = outcome;
  return (
    <div className="preview__compare" data-testid={title === undefined ? 'preview-compare' : 'preview-own'}>
      {title === undefined ? null : <p>{title}</p>}
      <dl>
        <div data-live={!on}><dt>{labels[0]}</dt><dd>{valueText(t, measure, outcome.without)}</dd></div>
        <div data-on="true" data-live={on}><dt>{labels[1]}</dt><dd>{valueText(t, measure, outcome.with)}</dd></div>
      </dl>
    </div>
  );
}

/** A conta do golpe, passo a passo; o passo do item acende. */
function Sum({ shot, item }: { readonly shot: Shot; readonly item: ItemId }) {
  const t = useT();
  const { frame } = shot;
  if (frame === null) return <p className="preview__sum" />;
  const now = frame.hit.steps[frame.shown - 1]!;
  const mine = isMine(now, item) && !frame.landed;
  return (
    <p className="preview__sum" data-mine={mine} data-landed={frame.landed}>
      <b key={frame.shown} dir="ltr">{now.force} × {now.mult}{frame.landed ? ` = ${frame.hit.damage}` : ''}</b>
      <span>{stepName(t, now, frame.hit)} <bdi dir="ltr">{stepGain(t, frame.hit, frame.shown - 1)}</bdi></span>
    </p>
  );
}

const GAUGE_OF: Partial<Record<Measure, Gauge>> = { gold: 'gold', life: 'life', velha: 'velha', strike: 'strike', slots: 'slots' };

/** O medidor que o item lê ou muda, aceso ao lado da vida do inimigo. */
function Meter({ gauge, shot: { battle, gold }, technique }: { readonly gauge: Gauge; readonly shot: Shot; readonly technique?: TechniqueId | undefined }) {
  const t = useT();
  switch (gauge) {
    case 'gold': return <Gold key={gold} value={gold} testId="preview-gold" />;
    case 'life': return <Life now={battle.playerLife} max={HEARTS} />;
    case 'velha': return <span>{t('battle.velha')}: <b>{battle.velha}</b></span>;
    case 'strike': return <span>{t('battle.strike.invert', { n: battle.strikeIn })}</span>;
    case 'chain': return <span>{t('battle.chainNow', { n: battle.chain })}</span>;
    case 'slots': return <span className="preview__slot" data-free={battle.relics.some((r) => r.finish === 'vegetal')}><ItemIcon id={battle.relics[0]!.id} finish={battle.relics[0]!.finish} /></span>;
    case 'uses': return technique === undefined ? null : <span className="preview__uses"><ItemIcon id={technique} />×<b>{battle.techniques[technique].uses}</b></span>;
    case 'blocks': return <span>{t('relic.matamoscas.now', { n: battle.relics.find((r) => r.id === 'matamoscas')?.stack ?? 0 })}</span>;
  }
}

function Score({ shot, gauge, technique }: { readonly shot: Shot; readonly gauge: Gauge | undefined; readonly technique?: TechniqueId | undefined }) {
  const { battle, dealt } = shot;
  const full = battle.config.bossLife;
  const left = battle.status === 'won' && dealt === 0 ? 0 : Math.max(0, full - dealt);
  return (
    <div className="preview__score">
      <PixelSprite sprite={FOE_SPRITES.minion.aprendiz} pose={shot.frame?.landed === true ? 'hit' : 'idle'} className="preview__foe" />
      <span dir="ltr" className="boss__bar"><span className="boss__ghost" style={{ transform: `scaleX(${left / full})` }} /><span className="boss__fill" style={{ transform: `scaleX(${left / full})` }} /><b>{left}</b></span>
      {gauge === undefined || (gauge === 'blocks' && !shot.on) ? null : <span className="preview__meter" data-on={shot.on}><Meter gauge={gauge} shot={shot} technique={technique} /></span>}
    </div>
  );
}

export interface PreviewProps {
  readonly offer: ShopOffer;
  readonly run: RunState;
  readonly check: BuyCheck | 'full';
  readonly onBuy: () => void;
  readonly onClose: () => void;
}

export function Preview({ offer: { card, price }, run, check, onBuy, onClose }: PreviewProps) {
  const t = useT();
  const skin = useSkin();
  const outcome = useMemo(() => outcomeOf(card), [card]);
  const own = useMemo(() => (outcome?.measure !== 'damage' || (run.loadout.relics.length === 0 && Object.values(run.sheets).every((n) => n === 0)) ? null : outcomeOf(card, run)), [card, outcome, run]);
  /** Com poderes na bolsa, o que interessa é a conta com eles; sem nenhum, a do exemplo. */
  const mine = own === null || own.with === outcome?.with ? null : own;
  const film = useMemo(() => filmOf(card, mine === null ? null : run), [card, mine]);
  const [playing, setPlaying] = useState(() => !motionReduced());
  // Com movimento reduzido, abre parado no resultado.
  const [at, setAt] = useState(() => ({ shot: motionReduced() ? film.length - 1 : 0, take: 0 }));
  const shot = film[at.shot]!;
  const end = at.shot === film.length - 1;

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => setAt(({ shot: i, take }) => (i === film.length - 1 ? { shot: 0, take: take + 1 } : { shot: i + 1, take })), shot.ms + (end ? REST_MS : 0));
    return () => clearTimeout(timer);
  }, [playing, at, film]);

  const { name, text } = cardText(t, card);
  const better = card.kind === 'upgrade' || (card.kind === 'sheet' && card.to > 1);
  const labels = better ? ([t('preview.now'), t('preview.next')] as const) : ([t('preview.without'), t('preview.with')] as const);
  const item: ItemId = card.kind === 'heal' ? 'heal' : card.id;
  const demo = useMemo(() => demoOf(card), [card]);
  const gauge = demo.gauge ?? (demo.measure === null ? undefined : GAUGE_OF[demo.measure]);
  const step = shot.frame === null || shot.frame.landed ? null : shot.frame.hit.steps[shot.frame.shown - 1]!;
  /** O item sai da bolsa e age: no passo da conta que é dele ou, se ele não entra na conta, no resultado. */
  const gain = !shot.on ? null : step !== null && isMine(step, item) ? stepGain(t, shot.frame!.hit, shot.frame!.shown - 1) : shot.done && outcome?.measure !== 'damage' ? (outcome === null ? '' : gainText(t, outcome)) : null;
  // A técnica é escolhida antes da peça: aparece no alvo e age em seguida.
  const choosing = card.kind === 'technique' && shot.on && !shot.done && shot.aim === null && shot.last === null && shot.scene === null && shot.frame === null;
  const pop = choosing ? { board: demo.clue?.boards?.[0] ?? null, children: <ItemIcon id={item} /> } : gain === null ? null : { board: shot.frame?.hit.board ?? (outcome === null ? (demo.clue?.boards?.[0] ?? null) : null), children: <><ItemIcon id={item} />{gain === '' ? null : <b>{gain}</b>}</> };
  const facts: ReactNode = mine !== null ? <Compare outcome={mine} labels={labels} title={t('preview.own')} on={shot.on} /> : outcome !== null ? <Compare outcome={outcome} labels={labels} on={shot.on} /> : card.kind === 'technique' && (card.id === 'shuffle' || card.id === 'lock' || card.id === 'tear') ? <p className="preview__fact">{t(`preview.result.${card.id}`)}</p> : null;
  return (
    <Dialog labelledBy="preview-title" testId="preview" className="training-layer" onClose={onClose}>
      <div className="lesson training preview" style={battleColors(skin, run.ink, 'aprendiz', 'minion')}>
        <header className="lesson__top">
          <ItemIcon id={item} />
          <h2 id="preview-title">{name}</h2>
          <button type="button" className="secondary-btn" data-testid="preview-toggle" onClick={() => setPlaying(!playing)}>{t(playing ? 'preview.pause' : 'preview.play')}</button>
        </header>
        <div className="preview__show">
          <div aria-hidden="true"><Score shot={shot} gauge={gauge} technique={demo.technique} /></div>
          <Stage shot={shot} take={at.take} clue={demo.clue} pop={pop}>
            <span className="preview__pass" data-on={shot.on}>{shot.on ? <ItemIcon id={item} /> : null}{labels[shot.on ? 1 : 0]}</span>
          </Stage>
          <div aria-hidden="true"><Sum shot={shot} item={item} /></div>
        </div>
        <div className="preview__say">
          <p className="lesson__text"><Numbers text={text} /></p>
          {facts}
          {check === 'ok' ? <p className="preview__left">{t('preview.left')} <Gold value={run.gold - price} testId="preview-left" /></p> : null}
          <footer className="lesson__foot">
            <button type="button" className="text-btn" data-testid="preview-close" autoFocus onClick={onClose}>{t('common.close')}</button>
            <button type="button" className="primary-btn" data-testid="preview-buy" disabled={check !== 'ok'} onClick={onBuy}>
              {check === 'ok' ? t('shop.buy', { price }) : t(`shop.why.${check === 'slots' && card.kind === 'technique' ? 'limit' : check}`, { n: price - run.gold })}
            </button>
          </footer>
        </div>
      </div>
    </Dialog>
  );
}
