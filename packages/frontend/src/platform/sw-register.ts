/**
 * Registro do Service Worker PWA apenas em produção (SPEC-006 A2).
 */

export function registerServiceWorker(): void {
  const isProd = (import.meta as { readonly env?: { readonly PROD?: boolean } }).env?.PROD === true;
  if (!isProd) return;
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js').catch(() => {
      // Falha silenciosa em ambientes onde SW não é suportado (ex.: WebView file://).
    });
  });
}
