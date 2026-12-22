import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Register offline service worker (uses relative path for GitHub Pages compatibility)
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // Service worker registration skipped if unsupported
    });
  });
}

createRoot(document.getElementById('root')!).render(<App />);
