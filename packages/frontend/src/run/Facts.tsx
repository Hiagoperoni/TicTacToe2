/** Vantagens e preços lado a lado: verde com "+", vermelho com "−" (SPEC-021 §2.3). */

import type { Fact } from './rule-facts';

export function Facts({ facts }: { readonly facts: readonly Fact[] }) {
  const column = (good: boolean) => {
    const mine = facts.filter((f) => f.good === good);
    return mine.length === 0 ? null : (
      <ul className={good ? 'facts__good' : 'facts__bad'}>
        {mine.map((f) => (
          <li key={f.text}>{f.text}</li>
        ))}
      </ul>
    );
  };
  return (
    <div className="facts">
      {column(true)}
      {column(false)}
    </div>
  );
}
