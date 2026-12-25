/** Prancheta de letras: desenha uma pose por comandos, para figuras que são variações umas das outras. */

export class Grid {
  private readonly cells: string[][];

  constructor(readonly size: number) {
    this.cells = Array.from({ length: size }, () => Array.from({ length: size }, () => '.'));
  }

  dot(x: number, y: number, letter: string): this {
    const row = this.cells[y];
    if (row !== undefined && x >= 0 && x < this.size) row[x] = letter;
    return this;
  }

  rect(x: number, y: number, width: number, height: number, letter: string): this {
    for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) this.dot(x + i, y + j, letter);
    return this;
  }

  frame(x: number, y: number, width: number, height: number, letter: string): this {
    return this.rect(x, y, width, 1, letter).rect(x, y + height - 1, width, 1, letter).rect(x, y, 1, height, letter).rect(x + width - 1, y, 1, height, letter);
  }

  line(x0: number, y0: number, x1: number, y1: number, letter: string, thick = 1): this {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let i = 0; i <= steps; i++) this.rect(Math.round(x0 + ((x1 - x0) * i) / steps), Math.round(y0 + ((y1 - y0) * i) / steps), thick, 1, letter);
    return this;
  }

  /** Elipse cheia, com centro e raios em pontos. */
  disc(cx: number, cy: number, rx: number, ry: number, letter: string): this {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) this.dot(x, y, letter);
    return this;
  }

  /** Cola outro desenho por cima; `.` deixa ver o que está embaixo. */
  put(rows: readonly string[], x: number, y: number): this {
    rows.forEach((row, j) => Array.from(row, (letter, i) => letter !== '.' && this.dot(x + i, y + j, letter)));
    return this;
  }

  /** Contorno em volta de tudo o que já está desenhado. */
  outline(letter = 'k'): this {
    const full = (x: number, y: number): boolean => (this.cells[y]?.[x] ?? '.') !== '.';
    const edge = this.cells.flatMap((row, y) => row.flatMap((c, x) => (c === '.' && (full(x - 1, y) || full(x + 1, y) || full(x, y - 1) || full(x, y + 1)) ? [[x, y] as const] : [])));
    for (const [x, y] of edge) this.dot(x, y, letter);
    return this;
  }

  get rows(): readonly string[] {
    return this.cells.map((row) => row.join(''));
  }
}
