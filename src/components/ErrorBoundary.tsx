import React from 'react';
import { Home, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error('Puzzle World caught error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-sky-50">
          <div className="max-w-md w-full bg-white rounded-3xl p-8 text-center shadow-[0_10px_0_rgba(37,99,235,0.16)] border-2 border-sky-200">
            <h1 className="font-display text-3xl font-bold text-blue-700 mb-3">Oops! Let&apos;s Reload</h1>
            <p className="text-slate-600 mb-6 font-semibold">
              A puzzle piece slipped out of place. Tap below to get right back to playing!
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                onClick={() => this.setState({ hasError: false })}
                className="btn-3d inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-blue-600 text-white font-display font-semibold shadow-[0_4px_0_#1D4ED8] cursor-pointer"
              >
                <RotateCcw className="w-5 h-5" />
                Try Again
              </button>
              <button
                onClick={() => window.location.reload()}
                className="btn-3d inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-amber-400 text-slate-900 font-display font-semibold shadow-[0_4px_0_#D97706] cursor-pointer"
              >
                <Home className="w-5 h-5" />
                Home
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
