/** Página da ranqueada (SPEC-034 §4): seu elo, quanto vale a próxima, como subir e a escada dos elos. */

import type { ReactNode } from 'react';
import type { RankedProfile, RuleSet } from '@ttt/shared/contracts';
import { RANKED_CONFIG, TIER_FLOOR, atRisk, dropLine, gamesOf, placementLeft, rankInfo, shownPoints, stakes, tierOf } from '@ttt/shared/ranked';
import { useScreenFocus } from '../a11y/focus';
import { useEscape } from '../a11y/use-escape';
import { PixelSprite } from '../characters/PixelSprite';
import { useT } from '../i18n/use-i18n';
import { timeControlLabel } from '../online/time-control-label';
import { AtticScene } from '../pixel/AtticScene';
import { TIER_ART } from './badges';
import { RankBadge, TIERS, rankName } from './RankBadge';
import { today } from './ranked-storage';

export interface RankedScreenProps {
  readonly profiles: Readonly<Record<RuleSet, RankedProfile>>;
  readonly rules: RuleSet;
  readonly onRules: (rules: RuleSet) => void;
  /** `null`: ainda não dá para jogar valendo pontos. */
  readonly onPlay: (() => void) | null;
  readonly onBack: () => void;
}

/** Ganho com sinal, sempre à esquerda do número, também nas línguas da direita para a esquerda. */
export const Signed = ({ n }: { readonly n: number }) => <bdi dir="ltr">{n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0'}</bdi>;
const RULES: readonly RuleSet[] = ['classic', 'powers'];

/** Quanto do caminho até a próxima linha já foi andado, de 0 a 100. */
export function progressOf(profile: RankedProfile): number {
  if (profile.rank === null) return (100 * Math.min(gamesOf(profile), RANKED_CONFIG.placement)) / RANKED_CONFIG.placement;
  const { floor, next } = rankInfo(profile.rank);
  if (next === null) return 100;
  return Math.min(100, Math.max(0, ((shownPoints(profile) - floor) * 100) / (next - floor)));
}

function Standing({ profile }: { readonly profile: RankedProfile }) {
  const t = useT();
  const points = shownPoints(profile);
  const left = placementLeft(profile);
  const next = profile.rank === null ? null : rankInfo(profile.rank).next;
  const progress = progressOf(profile);
  const text = profile.rank === null ? t('ranked.placement', { n: Math.min(gamesOf(profile), RANKED_CONFIG.placement), total: RANKED_CONFIG.placement }) : next === null ? t('ranked.top') : t('ranked.toNext', { n: Math.max(1, next - points), rank: rankName(t, profile.rank + 1) });
  const drop = profile.rank === null ? null : dropLine(profile.rank);
  return (
    <section className="ranked__standing" aria-label={t('ranked.yours')} data-testid="ranked-standing">
      <RankBadge rank={profile.rank} size="large" decorative />
      <div className="ranked__now">
        <h3 data-testid="ranked-name">{rankName(t, profile.rank)}</h3>
        {/* Na classificação o número ainda pula muito: mostrá-lo enganaria. */}
        {left > 0 ? null : <p className="ranked__points" data-testid="ranked-points">{t('ranked.points', { n: points })}</p>}
        <div className="ranked__bar" role="progressbar" aria-label={text} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)}><span style={{ width: `${progress}%` }} /></div>
        <p data-testid="ranked-next">{text}</p>
        {profile.shield > 0 ? <p data-testid="ranked-shield">{t('ranked.shield', { n: profile.shield })}</p> : atRisk(profile) ? <p data-testid="ranked-risk">{t('ranked.atRisk')}</p> : drop === null ? null : <p data-testid="ranked-drop">{t('ranked.dropAt', { n: drop })}</p>}
      </div>
    </section>
  );
}

const Fact = ({ label, children, testId }: { readonly label: string; readonly children: ReactNode; readonly testId: string }) => (
  <div className="result-stat"><span className="result-stat__val" data-testid={testId}>{children}</span><span className="result-stat__lbl">{label}</span></div>
);

