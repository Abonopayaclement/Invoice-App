import React, { useState } from 'react';
import { Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  // Suppress button when already running as an installed standalone app
  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Smartphone className="w-3.5 h-3.5 text-blue-700" />
        Install App
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/45 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-xl border border-slate-200 p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Install Invoice App for offline use
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Runs directly on your phone or computer with zero account needed and full offline storage.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install instructions"
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2.5 text-xs text-slate-700 leading-relaxed border-t border-slate-100 pt-4">
                <li>
                  <span className="font-semibold text-slate-900">1.</span> Open this app directly in{' '}
                  <span className="font-medium text-slate-900">Safari</span> on your iPhone or iPad.
                </li>
                <li>
                  <span className="font-semibold text-slate-900">2.</span> Tap the{' '}
                  <span className="font-medium text-slate-900">Share</span> button in the bottom toolbar.
                </li>
                <li>
                  <span className="font-semibold text-slate-900">3.</span> Scroll down and tap{' '}
                  <span className="font-medium text-slate-900">Add to Home Screen</span>, then tap Add.
                </li>
              </ol>
            ) : (
              <ol className="space-y-2.5 text-xs text-slate-700 leading-relaxed border-t border-slate-100 pt-4">
                <li>
                  <span className="font-semibold text-slate-900">1.</span> Open the app link directly in{' '}
                  <span className="font-medium text-slate-900">Chrome</span> or{' '}
                  <span className="font-medium text-slate-900">Edge</span> on Android or desktop.
                </li>
                <li>
                  <span className="font-semibold text-slate-900">2.</span> Tap the browser menu (three dots) or the install icon in the address bar.
                </li>
                <li>
                  <span className="font-semibold text-slate-900">3.</span> Choose{' '}
                  <span className="font-medium text-slate-900">Install app</span> (or{' '}
                  <span className="font-medium text-slate-900">Add to Home screen</span>). Once installed, it opens like a native app and works completely offline.
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full py-2.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};
