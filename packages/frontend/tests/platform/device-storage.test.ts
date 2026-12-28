// @vitest-environment jsdom
import { readFileSync, readdirSync } from 'node:fs';
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { REVISION_KEY, deviceStorage, openDeviceStorage, type NativeStore } from '../../src/platform/device-storage';
import { safeStorage } from '../../src/platform/safe-storage';
import { createWebPreferences } from '../../src/platform/web-preferences';
import { markFaced, hasFaced } from '../../src/story/story-storage';

const RUN = 'ttt2:run:v1';
const PUZZLES = 'ttt.puzzles.v1';

/** Aparelho de mentira: `disk` sobrevive ao WebView. */
function phone(disk = new Map<string, string>()) {
  const store: NativeStore = {
    all: async () => new Map(disk),
    set: async (key, value) => void disk.set(key, value),
    remove: async (key) => void disk.delete(key),
  };
  return { disk, store };
}

beforeEach(() => localStorage.clear());
afterEach(async () => { vi.useRealTimers(); vi.restoreAllMocks(); await openDeviceStorage(null); });

describe('SPEC-037: progresso no armazenamento nativo', () => {
  it('S1: na web, nada muda e nenhuma revisão é gravada', async () => {
    expect(await openDeviceStorage(null)).toBe('web');
    deviceStorage.setItem(RUN, 'a');
    expect([localStorage.getItem(RUN), localStorage.getItem(REVISION_KEY)]).toEqual(['a', null]);
  });

  it('S1/S2: o sistema apaga o WebView e tudo volta na próxima abertura', async () => {
    const { disk, store } = phone();
    expect(await openDeviceStorage(store)).toBe('local');
    deviceStorage.setItem(RUN, 'luta 3');
    safeStorage('localStorage').setItem(PUZZLES, 'resolvidos');
    markFaced('crianca' as Parameters<typeof markFaced>[0]);
    const prefs = createWebPreferences();
    prefs.savePreferences({ ...prefs.loadPreferences(), skin: 'pixel', volume: 50 } as never);
    const before = prefs.loadPreferences();

    localStorage.clear();
    expect(await openDeviceStorage(phone(disk).store)).toBe('restored');
    expect([deviceStorage.getItem(RUN), deviceStorage.getItem(PUZZLES)]).toEqual(['luta 3', 'resolvidos']);
    expect(hasFaced('crianca' as Parameters<typeof hasFaced>[0])).toBe(true);
    expect(prefs.loadPreferences()).toEqual(before);
  });

  it('S2: progresso de antes desta versão sobe para a cópia nativa', async () => {
    localStorage.setItem(RUN, 'antiga');
    localStorage.setItem('de-outro', 'x');
    const { disk, store } = phone(new Map([['ttt2:prefs:v1', 'velha']]));
    localStorage.setItem('ttt2:prefs:v1', 'nova');
    expect(await openDeviceStorage(store)).toBe('local');
    expect(Object.fromEntries(disk)).toEqual({ [RUN]: 'antiga', 'ttt2:prefs:v1': 'nova', [REVISION_KEY]: '1' });
  });

  it('S2: campanha encerrada não volta, nem se a cópia nativa ficou para trás', async () => {
    const { disk, store } = phone();
    await openDeviceStorage(store);
    deviceStorage.setItem(RUN, 'luta 3');
    const late = new Map(disk);
    deviceStorage.removeItem(RUN);
    expect(disk.has(RUN)).toBe(false);
    const behind = phone(late);
    expect(await openDeviceStorage(behind.store)).toBe('local');
    expect([deviceStorage.getItem(RUN), behind.disk.has(RUN)]).toEqual([null, false]);
  });

  it('S2: se a do navegador ficou para trás, vale a nativa, inclusive no que foi apagado', async () => {
    localStorage.setItem(REVISION_KEY, '4');
    localStorage.setItem(RUN, 'velha');
    expect(await openDeviceStorage(phone(new Map([[REVISION_KEY, '6'], [PUZZLES, 'novo']])).store)).toBe('restored');
    expect([deviceStorage.getItem(RUN), deviceStorage.getItem(PUZZLES), localStorage.getItem(REVISION_KEY)]).toEqual([null, 'novo', '6']);
  });

  it('S3: sem resposta, o jogo abre e não grava por cima da cópia nativa', async () => {
    const { disk, store } = phone(new Map([[REVISION_KEY, '9'], [RUN, 'boa']]));
    vi.useFakeTimers();
    const opened = openDeviceStorage({ ...store, all: () => new Promise(() => {}) }, 3000);
    await vi.advanceTimersByTimeAsync(3000);
    expect(await opened).toBe('failed');
    deviceStorage.setItem(RUN, 'do zero');
    expect([deviceStorage.getItem(RUN), disk.get(RUN)]).toEqual(['do zero', 'boa']);
    vi.useRealTimers();
    expect(await openDeviceStorage(store)).toBe('restored');
    expect(deviceStorage.getItem(RUN)).toBe('boa');
  });

  it('S3: gravação nativa que falha não derruba o jogo', async () => {
    const { store } = phone();
    await openDeviceStorage({ ...store, set: async () => { throw new Error('cheio'); } });
    expect(() => deviceStorage.setItem(RUN, 'a')).not.toThrow();
    expect(deviceStorage.getItem(RUN)).toBe('a');
  });

  it('A2: ninguém fora de platform/ usa o localStorage direto', () => {
    const root = 'packages/frontend/src';
    const files = (readdirSync(root, { recursive: true }) as string[]).map((f) => f.replaceAll('\\', '/')).filter((f) => /\.tsx?$/.test(f) && !f.startsWith('platform/') && !f.startsWith('dev/'));
    expect(files.length).toBeGreaterThan(100);
    expect(files.filter((f) => /(?<!['"\w])localStorage\s*[.[]/.test(readFileSync(`${root}/${f}`, 'utf8')))).toEqual([]);
  });
});
