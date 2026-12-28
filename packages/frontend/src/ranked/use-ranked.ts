/** Rota da ranqueada (SPEC-034 §4): página aberta, perfis das duas regras e a partida valendo pontos. */

import { useCallback, useRef, useState } from 'react';
import type { RankedChange, RankedOutcome, RankedPort, RankedProfile, RuleSet } from '@ttt/shared/contracts';
import { equalTo, settle } from '@ttt/shared/ranked';
import { deviceRanked, today } from './ranked-storage';

export interface RankedRoute {
  readonly active: boolean;
  readonly open: () => void;
  readonly close: () => void;
  readonly rules: RuleSet;
  readonly setRules: (rules: RuleSet) => void;
  readonly profiles: Readonly<Record<RuleSet, RankedProfile>>;
  /** Cena de pontos à mostra. */
  readonly change: RankedChange | null;
  readonly dismiss: () => void;
  /** Começa a valer: o próximo resultado mexe nos pontos. */
  readonly begin: () => void;
  readonly cancel: () => void;
  /** Partida nova na mesma sessão ranqueada. */
  readonly rearm: () => void;
  /** Quem está do outro lado: contra o bot, os pontos têm teto. */
  readonly faces: (bot: boolean) => void;
  readonly settle: (outcome: RankedOutcome) => void;
  /** Regra da partida ranqueada em andamento. */
  readonly playing: RuleSet | null;
}

export function useRanked(port: RankedPort = deviceRanked): RankedRoute {
  const [active, setActive] = useState(false);
  const [rules, setRules] = useState<RuleSet>('classic');
  const [profiles, setProfiles] = useState(() => ({ classic: port.load('classic'), powers: port.load('powers') }));
  const [change, setChange] = useState<RankedChange | null>(null);
  const [playing, setPlaying] = useState<RuleSet | null>(null);
  /** Uma partida mexe nos pontos uma vez, mesmo que o resultado chegue repetido. */
  const counting = useRef(false);
  const live = useRef<RuleSet | null>(null);
  const bot = useRef(false);

  const arm = useCallback((next: RuleSet | null) => {
    live.current = next;
    counting.current = next !== null;
    setPlaying(next);
  }, []);
  const open = useCallback(() => {
    // Outra aba, ou outra partida, pode ter mexido.
    setProfiles({ classic: port.load('classic'), powers: port.load('powers') });
    setActive(true);
  }, [port]);
  const onOutcome = useCallback((outcome: RankedOutcome) => {
    const of = live.current;
    if (of === null || !counting.current) return;
    counting.current = false;
    const now = port.load(of);
    // Sem servidor não há a força do outro: ele vale como um igual.
    const next = settle(now, { ...equalTo(now), bot: bot.current }, outcome, today());
    port.save(of, next.after);
    setProfiles((all) => ({ ...all, [of]: next.after }));
    setChange(next);
  }, [port]);

  return {
    active, open, rules, setRules, profiles, change, playing,
    close: useCallback(() => setActive(false), []),
    dismiss: useCallback(() => setChange(null), []),
    begin: useCallback(() => (setActive(false), arm(rules)), [arm, rules]),
    cancel: useCallback(() => arm(null), [arm]),
    rearm: useCallback(() => void (counting.current = live.current !== null), []),
    faces: useCallback((is: boolean) => void (bot.current = is), []),
    settle: onOutcome,
  };
}
