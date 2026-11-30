import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  DEFAULT_ONE_SETTINGS,
  DEFAULT_ZERO_SETTINGS,
  useDeviceRuntimeStore,
} from '@/stores/useDeviceRuntimeStore';
import { ONE_APPLICATIONS, ZERO_APPLICATIONS } from '@/core/devices/runtime/applications';

function resetRuntimeToInitial() {
  useDeviceRuntimeStore.getState().powerOnDevice('zero', true);
  useDeviceRuntimeStore.getState().powerOnDevice('one', true);
  useDeviceRuntimeStore.getState().resetZeroSettings();
  useDeviceRuntimeStore.getState().resetOneSettings();
  useDeviceRuntimeStore.getState().restartDevice('zero', true);
  useDeviceRuntimeStore.getState().restartDevice('one', true);
}

describe('Device Runtime Store (Flipper Zero & Flipper One)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetRuntimeToInitial();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('maintains independent runtime state and settings for Zero and One', () => {
    const store = useDeviceRuntimeStore.getState();

    store.zeroOpenApp('subghz');
    store.oneOpenApp('terminal-preview');
    store.updateZeroSettings({ deviceName: 'Custom Zero', brightness: 60 });

    const next = useDeviceRuntimeStore.getState();
    expect(next.zero.activeAppId).toBe('subghz');
    expect(next.one.activeAppId).toBe('terminal-preview');
    expect(next.zero.settings.deviceName).toBe('Custom Zero');
    expect(next.one.settings.deviceName).toBe(DEFAULT_ONE_SETTINGS.deviceName);
  });

  it('handles power off, power on, restart, and uptime ticks accurately', () => {
    vi.useFakeTimers();
    const store = useDeviceRuntimeStore.getState();

    store.tickUptime();
    expect(useDeviceRuntimeStore.getState().zero.status.uptimeSeconds).toBe(1);

    // Power off with transition
    store.powerOffDevice('zero', false);
    expect(useDeviceRuntimeStore.getState().zero.powerState).toBe('shutting-down');
    vi.advanceTimersByTime(500);
    expect(useDeviceRuntimeStore.getState().zero.powerState).toBe('off');

    // Uptime does not increment when powered off; navigation is blocked
    store.tickUptime();
    store.zeroOpenMenu();
    expect(useDeviceRuntimeStore.getState().zero.status.uptimeSeconds).toBe(1);
    expect(useDeviceRuntimeStore.getState().zero.screen).toBe('home-idle');
    expect(useDeviceRuntimeStore.getState().one.powerState).toBe('on');

    // Power on with transition
    store.powerOnDevice('zero', false);
    expect(useDeviceRuntimeStore.getState().zero.powerState).toBe('booting');
    vi.advanceTimersByTime(700);
    expect(useDeviceRuntimeStore.getState().zero.powerState).toBe('on');

    // Restart resets uptime to 0 and clears active app
    store.zeroOpenApp('file-browser');
    store.tickUptime();
    store.restartDevice('zero', false);
    expect(useDeviceRuntimeStore.getState().zero.powerState).toBe('restarting');
    vi.advanceTimersByTime(800);
    expect(useDeviceRuntimeStore.getState().zero.powerState).toBe('on');
    expect(useDeviceRuntimeStore.getState().zero.activeAppId).toBeNull();
    expect(useDeviceRuntimeStore.getState().zero.status.uptimeSeconds).toBe(0);
  });

  it('navigates all 12 Flipper Zero apps with D-pad, confirm, menu, and back', () => {
    const store = useDeviceRuntimeStore.getState();

    expect(ZERO_APPLICATIONS).toHaveLength(12);
    store.zeroConfirm(); // home-idle -> main-menu
    expect(useDeviceRuntimeStore.getState().zero.screen).toBe('main-menu');

    store.zeroNavigate('down');
    expect(useDeviceRuntimeStore.getState().zero.menuIndex).toBe(1); // nfc

    store.zeroConfirm(); // opens nfc
    expect(useDeviceRuntimeStore.getState().zero.screen).toBe('app-view');
    expect(useDeviceRuntimeStore.getState().zero.activeAppId).toBe('nfc');

    store.zeroBack(); // back to main-menu
    expect(useDeviceRuntimeStore.getState().zero.screen).toBe('main-menu');

    store.zeroOpenMenu(); // toggle to app-launcher
    expect(useDeviceRuntimeStore.getState().zero.screen).toBe('app-launcher');

    for (const app of ZERO_APPLICATIONS) {
      useDeviceRuntimeStore.getState().zeroOpenApp(app.id);
      expect(useDeviceRuntimeStore.getState().zero.activeAppId).toBe(app.id);
    }
  });

  it('navigates Flipper One desktop, launcher, window history stack, and all 12 apps', () => {
    const store = useDeviceRuntimeStore.getState();

    expect(ONE_APPLICATIONS).toHaveLength(12);
    store.oneOpenLauncher();
    expect(useDeviceRuntimeStore.getState().one.screen).toBe('launcher');

    store.oneOpenApp('file-manager');
    store.oneOpenApp('terminal-preview');
    expect(useDeviceRuntimeStore.getState().one.activeAppId).toBe('terminal-preview');

    store.oneBack();
    expect(useDeviceRuntimeStore.getState().one.activeAppId).toBe('file-manager');

    store.oneBack();
    expect(useDeviceRuntimeStore.getState().one.screen).toBe('desktop');

    for (const app of ONE_APPLICATIONS) {
      useDeviceRuntimeStore.getState().oneOpenApp(app.id);
      if (app.id === 'applications') {
        expect(useDeviceRuntimeStore.getState().one.screen).toBe('launcher');
      } else {
        expect(useDeviceRuntimeStore.getState().one.activeAppId).toBe(app.id);
      }
    }
  });

  it('persists device settings to localStorage and restores defaults cleanly', () => {
    const store = useDeviceRuntimeStore.getState();
    store.updateZeroSettings({
      brightness: 42,
      displayTheme: 'phosphor-green',
      soundEnabled: true,
      hapticEnabled: false,
      language: 'fr',
      deviceName: 'Bench Zero',
    });
    store.updateOneSettings({
      brightness: 70,
      displayTheme: 'midnight-cyan',
      language: 'de',
      deviceName: 'Bench One',
    });

    // Clear in-memory settings and re-hydrate from localStorage
    useDeviceRuntimeStore.setState((state) => ({
      zero: { ...state.zero, settings: DEFAULT_ZERO_SETTINGS },
      one: { ...state.one, settings: DEFAULT_ONE_SETTINGS },
    }));

    useDeviceRuntimeStore.getState().hydrateDeviceSettings();
    const hydrated = useDeviceRuntimeStore.getState();
    expect(hydrated.zero.settings).toMatchObject({
      brightness: 42,
      displayTheme: 'phosphor-green',
      soundEnabled: true,
      hapticEnabled: false,
      language: 'fr',
      deviceName: 'Bench Zero',
    });
    expect(hydrated.one.settings).toMatchObject({
      brightness: 70,
      displayTheme: 'midnight-cyan',
      language: 'de',
      deviceName: 'Bench One',
    });

    hydrated.resetZeroSettings();
    expect(useDeviceRuntimeStore.getState().zero.settings).toEqual(DEFAULT_ZERO_SETTINGS);
    expect(useDeviceRuntimeStore.getState().one.settings.deviceName).toBe('Bench One');
  });
});