export function RankedScreen({ profiles, rules, onRules, onPlay, onBack }: RankedScreenProps) {
  const t = useT();
  const screen = useScreenFocus<HTMLElement>();
  const profile = profiles[rules];
  const { win, loss } = stakes(profile, today());
  const mine = profile.rank === null ? null : tierOf(profile.rank);
  useEscape(screen, onBack);

  return (
    <section ref={screen} tabIndex={-1} data-screen className="ranked px-ui" data-testid="ranked-screen" aria-label={t('ranked.title')}>
      <AtticScene />
      <div className="notebook ranked__book">
        <div className="notebook__page ranked__page">
          <header className="setup__head">
            <button type="button" className="menu-item menu-item--quiet" data-testid="ranked-back" onClick={onBack}><span className="back-arrow" aria-hidden="true">‹</span> {t('common.back')}</button>
            <h2>{t('ranked.title')}</h2>
          </header>
          <div className="segmented" role="group" aria-label={t('home.rules')}>
            {RULES.map((id) => (
              <button key={id} type="button" className="segmented__item" data-testid={`ranked-${id}`} aria-pressed={rules === id} onClick={() => onRules(id)}>{t(id === 'classic' ? 'home.rulesNormal' : 'home.rulesPowers')}</button>
            ))}
          </div>
          <Standing key={rules} profile={profile} />
          <div className="result-summary ranked__facts">
            <Fact label={t('ranked.record')} testId="ranked-record">{profile.wins}–{profile.losses}–{profile.draws}</Fact>
            <Fact label={t('ranked.best')} testId="ranked-best">{profile.best === null ? '–' : rankName(t, profile.best)}</Fact>
            {/* Na classificação o ajuste é grande e provisório: o número só assustaria. */}
            {profile.rank === null ? null : <Fact label={t('ranked.stakes')} testId="ranked-stakes"><span className="ranked__up"><Signed n={win} /></span> / <span className="ranked__down"><Signed n={loss} /></span></Fact>}
          </div>
          <button type="button" className="primary-btn" data-testid="ranked-play" aria-disabled={onPlay === null} aria-describedby={onPlay === null ? 'ranked-closed' : undefined} onClick={() => onPlay?.()}>{t('ranked.play')}<small>{timeControlLabel(t, 'blitz')}</small></button>
          {onPlay === null ? <p id="ranked-closed" className="ranked__closed" data-testid="ranked-closed">{t('ranked.closed')}</p> : null}
          {profile.recent.length === 0 ? null : (
            <section>
              <h3>{t('ranked.recent')}</h3>
              <ol className="ranked__recent" data-testid="ranked-recent">
                {profile.recent.map((r, i) => (
                  <li key={`${profile.wins + profile.losses + profile.draws}-${i}`} data-outcome={r.outcome}><span>{t(`ranked.outcome.${r.outcome}`)}</span>{/* Na classificação, a soma entregaria os pontos escondidos. */}{profile.rank === null ? null : <b> <Signed n={r.delta} /></b>}</li>
                ))}
              </ol>
            </section>
          )}
        </div>

        <div className="notebook__page ranked__page">
          <section>
            <h3>{t('ranked.how')}</h3>
            <ul className="ranked__how" data-testid="ranked-how">
              <li>{t('ranked.how.place', { n: RANKED_CONFIG.placement })}</li>
              <li>{t('ranked.how.win')}</li>
              <li>{t('ranked.how.bot', { rank: t(`ranked.tier.${RANKED_CONFIG.botTop}`) })}</li>
              <li>{t('ranked.how.size', { low: 10 })}</li>
              <li>{t('ranked.how.up', { n: RANKED_CONFIG.division })}</li>
              <li>{t('ranked.how.down', { n: RANKED_CONFIG.slack })}</li>
              <li>{t('ranked.how.shield', { n: RANKED_CONFIG.shield })}</li>
              <li>{t('ranked.how.idle')}</li>
            </ul>
          </section>
          <section>
            <h3>{t('ranked.ladder')}</h3>
            <ol className="ranked__ladder" data-testid="ranked-ladder" reversed>
              {[...TIERS].reverse().map((tier) => {
                const top = TIERS[TIERS.indexOf(tier) + 1];
                const range = top === undefined ? t('ranked.from', { n: TIER_FLOOR[tier] }) : tier === 'paper' ? t('ranked.upTo', { n: TIER_FLOOR[top] - 1 }) : t('ranked.range', { a: TIER_FLOOR[tier], b: TIER_FLOOR[top] - 1 });
                return (
                  <li key={tier} data-tier={tier} aria-current={mine === tier ? 'true' : undefined}>
                    <PixelSprite sprite={TIER_ART[tier]} pose="item" />
                    <strong>{t(`ranked.tier.${tier}`)}</strong>
                    <span>{range}</span>
                    {mine === tier ? <em>{t('ranked.here')}</em> : null}
                  </li>
                );
              })}
            </ol>
          </section>
        </div>
      </div>
    </section>
  );
}
