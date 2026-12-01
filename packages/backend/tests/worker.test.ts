import { describe, expect, it } from 'vitest';
import { MAX_TRACKED_KEYS, createWorker, opaqueKey, originAllowed } from '../src/worker';
import type { RoomEnv } from '../src/runtime/cf';

const ROOM = 'c0b00000-0000-4000-8000-0000000000aa';
const WS = { upgrade: 'websocket' };

function setup(over: Partial<RoomEnv> = {}) {
  const clock = { t: 10_000 };
  const routed: string[] = [];
  const env: RoomEnv = {
    ROOM: {
      idFromName: (name) => `id:${name}`,
      get: (id) => ({
        fetch: async () => {
          routed.push(String(id));
          return new Response('DO', { status: 200 });
        },
      }),
    },
    RESUME_SECRET: 'segredo-de-teste',
    ...over,
  };
  const worker = createWorker({ now: () => clock.t, maxTrackedKeys: 3 });
  const call = (path: string, init: RequestInit = { headers: WS }) => worker.fetch(new Request(`https://edge.test${path}`, init), env);
  return { clock, routed, call, worker };
}

describe('Worker de borda (SPEC-004 B7 · §4.1 item 8)', () => {
  it('health ⇒ 200; rota inválida ⇒ 404; tc inválido ⇒ 400; POST ⇒ 405; sem upgrade ⇒ 426', async () => {
    const ctx = setup();
    expect((await ctx.call('/health', {})).status).toBe(200);
    expect((await ctx.call('/room/nada')).status).toBe(404);
    expect((await ctx.call(`/room/${ROOM}?tc=x`)).status).toBe(400);
    expect((await ctx.call(`/room/${ROOM}`, { method: 'POST', headers: WS })).status).toBe(405);
    const noUpgrade = await ctx.call(`/room/${ROOM}`, {});
    expect(noUpgrade.status).toBe(426);
    expect(noUpgrade.headers.get('upgrade')).toBe('websocket');
    expect(ctx.routed).toEqual([]);
  });

  it('sem RESUME_SECRET ⇒ 500 (segredo nunca tem padrão no código)', async () => {
    const ctx = setup({ RESUME_SECRET: undefined });
    expect((await ctx.call(`/room/${ROOM}`)).status).toBe(500);
  });

  it('ALLOWED_ORIGINS configurado ⇒ origem fora da lista recebe 403', async () => {
    const ctx = setup({ ALLOWED_ORIGINS: 'https://ttt.example, capacitor://localhost' });
    expect((await ctx.call(`/room/${ROOM}`, { headers: { ...WS, origin: 'https://mal.example' } })).status).toBe(403);
    expect((await ctx.call(`/room/${ROOM}`, { headers: { ...WS, origin: 'capacitor://localhost' } })).status).toBe(200);
  });

  it('SPEC-008: /lobby vai ao LobbyDO do modo; sem binding ⇒ 500; POST interno ⇒ 404/405', async () => {
    const lobbyRouted: string[] = [];
    const LOBBY = { idFromName: (n: string) => `lobby-id:${n}`, get: (id: unknown) => ({ fetch: async () => (lobbyRouted.push(String(id)), new Response('LOBBY')) }) };
    const ctx = setup({ LOBBY, DEFAULT_TIME_CONTROL: 'rapid' });
    expect(await (await ctx.call('/lobby?tc=bullet')).text()).toBe('LOBBY');
    await ctx.call('/lobby');
    expect(lobbyRouted).toEqual(['lobby-id:lobby:bullet', 'lobby-id:lobby:rapid']);
    expect((await setup().call('/lobby')).status).toBe(500);
    expect((await ctx.call('/__internal/ghost-room', { method: 'POST', body: '{}' })).status).toBe(404);
    expect((await ctx.call('/lobby', { method: 'POST', headers: WS })).status).toBe(405);
    expect(ctx.routed).toEqual([]);
  });

  it('encaminha ao DO por idFromName(roomId)', async () => {
    const ctx = setup();
    const res = await ctx.call(`/room/${ROOM}`);
    expect(await res.text()).toBe('DO');
    expect(ctx.routed).toEqual([`id:${ROOM}`]);
  });

  it('6ª conexão no mesmo segundo pelo mesmo IP ⇒ 429; outro IP e o segundo seguinte passam', async () => {
    const ctx = setup();
    const from = (ip: string) => ctx.call(`/room/${ROOM}`, { headers: { ...WS, 'cf-connecting-ip': ip } });
    for (let i = 0; i < 5; i += 1) expect((await from('203.0.113.7')).status).toBe(200);
    const blocked = await from('203.0.113.7');
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get('retry-after')).toBe('1');
    expect((await from('198.51.100.1')).status).toBe(200);
    ctx.clock.t += 1_000;
    expect((await from('203.0.113.7')).status).toBe(200);
  });

  it('chave do limitador é opaca: não contém o IP e muda com o segredo', async () => {
    const k1 = await opaqueKey('s1', '203.0.113.7');
    expect(k1).toMatch(/^[0-9a-f]{32}$/);
    expect(k1).not.toContain('203');
    expect(await opaqueKey('s2', '203.0.113.7')).not.toBe(k1);
  });

  it('originAllowed: sem lista aceita tudo; com lista exige origem presente e listada', () => {
    expect(originAllowed(null, undefined)).toBe(true);
    expect(originAllowed(null, 'https://a.example')).toBe(false);
    expect(originAllowed('https://a.example', ' https://a.example ,https://b.example')).toBe(true);
  });

  it('limitador varre chaves expiradas ao atingir o teto (memória limitada)', async () => {
    expect(MAX_TRACKED_KEYS).toBe(10_000);
    const ctx = setup();
    const from = (ip: string) => ctx.call(`/room/${ROOM}`, { headers: { ...WS, 'cf-connecting-ip': ip } });
    for (let i = 0; i < 3; i += 1) await from(`10.0.0.${i}`);
    expect(ctx.worker.trackedKeys()).toBe(3);
    ctx.clock.t += 1_000;
    await from('10.0.0.9');
    expect(ctx.worker.trackedKeys()).toBe(1);
  });
});
