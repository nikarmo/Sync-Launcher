import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { ErrorBoundary } from './components/ErrorBoundary';
import { installErrorLogging } from './lib/errorLog';
import { notifyGmpQuotaExceeded } from './utils/navHandoff';

const isMapsQuotaMessage = (msg: string): boolean => {
  const upper = msg.toUpperCase();
  return (
    upper.includes('OVERQUOTAMAPERROR') ||
    upper.includes('QUOTAEXCEEDEDERROR') ||
    upper.includes('MAPS DEMO KEY LIMIT REACHED') ||
    upper.includes('DAILY QUOTA FOR MAPS')
  );
};

// Google Maps Platform Tier 1 quota/auth detection (module root before React render)
(window as unknown as { gm_authFailure?: () => void }).gm_authFailure = () => {
  notifyGmpQuotaExceeded();
};

const origConsoleError = console.error;
console.error = (...args: unknown[]) => {
  origConsoleError.apply(console, args);
  const msg = args.map((a) => String(a)).join(' ');
  if (isMapsQuotaMessage(msg)) {
    notifyGmpQuotaExceeded();
  }
};

const origConsoleWarn = console.warn;
console.warn = (...args: unknown[]) => {
  origConsoleWarn.apply(console, args);
  const msg = args.map((a) => String(a)).join(' ');
  if (isMapsQuotaMessage(msg)) {
    notifyGmpQuotaExceeded();
  }
};

installErrorLogging();

window.addEventListener('error', (event: ErrorEvent) => {
  const msg = String(event.message || '');
  if (isMapsQuotaMessage(msg)) {
    notifyGmpQuotaExceeded();
  }
});

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
