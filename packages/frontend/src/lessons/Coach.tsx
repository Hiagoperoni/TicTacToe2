/**
 * Dona Ana explica (SPEC-026): uma lição por vez, com a parte certa da tela iluminada.
 * `moment` muda quando a situação muda; em cada momento cabem no máximo `limit` lições.
 */

import { useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { announce } from '../a11y/announcer';
import { Dialog } from '../a11y/Dialog';
import { HERO } from '../characters/hero';
import { PixelSprite } from '../characters/PixelSprite';
import { useT } from '../i18n/use-i18n';
import { Lessons, TRAINED } from './lesson-book';
import { LessonArt } from './LessonArt';
import { Route } from './Route';
import { TrainingCard } from './TrainingCard';
import type { Lesson } from './lessons';
import { placeCard, type Box } from './place';

export interface CoachProps {
  readonly moment: string;
  readonly limit: number;
  /** As que cabem agora, em ordem; as já vistas são ignoradas. */
  readonly lessons: readonly Lesson[];
  /** Cores das peças, para os desenhos baterem com o tabuleiro. */
  readonly style?: CSSProperties;
}

const PAD = 6;

function visible(selector: string | undefined): HTMLElement | null {
  if (selector === undefined) return null;
  // O que fica só para o leitor de tela tem 1 px: não serve de alvo.
  return Array.from(document.querySelectorAll<HTMLElement>(selector)).find((el) => el.getBoundingClientRect().width > 4) ?? null;
}

function boxOf(el: HTMLElement | null, pad: number): Box | null {
  if (el === null) return null;
  const r = el.getBoundingClientRect();
  const [left, top] = [Math.max(0, r.left - pad), Math.max(0, r.top - pad)];
  return { left, top, width: Math.min(window.innerWidth, r.right + pad) - left, height: Math.min(window.innerHeight, r.bottom + pad) - top };
}

/** Rola só o que está fora da vista e devolve como desfazer: depois da lição, a tela volta para onde estava. */
function reveal(el: HTMLElement | null): () => void {
  if (el === null) return () => undefined;
  const { top, bottom } = el.getBoundingClientRect();
  const inView = top >= 0 && (bottom <= window.innerHeight || top <= window.innerHeight * 0.6);
  if (inView) return () => undefined;
  const parents: (readonly [Element, number])[] = [];
  for (let p = el.parentElement; p !== null; p = p.parentElement) parents.push([p, p.scrollTop]);
  el.scrollIntoView?.({ block: 'nearest' });
  return () => parents.forEach(([p, y]) => (p.scrollTop = y));
}

export function Coach({ moment, limit, lessons, style }: CoachProps) {
  const book = useContext(Lessons);
  const [count, setCount] = useState({ moment, done: 0 });
  const done = count.moment === moment ? count.done : 0;
  if (book === null || done >= limit) return null;
  const left = lessons.filter((l) => !book.seen.includes(l.id));
  const lesson = left[0];
  if (lesson === undefined) return null;
  const next = () => {
    setCount({ moment, done: done + 1 });
    book.learn(lesson.id);
  };
  const trained = (finished: boolean) => {
    next();
    if (finished) book.learn(...TRAINED);
  };
  if (lesson.id === 'route') return <TrainingCard style={style} onDone={trained} />;
  return <LessonCard lesson={lesson} at={done + 1} total={Math.min(limit, done + left.length)} style={style} onNext={next} onSkip={book.skip} />;
}

interface LessonCardProps {
  readonly lesson: Lesson;
  readonly at: number;
  readonly total: number;
  readonly style?: CSSProperties;
  readonly onNext: () => void;
  readonly onSkip: () => void;
}

function LessonCard({ lesson, at, total, style, onNext, onSkip }: LessonCardProps) {
  const t = useT();
  const card = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<{ readonly spot: Box | null; readonly mark: Box | null; readonly left: number; readonly top: number } | null>(null);
  const { id, target, mark, to } = lesson;
  const [title, text] = [t(`lesson.${id}.title`), t(`lesson.${id}.text`)];

  useLayoutEffect(() => {
    const seat = () => {
      const el = visible(target);
      const spot = boxOf(el, PAD);
      const size = card.current!.getBoundingClientRect();
      setPlace({ spot, mark: boxOf(visible(mark), 0), ...placeCard(spot, { width: card.current!.offsetWidth || size.width, height: card.current!.offsetHeight || size.height }, { width: window.innerWidth, height: window.innerHeight }) });
    };
    const back = reveal(visible(target));
    seat();
    // Retratos, letras e folhas ainda se assentam quando a tela acaba de abrir; uma luta retomada leva mais.
    const timers = [350, 800, 1_400].map((ms) => setTimeout(seat, ms));
    window.addEventListener('resize', seat);
    window.addEventListener('scroll', seat, true);
    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener('resize', seat);
      window.removeEventListener('scroll', seat, true);
      back();
    };
  }, [target, mark, text]);

  /** Tocar na casa marcada fecha a lição e já joga nela, que é o que o texto pede. */
  const follow = () => {
    const el = visible(mark);
    onNext();
    if (at >= total && el?.matches('.ttt-cell')) setTimeout(() => el.click());
  };
  useEffect(() => announce(`${title}. ${text}`), [title, text]);

  return (
    <Dialog labelledBy="lesson-title" testId="lesson" className={`lesson-layer${place?.spot == null ? ' lesson-layer--plain' : ''}`} onClose={onNext}>
      {place?.spot == null ? null : <span className="lesson-spot" data-testid="lesson-spot" style={{ ...place.spot }} />}
      {mark === undefined || to === undefined ? null : <Route from={mark} to={to} />}
      {place?.mark == null || to !== undefined ? null : <span className="lesson-mark" data-testid="lesson-mark" style={{ ...place.mark }} onClick={follow} />}
      <div ref={card} key={id} className="lesson" data-lesson={id} style={{ ...style, left: place?.left ?? 0, top: place?.top ?? 0 }}>
        <header className="lesson__top">
          <PixelSprite sprite={HERO} pose="happy" className="lesson__face" />
          <h2 id="lesson-title">{title}</h2>
          {total > 1 ? <small data-testid="lesson-count">{t('lesson.count', { n: at, total })}</small> : null}
        </header>
        <LessonArt id={id} />
        <p className="lesson__text">{text}</p>
        <footer className="lesson__foot">
          <button type="button" className="text-btn" data-testid="lesson-skip" onClick={onSkip}>{t('lesson.skip')}</button>
          <button type="button" className="primary-btn" data-testid="lesson-next" autoFocus onClick={onNext}>{at < total ? t('lesson.next') : t('tutorial.ok')}</button>
        </footer>
      </div>
    </Dialog>
  );
}
