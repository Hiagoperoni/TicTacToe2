/** Balcão da loja (SPEC-030 §2.8): Seu Clipe comenta, e os juros ficam à vista. */

import type { RunState } from '@ttt/shared/contracts';
import { isLastShop, runEngine as engine } from '@ttt/shared/run';
import { PixelSprite } from '../characters/PixelSprite';
import { useT } from '../i18n/use-i18n';
import { CLIPE, type ClipePose } from '../story/clipe';

export interface Remark {
  readonly pose: ClipePose;
  readonly text: string;
}

export function Counter({ run, remark }: { readonly run: RunState; readonly remark: Remark }) {
  const t = useT();
  const interest = engine.interest(run);
  const { interestMax } = engine.rules(run);
  return (
    <div className="counter" data-testid="counter">
      <PixelSprite key={remark.text} sprite={CLIPE} pose={remark.pose} className="counter__who" />
      <p className="talk__text counter__say"><strong>{t('clipe.name')}</strong>{remark.text}</p>
      <div className="interest" data-testid="interest">
        <span className="interest__pips" aria-hidden="true">
          {Array.from({ length: interestMax }, (_, i) => (
            <i key={i} className={i < interest.now ? 'on' : undefined} />
          ))}
        </span>
        <p>{isLastShop(run) ? t('shop.interestLast') : <>{interest.now > 0 ? t('shop.interestNow', { n: interest.now }) : t('shop.interestNone')} {interest.toNext === null ? t('shop.interestMax') : t('shop.interestNext', { n: interest.toNext })}</>}</p>
      </div>
    </div>
  );
}
