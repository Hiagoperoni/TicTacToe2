// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { createPlatform } from '../../src/platform/create-platform';

describe('PlatformBridge (SPEC-006 B2)', () => {
  it('em ambiente web retorna isNative=false e sincroniza meta theme-color', () => {
    const meta = document.createElement('meta');
    meta.name = 'theme-color';
    meta.content = '#F6F7FA';
    document.head.appendChild(meta);

    const platform = createPlatform(() => true);
    expect(platform.isNative).toBe(false);

    platform.syncSystemTheme('dark');
    expect(meta.content).toBe('#0D1117');

    platform.syncSystemTheme('light');
    expect(meta.content).toBe('#F6F7FA');

    const cleanup = platform.onHardwareBack(() => true);
    expect(() => cleanup()).not.toThrow();
    meta.remove();
  });
});
