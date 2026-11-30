import React from 'react';
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import {
  applyValidatedBackupBundle,
  exportFullBackupBundle,
  inspectBackupImportJson,
  MAX_BACKUP_IMPORT_BYTES,
} from '@/core/storage/backupManager';
import { sharedSnapshotManager } from '@/core/snapshots/SnapshotManager';
import {
  APP_VERSION,
  installGlobalDiagnosticsListeners,
  sharedDiagnosticsService,
} from '@/core/diagnostics/DiagnosticsService';
import manifest from '@/app/manifest';
import robots from '@/app/robots';
import sitemap from '@/app/sitemap';
import LandingEntryPage from '@/app/page';
import FeaturesPage from '@/app/features/page';
import AboutPage from '@/app/about/page';
import DocsPage from '@/app/docs/page';
import PrivacyPage from '@/app/privacy/page';
import TermsPage from '@/app/terms/page';

afterEach(() => {
  cleanup();
});

describe('Phase 10 Release Readiness & Portability', () => {
  it('exports, previews, validates, and rejects malformed/oversized full workspace backups safely', async () => {
    const exported = await exportFullBackupBundle({
      workspacePrefs: {
        unitNotation: 'si-engineering',
        gridDensity: 'comfortable',
        reducedMotion: false,
        showProvisionalNotices: true,
        selectedDeviceId: 'flipper-one',
      },
    });

    expect(exported.bundle.schemaVersion).toBe(1);
    expect(exported.bundle.appVersion).toBe(APP_VERSION);
    expect(exported.bundle.product).toBe('FLIPPER LAB');

    const preview = inspectBackupImportJson(exported.json);
    expect(preview.ok).toBe(true);
    if (preview.ok) {
      expect(preview.summary.includesWorkspacePrefs).toBe(true);
      let hydrated = false;
      let selectedDevice = '';
      const applied = await applyValidatedBackupBundle(preview.bundle, {
        onHydrateStores: () => {
          hydrated = true;
        },
        onApplySelectedDevice: (id) => {
          selectedDevice = id;
        },
      });
      expect(applied.ok).toBe(true);
      expect(hydrated).toBe(true);
      expect(selectedDevice).toBe('flipper-one');
    }

    expect(inspectBackupImportJson('').ok).toBe(false);
    expect(inspectBackupImportJson('{bad json').ok).toBe(false);
    expect(inspectBackupImportJson(JSON.stringify({ schemaVersion: 99 })).ok).toBe(false);
    expect(
      inspectBackupImportJson('a'.repeat(MAX_BACKUP_IMPORT_BYTES + 1)).ok,
    ).toBe(false);
  });

  it('enforces 2 MB snapshot import guard cleanly', () => {
    const oversized = 'x'.repeat(2_000_005);
    const res = sharedSnapshotManager.validateImportJson(oversized);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error).toContain('2 MB');
    }
  });

  it('captures global browser error listeners into DiagnosticsService v1.0.0 and cleans up', () => {
    expect(APP_VERSION).toBe('1.0.0');
    sharedDiagnosticsService.clearTimeline({ confirmed: true });

    const cleanupListeners = installGlobalDiagnosticsListeners();
    window.dispatchEvent(
      new ErrorEvent('error', {
        message: 'Simulated Phase 10 UI fault',
        filename: 'app/test/fault.tsx',
        lineno: 42,
      }),
    );

    const events = sharedDiagnosticsService.listTimelineEvents({ scopeId: 'global-runtime' });
    expect(events.length).toBeGreaterThanOrEqual(1);
    expect(events[0].description).toContain('Simulated Phase 10 UI fault');
    cleanupListeners();
  });

  it('generates valid PWA manifest, robots rules, and sitemap entries', () => {
    const mf = manifest();
    expect(mf.start_url).toBe('/dashboard');
    expect(mf.theme_color).toBe('#10b981');
    expect(mf.icons?.some((i) => i.sizes === '192x192')).toBe(true);
    expect(mf.icons?.some((i) => i.sizes === '512x512' && i.purpose === 'maskable')).toBe(true);

    const rb = robots();
    const rule = Array.isArray(rb.rules) ? rb.rules[0] : rb.rules;
    expect(rule.disallow).toContain('/diagnostics');
    expect(rule.disallow).toContain('/sandbox');
    expect(rule.disallow).toContain('/settings');

    const sm = sitemap();
    const urls = sm.map((entry) => entry.url);
    expect(urls.some((u) => u.endsWith('/features'))).toBe(true);
    expect(urls.some((u) => u.endsWith('/about'))).toBe(true);
    expect(urls.some((u) => u.endsWith('/docs'))).toBe(true);
    expect(urls.some((u) => u.endsWith('/privacy'))).toBe(true);
    expect(urls.some((u) => u.endsWith('/terms'))).toBe(true);
  });

  it('renders public landing, features, about, docs, privacy, and terms pages cleanly', () => {
    render(<LandingEntryPage />);
    expect(
      screen.getByRole('heading', {
        name: /FLIPPER LAB: Embedded Hardware & Defensive Systems Simulator/i,
      }),
    ).toBeTruthy();
    cleanup();

    render(<FeaturesPage />);
    expect(screen.getByRole('heading', { name: /Capabilities & Integrated Laboratories/i })).toBeTruthy();
    cleanup();

    render(<AboutPage />);
    expect(screen.getByRole('heading', { name: /Independent Educational Hardware/i })).toBeTruthy();
    cleanup();

    render(<DocsPage />);
    expect(screen.getByRole('heading', { name: /FLIPPER LAB Guide/i })).toBeTruthy();
    cleanup();

    render(<PrivacyPage />);
    expect(screen.getByRole('heading', { name: /Local-First Privacy Architecture/i })).toBeTruthy();
    cleanup();

    render(<TermsPage />);
    expect(screen.getByRole('heading', { name: /Educational Use & Simulation Boundaries/i })).toBeTruthy();
  });
});
