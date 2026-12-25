import React from 'react';
import { logError } from '../lib/errorLog';

/** Restarts the interface after a rendering error; otherwise the driver would face a black screen. */
export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { failed: boolean }
> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override componentDidCatch(error: Error, info: React.ErrorInfo) {
    logError('render', `${error.stack ?? error.message}\n${info.componentStack ?? ''}`);
    window.setTimeout(() => window.location.reload(), 5000);
  }

  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center gap-4 bg-black text-white">
        <div className="text-lg font-semibold">Wystąpił błąd · Something went wrong</div>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="px-6 min-h-[52px] rounded-lg bg-blue-600 text-base font-semibold"
        >
          Uruchom ponownie · Restart
        </button>
      </div>
    );
  }
}
