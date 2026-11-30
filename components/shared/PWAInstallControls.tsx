'use client';

import '@/lib/zodConfig';
import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { Download, WifiOff } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

function subscribeStandalone(callback: () => void): () => void {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {};
  const mq = window.matchMedia('(display-mode: standalone)');
  mq.addEventListener?.('change', callback);
  return () => mq.removeEventListener?.('change', callback);
}

function getStandaloneSnapshot(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(display-mode: standalone)').matches;
}

function subscribeOnlineStatus(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('online', callback);
  window.addEventListener('offline', callback);
  return () => {
    window.removeEventListener('online', callback);
    window.removeEventListener('offline', callback);
  };
}

function getOfflineSnapshot(): boolean {
  if (typeof window === 'undefined') return false;
  return !window.navigator.onLine;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installedDuringSession, setInstalledDuringSession] = useState(false);
  const isStandalone = useSyncExternalStore(
    subscribeStandalone,
    getStandaloneSnapshot,
    () => false,
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;

    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
      navigator.serviceWorker
        .register('/sw.js', { scope: '/' })
        .catch(() => undefined);
    }

    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const onAppInstalled = () => {
      setInstalledDuringSession(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  const installApp = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    return outcome === 'accepted';
  };

  const isInstalled = isStandalone || installedDuringSession;

  return {
    canInstall: Boolean(deferredPrompt) && !isInstalled,
    isInstalled,
    installApp,
  };
}

export function PWAInstallButton({ compact = false }: { compact?: boolean }) {
  const { canInstall, isInstalled, installApp } = usePWAInstall();

  if (isInstalled || !canInstall) return null;

  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      onClick={() => void installApp()}
      aria-label="Install FLIPPER LAB app"
      className="whitespace-nowrap shrink-0"
    >
      <Download className="h-3.5 w-3.5 text-emerald-400" />
      <span>{compact ? 'Install' : 'Install App'}</span>
    </Button>
  );
}

export function OfflineIndicator() {
  const offline = useSyncExternalStore(
    subscribeOnlineStatus,
    getOfflineSnapshot,
    () => false,
  );

  if (!offline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 right-4 z-50 rounded-md border border-amber-500/50 bg-card px-3.5 py-2 text-xs text-amber-300 shadow-lg flex items-center gap-2"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>Offline mode — browser-local simulations and storage remain active.</span>
    </div>
  );
}
