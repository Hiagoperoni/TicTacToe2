import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { Rescue } from './app/Rescue';
import { startI18n } from './i18n/store';
import { applyMotion } from './platform/motion';
import { registerServiceWorker } from './platform/sw-register';
import { createWebPreferences } from './platform/web-preferences';
import './styles/index.css';

const container = document.getElementById('root');
if (container === null) throw new Error('App: #root ausente no index.html');
const root = createRoot(container);

registerServiceWorker();

// A escolha fica no localStorage também no app nativo, então a leitura é imediata.
const saved = createWebPreferences().loadPreferences();
applyMotion(saved.reducedMotion);
const lab = import.meta.env.DEV ? new URLSearchParams(location.search).get('lab') : null;
void startI18n(saved.language).then(async () => {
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
});
