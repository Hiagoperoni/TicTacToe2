/** Fala curta da história (SPEC-017 §2.4): um recorte do caderno, que nunca pede toque. */

export function Line({ text }: { readonly text: string }) {
  return <p className="story-line" data-testid="story-line">{text}</p>;
}
