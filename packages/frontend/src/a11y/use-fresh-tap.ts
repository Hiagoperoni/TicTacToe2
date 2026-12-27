/**
 * O segundo toque de um toque duplo cai em botões que acabaram de aparecer no mesmo lugar
 * (SPEC-036 §6). Devolve se o painel já está ali há tempo bastante para o toque ser de propósito.
 * `fromStart`: vale também para a tela que acabou de abrir.
 */

import { useEffect, useRef } from 'react';
import type { MouseEvent } from 'react';

const FRESH_MS = 350;

export function useFreshTap(panel: string | number, fromStart = false): (event: MouseEvent) => boolean {
  const since = useRef(-Infinity);
  const first = useRef(!fromStart);
  useEffect(() => {
    if (!first.current) since.current = performance.now();
    first.current = false;
  }, [panel]);
  // `detail` 0 é teclado ou leitor de tela: ali não há toque duplo por engano.
  return (event) => event.detail > 0 && performance.now() - since.current < FRESH_MS;
}
