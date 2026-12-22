import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        onClick={install}
        className={`btn-3d inline-flex items-center gap-2 rounded-2xl bg-amber-400 text-slate-900 font-display font-bold shadow-[0_4px_0_#D97706] cursor-pointer whitespace-nowrap shrink-0 ${
          compact ? 'px-3 py-2 text-xs' : 'px-4 py-2 text-sm'
        }`}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          onClick={() => setShowIOSGuide(true)}
          className="btn-3d inline-flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-amber-400 text-slate-900 font-display font-bold text-xs shadow-[0_4px_0_#D97706] cursor-pointer whitespace-nowrap shrink-0"
        >
          <Smartphone className="w-4 h-4 shrink-0" />
          <span>Install</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
            <div className="animate-pop-in w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl border-2 border-sky-200">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-display text-xl font-bold text-blue-700">Install Puzzle World</h3>
                <button
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close install instructions"
                  className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="text-slate-600 text-sm font-semibold leading-relaxed mb-4">
                Play offline anytime from your home screen:
              </p>
              <ol className="space-y-2 text-sm text-slate-700 font-semibold list-decimal list-inside mb-5">
                <li>Tap the <strong>Share</strong> button in Safari.</li>
                <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                <li>Tap <strong>Add</strong> to install Puzzle World.</li>
              </ol>
              <button
                onClick={() => setShowIOSGuide(false)}
                className="btn-3d w-full py-2.5 rounded-2xl bg-blue-600 text-white font-display font-bold shadow-[0_4px_0_#1D4ED8] cursor-pointer"
              >
                Got It
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
