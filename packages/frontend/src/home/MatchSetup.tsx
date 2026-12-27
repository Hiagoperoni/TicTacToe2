/** Página do modo escolhido: opções da partida clássica, do online ou dos puzzles. */

import type { ReactNode } from 'react';
import type { Difficulty } from '@ttt/shared/ai/difficulty';
import { TIME_CONTROL_IDS, type RuleSet, type TimeControlId } from '@ttt/shared/contracts';
import type { Player } from '@ttt/shared/domain';
import { useT } from '../i18n/use-i18n';
import { TIME_CONTROL_PACE, timeControlLabel } from '../online/time-control-label';
import { RIVAL_OF } from './rivals';
import type { HomeMode } from '../screens/HomeScreen';

const DIFFICULTIES: readonly Difficulty[] = ['iniciante', 'casual', 'competitivo', 'mestre'];

interface Option<Value> {
  readonly value: Value;
  readonly testId: string;
  readonly text: string;
  readonly detail?: string;
  readonly label?: string;
}

interface ChoiceProps<Value> {
  readonly label: string;
  readonly groupLabel?: string;
  readonly options: readonly Option<Value>[];
  readonly value: Value;
  readonly onChange: (value: Value) => void;
}

function Choice<Value extends string | number>({ label, groupLabel = label, options, value, onChange }: ChoiceProps<Value>) {
  return (
    <div>
      <div className="home__field-label">{label}</div>
      <div className="segmented" role="group" aria-label={groupLabel}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            className={`segmented__item${option.detail === undefined ? '' : ' segmented__item--stacked'}`}
            data-testid={option.testId}
            aria-pressed={value === option.value}
            aria-label={option.label}
            onClick={() => onChange(option.value)}
          >
            <span>{option.text}</span>
            {option.detail === undefined ? null : <small>{option.detail}</small>}
          </button>
        ))}
      </div>
    </div>
  );
}

export interface MatchSetupProps {
  readonly mode: HomeMode;
  readonly timeControl: TimeControlId;
  readonly onTimeControlChange: (tc: TimeControlId) => void;
  readonly onQuickMatch: () => void;
  readonly onInvite: () => void;
  /** Cartão da ranqueada (SPEC-034). */
  readonly ranked?: ReactNode;
  readonly difficulty: Difficulty;
  readonly humanPlayer: Player;
  readonly onModeChange: (mode: HomeMode) => void;
  readonly onDifficultyChange: (difficulty: Difficulty) => void;
  readonly onHumanPlayerChange: (player: Player) => void;
  /** Regra da partida contra a IA (SPEC-032). */
  readonly rules?: RuleSet;
  readonly onRulesChange?: (rules: RuleSet) => void;
  readonly onStart: () => void;
  /** Convite ao treino da regra, para quem nunca o fez. */
  readonly onTrain?: () => void;
  readonly puzzles?: ReactNode;
}

export function MatchSetup(props: MatchSetupProps) {
  const t = useT();
  const { mode } = props;
  if (mode === 'puzzles') return <>{props.puzzles}</>;
  if (mode === 'online') {
    return (
      <>
        {props.ranked}
        <Choice
          label={t('online.pace')}
          options={TIME_CONTROL_IDS.map((id) => ({ value: id, testId: `tc-${id}`, text: t(`online.${id}`), detail: TIME_CONTROL_PACE[id], label: timeControlLabel(t, id) }))}
          value={props.timeControl}
          onChange={props.onTimeControlChange}
        />
        <button type="button" className="primary-btn" data-testid="online-quick" onClick={props.onQuickMatch}>{t('online.quick')}</button>
        <button type="button" className="secondary-btn" data-testid="online-invite" onClick={props.onInvite}>{t('online.invite')}</button>
      </>
    );
  }
  return (
    <>
      <p className="setup__hint">{mode === 'vs-ai' && props.rules === 'powers' ? t('home.powersHint') : t('home.subtitle')}</p>
      <Choice<HomeMode>
        label={t('home.mode')}
        options={[{ value: 'vs-ai', testId: 'mode-vs-ai', text: t('home.vsAi') }, { value: 'local-2p', testId: 'mode-local-2p', text: t('home.local2p') }]}
        value={mode}
        onChange={props.onModeChange}
      />
      {mode === 'vs-ai' ? (
        <>
          {props.onRulesChange === undefined ? null : (
            <Choice<RuleSet>
              label={t('home.rules')}
              options={[{ value: 'classic', testId: 'rules-classic', text: t('home.rulesNormal') }, { value: 'powers', testId: 'rules-powers', text: t('home.rulesPowers') }]}
              value={props.rules ?? 'classic'}
              onChange={props.onRulesChange}
            />
          )}
          <Choice
            label={t('home.difficulty')}
            options={DIFFICULTIES.map((id) => ({ value: id, testId: `diff-${id}`, text: t(`difficulty.${id}`), detail: t(`enemy.${RIVAL_OF[id]}.name`) }))}
            value={props.difficulty}
            onChange={props.onDifficultyChange}
          />
          <Choice<Player>
            label={t('home.side')}
            groupLabel={t('home.sideChoice')}
            options={[{ value: 1, testId: 'side-x', text: t('home.sideX') }, { value: 2, testId: 'side-o', text: t('home.sideO') }]}
            value={props.humanPlayer}
            onChange={props.onHumanPlayerChange}
          />
        </>
      ) : null}
      <button type="button" className="primary-btn" data-testid="start-game" onClick={props.onStart}>{t('home.start')}</button>
      {props.onTrain === undefined ? null : <button type="button" className="text-btn setup__train" data-testid="setup-train" onClick={props.onTrain}>{t('lesson.route.replay')}</button>}
    </>
  );
}
