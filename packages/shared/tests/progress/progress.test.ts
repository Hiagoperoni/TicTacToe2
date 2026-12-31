import { describe, expect, it } from 'vitest';
import { ENEMY_IDS, ProgressSchema, type EnemyId, type Ink, type NotebookId, type Progress } from '@ttt/shared/contracts';
import { progressEngine as engine } from '@ttt/shared/progress';
import { runEngine } from '@ttt/shared/run';
import { ended, placed, type Spot } from '../run/helpers';

const pages = (pagesRead: number, notebooks: Progress['notebooks'] = {}): Progress => ({ version: 3, pagesRead, notebooks, beaten: [], met: [] });
const names = (p: Progress) => engine.unlocked(p).map((u) => u.id);

/** Acerta uma luta e registra: 1 a 4 valem página na campanha; daí em diante, páginas em branco. */
const SPOTS: readonly Spot[] = [{ stage: 0, step: 2 }, { stage: 1, step: 2 }, { stage: 2, step: 0 }, { stage: 2, step: 2 }];
/** Semente em que o primeiro chefe da etapa 2 é o Moinho. */
const SEED = Array.from({ length: 50 }, (_, s) => s).find((s) => runEngine.start(s).map[1]!.islands[0].boss === 'moinho')!;
const spot = (n: number): Spot => SPOTS[n - 1] ?? { stage: n - 2, step: 2 };
function play(p: Progress, n: number, notebook: NotebookId = 'velho', ink: Ink = 1, status: 'won' | 'lost' = 'won'): Progress {
  const run = placed(runEngine.start(SEED, { notebook, ink }), spot(n));
  return engine.record(p, run, runEngine.settle(run, ended(run, status)));
}

describe('SPEC-018 I6: páginas lidas', () => {
  it('luta vencida soma 1, na campanha e fora dela; derrota não soma nem tira', () => {
    expect([play(pages(7), 1), play(pages(7), 4), play(pages(7), 8), play(pages(7), 2, 'velho', 1, 'lost')].map((p) => p.pagesRead)).toEqual([8, 8, 8, 7]);
  });
  it('SPEC-023 §2.3: lacaio não lê página; a campanha inteira vale quatro (SPEC-038)', () => {
    const run = placed(runEngine.start(1), { stage: 1, step: 0 });
    expect(engine.record(pages(7), run, runEngine.settle(run, ended(run)))).toEqual(pages(7));
  });
  it('SPEC-021 I3: vencer a campanha com tinta rende páginas a mais, só na última luta', () => {
    const p = engine.empty;
    expect([play(p, 4, 'velho', 2), play(p, 4, 'velho', 3), play(p, 4, 'velho', 4), play(p, 3, 'velho', 4), play(p, 5, 'velho', 4)].map((x) => x.pagesRead)).toEqual([4, 7, 11, 1, 1]);
  });
  it('só conta luta recém-acertada: loja, virar a página e reabrir não somam', () => {
    const run = placed(runEngine.start(1), spot(4));
    const turn = runEngine.settle(run, ended(run));
    const shop = runEngine.choose(runEngine.turnPage(turn), 0);
    const p = pages(5);
    expect([engine.record(p, turn, shop), engine.record(p, shop, shop), engine.record(p, shop, runEngine.leaveShop(shop)), engine.record(p, turn, turn)]).toEqual([p, p, p, p]);
  });
  it('a escada da SPEC, do primeiro ao último', () => {
    expect([names(pages(2)), names(pages(3)), names(pages(6))]).toEqual([[], ['miolo'], ['miolo', 'compasso', 'receitas']]);
    expect([names(pages(84)).length, names(pages(85)).length, engine.pending(pages(85))]).toEqual([20, 21, []]);
    expect(engine.pending(pages(4))[0]).toEqual({ unlock: { kind: 'relic', id: 'compasso' }, missing: 1 });
  });
  it('a primeira vitória adianta um caderno; as relíquias não mudam', () => {
    const p = play(pages(4), 4);
    expect([engine.notebooks(p), engine.relicPool(p).length]).toEqual([['velho', 'receitas'], 11]);
    expect(engine.pending(p)[0]).toEqual({ unlock: { kind: 'notebook', id: 'contas' }, missing: 1 });
    expect(engine.notebooks(pages(60, p.notebooks))).toHaveLength(7);
  });
  it('nada aberto volta a fechar', () => {
    let p = engine.empty;
    let open: string[] = [];
    for (let i = 0; i < 95; i++) {
      p = play(p, (i % 6) + 1);
      expect(names(p)).toEqual(expect.arrayContaining(open));
      open = names(p);
    }
  });
});

