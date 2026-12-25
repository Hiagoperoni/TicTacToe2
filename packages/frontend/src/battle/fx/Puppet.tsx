/** Um desenho do elenco: o elemento de fora anda; o desenho, dentro, reage (SPEC-030 §2.3). */

import { memo, useLayoutEffect, useRef } from 'react';
import type { Sprite } from '../../characters/types';
import { troupe } from './troupe';

export interface PuppetProps<Pose extends string> {
  readonly sprite: Sprite<Pose>;
  readonly pose: Pose;
  /** 0 = objeto duro; 1 = corpo mole. */
  readonly soft?: number;
}

function PuppetView<Pose extends string>({ sprite, pose, soft = 1 }: PuppetProps<Pose>) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const el = canvas.current;
    return el?.parentElement ? troupe.join(el, el.parentElement, sprite.poses[pose], sprite.palette, soft) : undefined;
  }, [sprite, pose, soft]);
  return <canvas ref={canvas} className="puppet" data-pose={pose} aria-hidden="true" />;
}

export const Puppet = memo(PuppetView) as typeof PuppetView;
