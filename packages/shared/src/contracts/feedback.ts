/**
 * Contrato de feedback tátil agnóstico de plataforma (SPEC-005 §1.4).
 */

export type HapticEvent = 'tap' | 'confirm' | 'quadrantWin' | 'victory' | 'error';

export interface HapticsPort {
  readonly trigger: (event: HapticEvent) => void;
}