describe('SPEC-018 I4: tintas', () => {
  it('vencer na maior disponível abre a seguinte, só naquele caderno', () => {
    const p = play(engine.empty, 4, 'contas');
    expect([engine.topInk(p, 'contas'), engine.topInk(p, 'velho')]).toEqual([2, 1]);
    expect(engine.topInk(play(p, 4, 'contas'), 'contas')).toBe(2);
    expect(engine.topInk(play(p, 3, 'contas', 2), 'contas')).toBe(2);
    expect(engine.topInk(play(p, 4, 'contas', 2), 'contas')).toBe(3);
  });
  it('não passa da última nem pula tinta', () => {
    expect(engine.topInk(pages(5, { velho: { bestInk: 4, bestPage: 0 } }), 'velho')).toBe(4);
    expect(play(engine.empty, 4, 'velho', 4).notebooks.velho!.bestInk).toBe(1);
  });
  it('recorde de páginas em branco por caderno', () => {
    expect(play(play(engine.empty, 7), 5).notebooks).toEqual({ velho: { bestInk: 0, bestPage: 3 } });
  });
});

describe('SPEC-018 I8: juntar aparelhos', () => {
  const a = pages(12, { velho: { bestInk: 3, bestPage: 1 }, contas: { bestInk: 1, bestPage: 0 } });
  const b = pages(30, { velho: { bestInk: 2, bestPage: 5 }, receitas: { bestInk: 0, bestPage: 0 } });
  it('o maior de cada campo, em qualquer ordem e repetido', () => {
    const both = engine.merge(a, b);
    expect(both).toEqual(pages(30, { velho: { bestInk: 3, bestPage: 5 }, receitas: { bestInk: 0, bestPage: 0 }, contas: { bestInk: 1, bestPage: 0 } }));
    expect(engine.merge(b, a)).toEqual(both);
    expect(engine.merge(engine.merge(both, a), b)).toEqual(both);
  });
  it('formato salvo: ida e volta; recusa o inválido', () => {
    expect(ProgressSchema.parse(JSON.parse(JSON.stringify(a)))).toEqual(a);
    for (const bad of [null, {}, { ...a, version: 4 }, { ...a, beaten: ['ninguem'] }, { ...a, pagesRead: -1 }, pages(1, { velho: { bestInk: 9 as Ink, bestPage: 0 } })]) expect(ProgressSchema.safeParse(bad).success).toBe(false);
  });
});

describe('SPEC-019 I6: inimigos abertos', () => {
  const beaten = (...ids: EnemyId[]): Progress => ({ ...engine.empty, beaten: ids });
  const BASE = ['aprendiz', 'moinho', 'agiota', 'apressado', 'espelho'];

  it('vencer o primeiro da luta abre o segundo, uma vez; perder não abre', () => {
    expect([engine.enemies(engine.empty), engine.enemies(play(engine.empty, 2, 'velho', 1, 'lost'))]).toEqual([BASE, BASE]);
    expect(play(engine.empty, 3).beaten).toEqual([]); // miniboss não é o chefe
    const once = play(engine.empty, 2);
    expect([once.beaten, engine.enemies(once), names(once)]).toEqual([['moinho'], [...BASE, 'traca', 'meia'], ['traca', 'meia']]);
    const twice = play(once, 2);
    expect([twice.beaten, names(twice)]).toEqual([['moinho'], ['traca', 'meia']]);
    expect(engine.enemies(beaten('aprendiz'))).toEqual([...BASE, 'gato', 'panela']);
  });

  it('o recém-aberto deixa de ser novidade depois da primeira campanha com ele', () => {
    const p = beaten('moinho', 'espelho');
    expect(engine.fresh(p)).toEqual(['traca', 'autor', 'trofeu', 'meia']);
    const run = runEngine.start(1, { enemyPool: engine.enemies(p), fresh: engine.fresh(p) });
    const shown = run.map.flatMap((s) => s.islands.map((i) => i.boss));
    expect(shown).toEqual(expect.arrayContaining(['meia', 'traca', 'trofeu', 'espelho', 'autor']));
    expect(engine.fresh(engine.begin(p, run))).toEqual([]);
  });

  it('juntar aparelhos soma os vencidos, sem depender da ordem', () => {
    const [a, b] = [{ ...beaten('espelho', 'moinho'), met: ['traca'] as const }, beaten('agiota', 'moinho')];
    expect(engine.merge(a, b)).toMatchObject({ beaten: ['moinho', 'agiota', 'espelho'], met: ['traca'] });
    expect(engine.merge(b, a)).toEqual(engine.merge(a, b));
    expect(engine.enemies(beaten(...ENEMY_IDS))).toEqual(ENEMY_IDS);
  });

  it('SPEC-021 I4: as versões 1 e 2 são convertidas; seis tintas viram quatro', () => {
    const with6 = (bestInk: number) => ({ velho: { bestInk, bestPage: 4 } });
    const v2 = { version: 2, pagesRead: 40, beaten: ['moinho'], met: [] };
    expect(ProgressSchema.parse({ version: 1, pagesRead: 40, notebooks: with6(3) })).toEqual({ version: 3, pagesRead: 40, notebooks: with6(2), beaten: [], met: [] });
    expect([0, 1, 2, 3, 4, 5, 6].map((i) => ProgressSchema.parse({ ...v2, notebooks: with6(i) }).notebooks.velho!.bestInk)).toEqual([0, 1, 2, 2, 2, 3, 4]);
    expect(ProgressSchema.safeParse({ ...v2, notebooks: with6(7) }).success).toBe(false);
  });
});
