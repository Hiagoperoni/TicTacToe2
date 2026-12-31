import { describe, expect, it } from 'vitest';
import { ENEMY_IDS } from '@ttt/shared/contracts';
import { drawDesk } from '../../src/pixel/attic';
import { NOON } from '../../src/pixel/sky';
import { deskSpots, isleSpots } from '../../src/pixel/places/place-art';
import { PLACES } from '../../src/pixel/places/places';

const ALL = ENEMY_IDS.map((id) => [id, PLACES[id]] as const);
const overlap = (a: { x: number; y: number; w: number; h: number }, b: typeof a) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

describe('SPEC-040: o lugar de cada chefe', () => {
  it('os 20 chefes têm lugares diferentes', () => {
    const looks = ALL.map(([, { coast, land, sea, print }]) => JSON.stringify([coast, land, sea, print]));
    expect(new Set(looks).size).toBe(ENEMY_IDS.length);
  });

  it.each(ALL)('%s: a trilha e a estampa aparecem no chão', (_, place) => {
    expect(place.land[0]).not.toBe(place.trail);
    expect(place.marks).not.toContain(place.land[0]);
    expect(place.land[0]).not.toBe(place.land[1]);
  });

  it.each([[180, 150], [270, 170], [420, 230]])('na ilha de %i×%i, enfeite não cobre ponto nem sai da folha', (width, height) => {
    const stops = [0.12, 0.42, 0.72].map((x, i) => ({ x: width * x, y: height * (i % 2 === 0 ? 0.68 : 0.64) }));
    for (const [id, place] of ALL) {
      const spots = isleSpots(place, stops, width, height);
      expect(spots.length, id).toBeGreaterThan(0);
      for (const { sprite, x, y } of spots) {
        const size = sprite.poses.item.length;
        expect(x >= 0 && y >= 0 && x + size <= width && y + size <= height, id).toBe(true);
        for (const stop of stops) expect(Math.hypot(stop.x - x - size / 2, stop.y - y - size / 2), id).toBeGreaterThan(15);
      }
    }
  });

  it('na luta, enfeite não fica atrás do tabuleiro nem dos painéis', () => {
    const busy = [{ x: 100, y: 4, w: 230, h: 230 }, { x: 330, y: 0, w: 97, h: 80 }, { x: 0, y: 210, w: 95, h: 57 }];
    for (const [id, place] of ALL) {
      const spots = deskSpots(place, busy, 427, 267, 60);
      expect(spots.length, id).toBeGreaterThan(0);
      for (const { sprite, x, y } of spots) for (const part of busy) expect(overlap({ x, y, w: sprite.poses.item.length * 2, h: sprite.poses.item.length * 2 }, part), id).toBe(false);
    }
  });

  it('a mesa de um chefe é sempre a mesma, e não é a de casa', () => {
    const host = { place: PLACES.gato, busy: [] };
    for (const light of ['day', 'night'] as const) {
      const desk = drawDesk(188, 334, light, NOON, host).pixels;
      expect(drawDesk(188, 334, light, NOON, host).pixels).toEqual(desk);
      expect(drawDesk(188, 334, light, NOON).pixels).not.toEqual(desk);
    }
  });
});
