"use client";

import { Download, X } from "lucide-react";
import { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_STORAGE_KEY = "garba_pwa_install_dismissed";

export function PwaRegistrar() {
  const [installEvent, setInstallEvent] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [showMobileGuide, setShowMobileGuide] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      const isLocalhost =
        window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1";

      if (isLocalhost) {
        navigator.serviceWorker
          .getRegistrations()
          .then((regs) => Promise.all(regs.map((r) => r.unregister())))
          .catch(() => {});
        if ("caches" in window) {
          caches
            .keys()
            .then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
            .catch(() => {});
        }
      } else {
        navigator.serviceWorker.register("/sw.js").catch(() => {});
      }
    }

    let active = true;
    const standaloneMode =
      window.matchMedia("(display-mode: standalone)").matches ||
      Boolean((navigator as { standalone?: boolean }).standalone);

    const ua = navigator.userAgent;
    const mobileDetected =
      /android|iphone|ipad|ipod|mobile/i.test(ua) || window.innerWidth < 768;
    const iosDetected = /iphone|ipad|ipod/i.test(ua);

    let wasDismissed = false;
    try {
      wasDismissed = localStorage.getItem(DISMISS_STORAGE_KEY) === "1";
    } catch {
      wasDismissed = false;
    }

    Promise.resolve().then(() => {
      if (!active) return;
      setIsStandalone(standaloneMode);
      setIsMobile(mobileDetected);
      setIsIos(iosDetected);
      setDismissed(wasDismissed);
    });

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      try {
        localStorage.setItem(DISMISS_STORAGE_KEY, "1");
      } catch {
        // Ignore storage errors
      }
      setDismissed(true);
      setInstallEvent(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleAppInstalled);
    return () => {
      active = false;
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  if (dismissed || isStandalone || (!installEvent && !isMobile)) {
    return null;
  }

  const handleDismiss = () => {
    try {
      localStorage.setItem(DISMISS_STORAGE_KEY, "1");
    } catch {
      // Ignore storage errors
    }
    setDismissed(true);
  };

  const handleInstall = async () => {
    if (installEvent) {
      await installEvent.prompt();
      const choice = await installEvent.userChoice;
      if (choice.outcome === "accepted") {
        handleDismiss();
      }
      setInstallEvent(null);
      return;
    }
    setShowMobileGuide((prev) => !prev);
  };

  return (
    <div className="print:hidden fixed bottom-3 left-3 right-3 z-50 rounded-xl border border-edge-warm bg-surface-elevated px-4 py-3 shadow-xl backdrop-blur-md sm:bottom-4 sm:left-auto sm:right-4 sm:max-w-sm">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1 text-sm">
          <p className="font-semibold text-ink">Install Garba Pass App</p>
          <p className="text-xs text-ink-muted">
            Quick access for passes &amp; gate scanning
          </p>
        </div>
        <button
          type="button"
          onClick={handleInstall}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-brand-ink hover:bg-brand-hover"
        >
          <Download className="h-3.5 w-3.5" />
          Install
        </button>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss install prompt"
          className="shrink-0 rounded-md p-1 text-ink-muted hover:bg-surface-muted hover:text-ink"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {showMobileGuide && !installEvent && (
        <p className="mt-2 border-t border-edge pt-2 text-[11px] font-medium text-accent">
          {isIos
            ? 'On iPhone/iPad: tap Share (↑) at the bottom, then choose "Add to Home Screen".'
            : 'On Android: open browser menu (⋮) and tap "Install app" or "Add to Home screen".'}
        </p>
      )}
    </div>
  );
}
