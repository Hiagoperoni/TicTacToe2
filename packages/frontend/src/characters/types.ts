/** Contrato dos desenhos em pixel art (SPEC-017 §3.3). */

export type HeroPose = 'calm' | 'happy' | 'hurt' | 'clever' | 'alert';
export type EnemyPose = 'idle' | 'hit' | 'cast';

/** Quadrado: 24×24 nos personagens, 16×16 nos itens; cada caractere é uma cor da paleta, '.' é vazio. */
export interface Sprite<Pose extends string> {
  readonly palette: Readonly<Record<string, string>>; // caractere → token CSS
  readonly poses: Readonly<Record<Pose, readonly string[]>>;
}
