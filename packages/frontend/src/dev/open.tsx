import type { Root } from 'react-dom/client';
import { Art } from './Art';
import { Lab } from './Lab';
import { PlacesLab } from './PlacesLab';
import { PreviewLab } from './PreviewLab';
import { ShopLab } from './ShopLab';
import { RankLab } from './RankLab';

export function openLab(root: Root, what: string): void {
  root.render(what === 'art' ? <Art /> : what === 'mapa' ? <PlacesLab /> : what === 'previa' ? <PreviewLab /> : what === 'loja' ? <ShopLab /> : what === 'rank' ? <RankLab /> : <Lab />);
}
