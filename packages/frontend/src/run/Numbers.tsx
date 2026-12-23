/** Texto com os números em destaque: é o que o olho procura ao comparar poderes. */

import { Fragment } from 'react';

const NUMBER = /([+×−-]?\p{Nd}+(?:[.,]\p{Nd}+)?%?)/u;

export function Numbers({ text }: { readonly text: string }) {
  return <>{text.split(NUMBER).map((part, i) => (i % 2 === 1 ? <b key={i} className="num">{part}</b> : <Fragment key={i}>{part}</Fragment>))}</>;
}
