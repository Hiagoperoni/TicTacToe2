// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';

const read = (path: string) => readFileSync(`packages/frontend/${path}`, 'utf8');
const reply = (type: string) => ({ ok: true, headers: new Headers({ 'content-type': type }), clone: () => reply(type) });
type Reply = ReturnType<typeof reply>;
const settle = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };

describe('SPEC-022 §4.3: página inicial no lugar de um arquivo, durante a publicação', () => {
  /** Roda o `sw.js` de verdade com cache e rede de mentira. */
  function worker(network: Reply, stored?: Reply) {
    const listeners: Record<string, (event: unknown) => void> = {};
    const put = vi.fn();
    const self = { addEventListener: (name: string, f: (event: unknown) => void) => (listeners[name] = f), location: { origin: 'https://jogo.test' } };
    const caches = { match: async () => stored, open: async () => ({ put }) };
    new Function('self', 'caches', 'fetch', read('public/sw.js'))(self, caches, async () => network);
    return async () => {
      let answer: Promise<Reply> | undefined;
      listeners['fetch']!({ request: { method: 'GET', mode: 'cors', url: 'https://jogo.test/assets/index-abc.js' }, respondWith: (p: Promise<Reply>) => (answer = p) });
      const got = await answer;
      await settle();
      return { got, stored: put.mock.calls.length };
    };
  }
  const [js, html] = [reply('text/javascript'), reply('text/html; charset=utf-8')];

  it('guarda o arquivo certo e nunca a página no lugar dele', async () => {
    expect(await worker(js)()).toEqual({ got: js, stored: 1 });
    expect((await worker(html)()).stored).toBe(0);
  });

  it('uma cópia ruim já guardada é ignorada', async () => {
    expect((await worker(js, html)()).got).toBe(js);
    expect((await worker(html, js)()).got).toBe(js);
  });
});

describe('SPEC-022 §4.3: arquivo que ainda não chegou', () => {
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); sessionStorage.clear(); });

  function boot(answers: Reply[]) {
    vi.useFakeTimers();
    const listeners: ((event: unknown) => void)[] = [];
    const win = { addEventListener: (_: string, f: (event: unknown) => void) => listeners.push(f) };
    const fetcher = vi.fn(async () => answers.shift() ?? reply('text/html'));
    const reload = vi.fn();
    const source = /<script>([\s\S]*?)<\/script>/.exec(read('index.html'))![1]!;
    new Function('window', 'fetch', 'location', source)(win, fetcher, { reload });
    return { fail: (target: unknown) => listeners[0]!({ target }), fetcher, reload };
  }
  const script = { tagName: 'SCRIPT', src: '/assets/index-abc.js' };

  it('espera o arquivo, sem a cópia guardada, e só então recarrega', async () => {
    const { fail, fetcher, reload } = boot([reply('text/html'), reply('text/javascript')]);
    fail(script);
    await settle();
    expect(reload).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(3000);
    expect([reload.mock.calls.length, fetcher.mock.calls]).toEqual([1, Array(2).fill([script.src, { cache: 'reload' }])]);
  });

  it('não fica recarregando para sempre nem liga para outros erros', async () => {
    sessionStorage.setItem('ttt2:asset-reloads', '3');
    const { fail, fetcher } = boot([]);
    fail(script);
    fail({ tagName: 'IMG', src: '/x.png' });
    fail({});
    await settle();
    expect(fetcher).not.toHaveBeenCalled();
  });
});
