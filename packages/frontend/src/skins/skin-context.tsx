/**
 * Skin ativa do tabuleiro (SPEC-012 A1, ADR-014 §1–3) e cores de peça (SPEC-013).
 * - `SkinProvider`: raiz do app — reflete a skin em `html[data-skin]`, aplica as
 *   tintas das peças (`--tint-*`) no `html` e desenha as superfícies e a tinta das escolhas.
 * - `SkinScope`: só o contexto, para prévias com outra skin sem tocar no `html`.
 */

import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { DEFAULT_PIECE_COLORS, DEFAULT_SKIN, type PieceColors, type SkinId } from '@ttt/shared/contracts';
import { tintVars } from './piece-colors';
import { inkVars } from '../pixel/ink-art';
import { textureVars } from './textures';

const SkinContext = createContext<SkinId>(DEFAULT_SKIN);

export function useSkin(): SkinId {
  return useContext(SkinContext);
}

export function SkinScope({ skin, children }: { readonly skin: SkinId; readonly children: ReactNode }) {
  return <SkinContext.Provider value={skin}>{children}</SkinContext.Provider>;
}

export function SkinProvider({
  skin,
  colors = DEFAULT_PIECE_COLORS,
  children,
}: {
  readonly skin: SkinId;
  readonly colors?: PieceColors;
  readonly children: ReactNode;
}) {
  useEffect(() => {
    for (const [name, value] of Object.entries({ ...inkVars(), ...textureVars() })) document.documentElement.style.setProperty(name, value);
  }, []);
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.skin = skin;
    for (const [name, value] of Object.entries(tintVars(skin, colors))) {
      if (value === 'initial') root.style.removeProperty(name);
      else root.style.setProperty(name, value);
    }
  }, [skin, colors.x, colors.o]);
  return (
    <SkinContext.Provider value={skin}>
      {children}
    </SkinContext.Provider>
  );
}
