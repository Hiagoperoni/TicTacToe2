import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { Rescue } from './app/Rescue';
import { startI18n } from './i18n/store';
import { openDeviceStorage } from './platform/device-storage';
import { isNativeApp, nativeStore } from './platform/native-store';
import { applyMotion } from './platform/motion';
import { registerServiceWorker } from './platform/sw-register';
import { createWebPreferences } from './platform/web-preferences';
import './styles/index.css';

const container = document.getElementById('root');
if (container === null) throw new Error('App: #root ausente no index.html');
const root = createRoot(container);

// No aplicativo, os arquivos já vêm dentro dele (SPEC-037 S7).
if (!isNativeApp()) registerServiceWorker();
else document.documentElement.dataset.native = 'true';

const lab = import.meta.env.DEV ? new URLSearchParams(location.search).get('lab') : null;
/** Primeiro o que está salvo (no aplicativo, a cópia nativa pode repor a do navegador); depois a primeira tela. */
async function start(): Promise<void> {
  await openDeviceStorage(nativeStore());
  const saved = createWebPreferences().loadPreferences();
  applyMotion(saved.reducedMotion);
  await startI18n(saved.language);
  // Bancada de cenas (SPEC-030 §2.6): só no ambiente de desenvolvimento, em `/?lab`.
  if (import.meta.env.DEV && lab !== null) {
    const { openLab } = await import('./dev/open');
    return openLab(root, lab);
  }
  root.render(
    <StrictMode>
      <Rescue>
        <App />
      </Rescue>
    </StrictMode>,
  );
}
void start();
