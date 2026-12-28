// @vitest-environment jsdom
import { Capacitor } from '@capacitor/core';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../src/App';
import { SITE_URL, pageHref } from '../../src/platform/page-url';
import { browserShareEnv } from '../../src/replay/share-replay';
import { FakeAi } from '../../src/mocks/fake-ai';

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('SPEC-037: dentro do aplicativo', () => {
  it('S5: modo trancado some, e na web continua com o cadeado', () => {
    const native = vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);
    render(<App locked={['online']} ai={new FakeAi()} />);
    expect([screen.queryByTestId('locked-online'), screen.queryByTestId('open-online')]).toEqual([null, null]);
    expect(screen.getByTestId('open-classic')).toBeTruthy();
    cleanup();
    native.mockReturnValue(false);
    render(<App locked={['online']} ai={new FakeAi()} />);
    expect(screen.getByTestId('locked-online')).toBeTruthy();
  });

  it('S6: o link compartilhado é o do site, não o do aplicativo', () => {
    expect(pageHref()).toBe(window.location.href);
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);
    expect([pageHref(), browserShareEnv().href]).toEqual([SITE_URL, SITE_URL]);
  });
});
