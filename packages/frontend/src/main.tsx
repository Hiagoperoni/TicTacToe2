import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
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
void startI18n(saved.language).then(() =>
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  ),
);
