export function pixelsOf(char: string): { readonly width: number; readonly pixels: readonly (readonly [number, number])[] } | null;
export function charset(): string[];
export function buildFont(): Buffer;
