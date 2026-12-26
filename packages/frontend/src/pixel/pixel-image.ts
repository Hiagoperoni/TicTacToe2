/** Desenho em letras → imagem para o CSS (`url(...)`): fundo, borda ou enfeite, sem arquivo de imagem. */

import { PALETTE, type Color } from './palette';

export interface PixelArt {
  readonly rows: readonly string[];
  /** Letra → cor da paleta; letra sem cor é transparente. */
  readonly colors: Readonly<Record<string, Color>>;
}

/** Cada cor vira um caminho só, feito de faixas horizontais. */
export function pixelImage({ rows, colors }: PixelArt): string {
  const paths = Object.entries(colors).map(([letter, color]) => {
    const d = rows.flatMap((row, y) => Array.from(row.matchAll(new RegExp(`${letter}+`, 'g')), (m) => `M${m.index} ${y}h${m[0].length}v1h-${m[0].length}z`)).join('');
    return d === '' ? '' : `<path fill="${PALETTE[color]}" d="${d}"/>`;
  });
  const [w, h] = [rows[0]!.length, rows.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges">${paths.join('')}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
