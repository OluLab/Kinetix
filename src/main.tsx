import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { seedIfEmpty } from './db/seed';
import { registerSW } from 'virtual:pwa-register';

// Service worker: caches the app so it opens offline from the Home Screen.
registerSW({ immediate: true });

seedIfEmpty()
  .catch((e) => console.error('Seeding failed', e))
  .finally(() => {
    createRoot(document.getElementById('root')!).render(
      <StrictMode>
        <App />
      </StrictMode>,
    );
  });
