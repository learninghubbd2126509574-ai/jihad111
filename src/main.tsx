import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

if (import.meta.env.DEV) {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker
      .getRegistrations()
      .then((registrations) => {
        if (registrations.length > 0) {
          Promise.all(registrations.map((r) => r.unregister()))
            .then(() => {
              if ('caches' in window) {
                return caches
                  .keys()
                  .then((keys) => Promise.all(keys.map((k) => caches.delete(k))));
              }
            })
            .catch(() => {});
        }
      })
      .catch(() => {});
  }
} else {
  registerSW({immediate: true});
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

