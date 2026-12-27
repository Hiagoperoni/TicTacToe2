/** Partida com poderes (SPEC-032). A IA (`./ai`) fica fora daqui: só o worker a carrega. */

export { VERSUS_CONFIG, isStrong } from './config';
export { turnOf, versusEngine } from './engine';
export { legalUses } from './uses';
export { buildMatchReplay, matchEnding, parseMatchHash, toMatchHash } from './record';
