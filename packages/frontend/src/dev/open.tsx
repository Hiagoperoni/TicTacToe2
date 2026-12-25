import type { Root } from 'react-dom/client';
import { Art } from './Art';
import { Lab } from './Lab';

export function openLab(root: Root, what: string): void {
  root.render(what === 'art' ? <Art /> : <Lab />);
}
