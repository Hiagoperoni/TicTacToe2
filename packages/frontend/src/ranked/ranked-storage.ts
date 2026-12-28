/** Perfis da ranqueada neste aparelho (SPEC-034 §2.4). Quando houver servidor, ele passa a ser a fonte. */

import { RankedProfileSchema, type RankedPort, type RankedProfile, type RuleSet } from '@ttt/shared/contracts';
import { NEW_PROFILE } from '@ttt/shared/ranked';
import { deviceStorage } from '../platform/device-storage';

export const RANKED_KEYS: Readonly<Record<RuleSet, string>> = { classic: 'ttt2:ranked:classic:v1', powers: 'ttt2:ranked:powers:v1' };

/** Aparelho que não deixa gravar: vale enquanto a página estiver aberta. */
const unsaved = new Map<RuleSet, RankedProfile>();

export const deviceRanked: RankedPort = {
  load: (rules) => {
    const kept = unsaved.get(rules);
    if (kept !== undefined) return kept;
    try {
      const parsed = RankedProfileSchema.safeParse(JSON.parse(deviceStorage.getItem(RANKED_KEYS[rules]) ?? 'null'));
      return parsed.success ? parsed.data : NEW_PROFILE;
    } catch {
      return NEW_PROFILE;
    }
  },
  save: (rules, profile) => {
    try {
      deviceStorage.setItem(RANKED_KEYS[rules], JSON.stringify(profile));
      unsaved.delete(rules);
    } catch {
      unsaved.set(rules, profile);
    }
  },
};

/** Dias desde 1970, no fuso do aparelho. */
export const today = (now = new Date()): number => Math.floor((now.getTime() - now.getTimezoneOffset() * 60_000) / 86_400_000);
