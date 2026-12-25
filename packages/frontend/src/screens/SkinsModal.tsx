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
import { ownsPieceColor, ownsSkin } from '../skins/entitlements';
import { tintVars } from '../skins/piece-colors';
import { SkinScope } from '../skins/skin-context';
import { Mark } from '../ui/marks';
import { Dialog } from '../a11y/Dialog';
import { radioKeys } from '../a11y/radio-keys';
import { useT } from '../i18n/use-i18n';

export interface SkinsModalProps {
  readonly prefs: UserPreferences;
  readonly onUpdate: (patch: Partial<UserPreferences>) => void;
  readonly onClose: () => void;
}

function Preview({ skin, colors, only }: { readonly skin: SkinId; readonly colors: PieceColors; readonly only?: 'x' | 'o' }) {
  return (
    <span className="skin-preview" data-skin={skin} data-notebook={skin === 'classic' ? 'true' : undefined} style={tintVars(skin, colors) as CSSProperties} aria-hidden="true">
      <SkinScope skin={skin === 'classic' ? 'pixel' : skin}>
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
  const t = useT();
  const label = side === 'x' ? t('skins.colorX') : t('skins.colorO');
  return (
    <div>
      <div className="home__field-label">{label}</div>
      <div className="color-picker" role="radiogroup" aria-label={label} onKeyDown={radioKeys}>
        {PIECE_COLOR_IDS.map((color) => {
          // Duas peças da mesma cor: ninguém saberia de quem é qual.
          const taken = color !== 'default' && prefs.pieceColors[side === 'x' ? 'o' : 'x'] === color;
          const owned = ownsPieceColor(side, color);
          return (
            <button
              key={color}
              type="button"
              role="radio"
              aria-checked={prefs.pieceColors[side] === color}
              tabIndex={prefs.pieceColors[side] === color ? 0 : -1}
              aria-label={`${label}: ${t(`color.${color}`)}${taken ? `. ${t('skins.taken')}` : ''}`}
              className="color-swatch"
              data-testid={`color-${side}-${color}`}
              disabled={!owned || taken}
              title={taken ? t('skins.taken') : undefined}
              onClick={() => onPick(color)}
            >
              <Preview skin={prefs.skin} colors={{ ...prefs.pieceColors, [side]: color }} only={side} />
              <span className="color-swatch__name">{owned ? t(`color.${color}`) : `🔒 ${t(`color.${color}`)}`}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function SkinsModal({ prefs, onUpdate, onClose }: SkinsModalProps) {
  const t = useT();
  const pick = (side: 'x' | 'o') => (color: PieceColorId) => onUpdate({ pieceColors: { ...prefs.pieceColors, [side]: color } });
  return (
    <Dialog labelledBy="skins-title" testId="skins-modal" onClose={onClose}>
      <div className="modal-card modal-card--wide">
        <div className="modal-card__header">
          <h2 id="skins-title" className="modal-card__title">{t('home.skins')}</h2>
          <button type="button" className="icon-btn" data-testid="close-skins" onClick={onClose}>
            {t('common.close')}
          </button>
        </div>
        <p className="skins-note">{t('skins.storyColors')}</p>

        <div>
          <div className="home__field-label">{t('skins.board')}</div>
          <div className="skin-picker" role="radiogroup" aria-label={t('skins.boardChoice')} onKeyDown={radioKeys}>
            {SKIN_IDS.map((skin) => (
              <button
                key={skin}
                type="button"
                role="radio"
                aria-checked={prefs.skin === skin}
                tabIndex={prefs.skin === skin ? 0 : -1}
                className="skin-card"
                data-testid={`skin-${skin}`}
                disabled={!ownsSkin(skin)}
                onClick={() => onUpdate({ skin })}
              >
                <Preview skin={skin} colors={prefs.pieceColors} />
                <span className="skin-card__name">{t(`skins.${skin}.name`)}</span>
                <span className="skin-card__blurb">{t(`skins.${skin}.blurb`)}</span>
              </button>
            ))}
          </div>
        </div>

        <ColorRow side="x" prefs={prefs} onPick={pick('x')} />
        <ColorRow side="o" prefs={prefs} onPick={pick('o')} />
      </div>
    </Dialog>
  );
}
