'use client';

import React, { useEffect } from 'react';
import { motion } from 'motion/react';
import { SidebarNav } from '@/components/navigation/SidebarNav';
import { GlobalSearchDialog } from '@/components/navigation/GlobalSearchDialog';
import { TopBar } from '@/components/layout/TopBar';
import { PageContainer } from '@/components/layout/PageContainer';
import { TooltipProvider } from '@/components/ui/tooltip';
import { useNavigationStore } from '@/stores/useNavigationStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useDeviceRuntimeStore } from '@/stores/useDeviceRuntimeStore';
import { useFilesystemStore } from '@/stores/useFilesystemStore';
import { useAcademyStore } from '@/stores/useAcademyStore';
import { useProtocolProgressStore } from '@/stores/useProtocolProgressStore';
import { installGlobalDiagnosticsListeners } from '@/core/diagnostics/DiagnosticsService';
import { DESIGN_TOKENS } from '@/config/design-tokens';
import { cn } from '@/lib/utils';

export function AppShell({
  children,
  contextualActions,
}: {
  children: React.ReactNode;
  contextualActions?: React.ReactNode;
}) {
  const sidebarCollapsed = useNavigationStore((state) => state.sidebarCollapsed);
  const mobileNavOpen = useNavigationStore((state) => state.mobileNavOpen);
  const setMobileNavOpen = useNavigationStore((state) => state.setMobileNavOpen);
  const reducedMotion = usePreferencesStore((state) => state.reducedMotion);

  const hydratePreferences = usePreferencesStore((state) => state.hydratePreferences);
  const hydrateDeviceSettings = useDeviceRuntimeStore((state) => state.hydrateDeviceSettings);
  const tickUptime = useDeviceRuntimeStore((state) => state.tickUptime);
  const hydrateFromStorage = useFilesystemStore((state) => state.hydrateFromStorage);
  const hydrateAcademy = useAcademyStore((state) => state.hydrateAcademy);
  const hydrateProgress = useProtocolProgressStore((state) => state.hydrateProgress);

  useEffect(() => {
    hydratePreferences();
    hydrateDeviceSettings();
    hydrateFromStorage();
    hydrateAcademy();
    hydrateProgress();

    const uninstallDiagnostics = installGlobalDiagnosticsListeners();

    const intervalId = setInterval(() => {
      tickUptime();
    }, 1000);

    return () => {
      clearInterval(intervalId);
      uninstallDiagnostics();
    };
  }, [
    hydrateAcademy,
    hydrateDeviceSettings,
    hydrateFromStorage,
    hydratePreferences,
    hydrateProgress,
    tickUptime,
  ]);

  return (
    <TooltipProvider delayDuration={250}>
      <div className="min-h-screen bg-background text-foreground flex">
        <aside
          className={cn(
            'hidden lg:block shrink-0 sticky top-0 h-screen transition-[width] duration-150',
            sidebarCollapsed ? 'w-[72px]' : 'w-[260px]',
          )}
        >
          <SidebarNav collapsed={sidebarCollapsed} />
        </aside>

        {mobileNavOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-black/75"
              aria-hidden="true"
              onClick={() => setMobileNavOpen(false)}
            />
            <div className="relative z-10 w-[272px] max-w-[85vw] h-full">
              <SidebarNav onNavigate={() => setMobileNavOpen(false)} />
            </div>
          </div>
        )}

        <div className="flex flex-1 flex-col min-w-0">
          <TopBar contextualActions={contextualActions} />
          <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
            <PageContainer>
              <motion.div
                initial={reducedMotion ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: reducedMotion ? 0 : 0.15,
                  ease: DESIGN_TOKENS.motion.easeStandard,
                }}
              >
                {children}
              </motion.div>
            </PageContainer>
          </main>
        </div>
      </div>

      <GlobalSearchDialog />
    </TooltipProvider>
  );
}
