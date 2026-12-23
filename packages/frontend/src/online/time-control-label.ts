/** "Blitz 2+2": nome traduzido e ritmo (minutos + incremento em segundos). */

import type { TimeControlId } from '@ttt/shared/contracts';
import type { Translate } from '../i18n/types';

export const TIME_CONTROL_PACE: Readonly<Record<TimeControlId, string>> = { bullet: '1+1', blitz: '2+2', rapid: '3+3', competitive: '5+5' };

export const timeControlLabel = (t: Translate, id: TimeControlId): string => `${t(`online.${id}`)} ${TIME_CONTROL_PACE[id]}`;
