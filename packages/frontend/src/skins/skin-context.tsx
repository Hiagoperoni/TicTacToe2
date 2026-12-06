/**
 * Skin ativa do tabuleiro (SPEC-012 A1, ADR-014 §1–3).
 * - `SkinProvider`: raiz do app — reflete a skin em `html[data-skin]` e monta os filtros SVG.
 * - `SkinScope`: só o contexto, para prévias (Ajustes) com outra skin sem tocar no `html`.
 */

import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { DEFAULT_SKIN, type SkinId } from '@ttt/shared/contracts';
import { SkinDefs } from './skin-defs';

const SkinContext = createContext<SkinId>(DEFAULT_SKIN);

export function useSkin(): SkinId {
  return useContext(SkinContext);
}

export function SkinScope({ skin, children }: { readonly skin: SkinId; readonly children: ReactNode }) {
  return <SkinContext.Provider value={skin}>{children}</SkinContext.Provider>;
}

export function SkinProvider({ skin, children }: { readonly skin: SkinId; readonly children: ReactNode }) {
  useEffect(() => {
    document.documentElement.dataset.skin = skin;
  }, [skin]);
  return (
    <SkinContext.Provider value={skin}>
      <SkinDefs />
      {children}
    </SkinContext.Provider>
  );
}
