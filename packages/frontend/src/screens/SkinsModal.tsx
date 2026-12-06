/**
 * "Skins/Temas" (SPEC-013 A2): skin do tabuleiro + cor de cada peça.
 * Toda prévia é renderizada NA skin e COM a cor real (mesmo caminho do jogo:
 * `SkinScope` + `tintVars`), então o que se vê aqui é o que aparece na partida.
 */

import type { CSSProperties } from 'react';
import {
  PIECE_COLOR_IDS,
  SKIN_IDS,
  type PieceColorId,
  type PieceColors,
  type SkinId,
  type UserPreferences,
} from '@ttt/shared/contracts';
import { ownsPieceColor, ownsSkin, UNLOCK_ALL } from '../skins/entitlements';
import { pieceColorName, tintVars } from '../skins/piece-colors';
import { SKIN_LABELS } from '../skins/skin-catalog';
import { SkinScope } from '../skins/skin-context';
import { Mark } from '../ui/marks';

export interface SkinsModalProps {
  readonly prefs: UserPreferences;
  readonly onUpdate: (patch: Partial<UserPreferences>) => void;
  readonly onClose: () => void;
}

function Preview({ skin, colors, only }: { readonly skin: SkinId; readonly colors: PieceColors; readonly only?: 'x' | 'o' }) {
  return (
    <span className="skin-preview" data-skin={skin} style={tintVars(skin, colors) as CSSProperties} aria-hidden="true">
      <SkinScope skin={skin}>
        {only !== 'o' ? (
          <span className="skin-preview__piece skin-preview__piece--x"><Mark id="X" seed={1} /></span>
        ) : null}
        {only !== 'x' ? (
          <span className="skin-preview__piece skin-preview__piece--o"><Mark id="O" seed={2} /></span>
        ) : null}
      </SkinScope>
    </span>
  );
}

function ColorRow({ side, prefs, onPick }: { readonly side: 'x' | 'o'; readonly prefs: UserPreferences; readonly onPick: (c: PieceColorId) => void }) {
  const label = side === 'x' ? 'Cor do X' : 'Cor do O';
  return (
    <div>
      <div className="home__field-label">{label}</div>
      <div className="color-picker" role="radiogroup" aria-label={label}>
        {PIECE_COLOR_IDS.map((color) => {
          const owned = ownsPieceColor(side, color);
          return (
            <button
              key={color}
              type="button"
              role="radio"
              aria-checked={prefs.pieceColors[side] === color}
              aria-label={`${label}: ${pieceColorName(color)}`}
              className="color-swatch"
              data-testid={`color-${side}-${color}`}
              disabled={!owned}
              onClick={() => onPick(color)}
            >
              <Preview skin={prefs.skin} colors={{ ...prefs.pieceColors, [side]: color }} only={side} />
              <span className="color-swatch__name">{owned ? pieceColorName(color) : `🔒 ${pieceColorName(color)}`}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function SkinsModal({ prefs, onUpdate, onClose }: SkinsModalProps) {
  const pick = (side: 'x' | 'o') => (color: PieceColorId) => onUpdate({ pieceColors: { ...prefs.pieceColors, [side]: color } });
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="skins-title" data-testid="skins-modal">
      <div className="modal-card modal-card--wide">
        <div className="modal-card__header">
          <h2 id="skins-title" className="modal-card__title">Skins/Temas</h2>
          <button type="button" className="icon-btn" data-testid="close-skins" onClick={onClose}>
            Fechar
          </button>
        </div>
        {UNLOCK_ALL ? <p className="skins-note">Modo teste: tudo liberado. Só você vê suas skins e cores.</p> : null}

        <div>
          <div className="home__field-label">Tabuleiro</div>
          <div className="skin-picker" role="radiogroup" aria-label="Skin do tabuleiro">
            {SKIN_IDS.map((skin) => (
              <button
                key={skin}
                type="button"
                role="radio"
                aria-checked={prefs.skin === skin}
                className="skin-card"
                data-testid={`skin-${skin}`}
                disabled={!ownsSkin(skin)}
                onClick={() => onUpdate({ skin })}
              >
                <Preview skin={skin} colors={prefs.pieceColors} />
                <span className="skin-card__name">{SKIN_LABELS[skin].name}</span>
                <span className="skin-card__blurb">{SKIN_LABELS[skin].blurb}</span>
              </button>
            ))}
          </div>
        </div>

        <ColorRow side="x" prefs={prefs} onPick={pick('x')} />
        <ColorRow side="o" prefs={prefs} onPick={pick('o')} />
      </div>
    </div>
  );
}
