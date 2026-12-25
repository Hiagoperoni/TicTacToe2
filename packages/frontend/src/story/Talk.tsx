/** Conversa em balões (SPEC-030 §2.8): cada um com o seu retrato. Não pede toque nem some sozinha. */

import { useEffect, type CSSProperties } from 'react';
import { sfx } from '../audio/foley';
import { HERO } from '../characters/hero';
import { PixelSprite } from '../characters/PixelSprite';
import type { EnemyPose, Sprite } from '../characters/types';
import type { Speech } from './lines';

export interface TalkProps {
  readonly lines: readonly Speech[];
  /** Quem está do outro lado. */
  readonly sprite?: Sprite<EnemyPose>;
  readonly pose?: EnemyPose;
  /** Tom da voz de quem está do outro lado. */
  readonly voice?: number;
}

/** Entre um balão e o seguinte; o mesmo tempo está em `story.css`. */
const TURN_MS = 1_300;

/** Voz de bipe: poucas sílabas, no tom de cada um. A narração não tem voz. */
function speak(lines: readonly Speech[], voice: number): void {
  lines.forEach(({ who, text }, i) => {
    if (who === 'page') return;
    const tone = who === 'ana' ? 1.35 : voice;
    for (let k = 0; k < Math.min(7, 2 + text.length / 9); k++) sfx('blip', { gain: 0.5, pitch: tone * (1 + ((text.charCodeAt(k * 3) || 0) % 5) * 0.05), waitMs: i * TURN_MS + k * 78 });
  });
}

export function Talk({ lines, sprite, pose = 'idle', voice = 0.8 }: TalkProps) {
  const said = lines.map((l) => l.text).join('|');
  useEffect(() => speak(lines, voice), [said]);
  return (
    <div className="talk" data-testid="story-line">
      {lines.map(({ who, text }, i) =>
        who === 'page' ? (
          <p key={text} className="story-line">{text}</p>
        ) : (
          <p key={text} className={`talk__line talk__line--${who}`} style={{ '--at': i } as CSSProperties}>
            {who === 'ana' ? <PixelSprite sprite={HERO} pose="clever" className="talk__face" /> : sprite === undefined ? null : <PixelSprite sprite={sprite} pose={pose} className="talk__face" />}
            <span className="talk__text">{text}</span>
          </p>
        ),
      )}
    </div>
  );
}
