import { StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/fraunces/full.css';
import '@fontsource-variable/fraunces/full-italic.css';
import '@fontsource/work-sans/400.css';
import '@fontsource/work-sans/500.css';
import '@fontsource/work-sans/600.css';
import '@fontsource/work-sans/700.css';
import 'leaflet/dist/leaflet.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/layout.css';
import './styles/components.css';
import './styles/map.css';
import './styles/site.css';
import { AcervoProvider } from './dados/AcervoContext';
import { ToastProvider } from './contexts/ToastContext';
import { Loading } from './components/ui';
import { App } from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ToastProvider>
      <AcervoProvider>
        <Suspense fallback={<Loading />}>
          <App />
        </Suspense>
      </AcervoProvider>
    </ToastProvider>
  </StrictMode>,
);
