import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import {ErrorBoundary} from './ui/components/ErrorBoundary';
import {CommunityProvider} from './ui/context/CommunityContext';

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <CommunityProvider>
      <App />
    </CommunityProvider>
  </ErrorBoundary>,
);
