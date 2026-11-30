'use client';

import { create } from 'zustand';
import {
  DeviceLanguage,
  DevicePowerState,
  OneAppId,
  OneDeviceSettings,
  OneDisplayTheme,
  OneScreenMode,
  PersistedDeviceSettingsBundle,
  PersistedDeviceSettingsBundleSchema,
  SyntheticDeviceStatus,
  ZeroAppId,
  ZeroDeviceSettings,
  ZeroDisplayTheme,
  ZeroScreenMode,
} from '@/core/devices/runtime/types';
import { ONE_APPLICATIONS, ZERO_APPLICATIONS } from '@/core/devices/runtime/applications';
import { playSimulatedClickSound } from '@/core/devices/runtime/feedback';
import { readPersistedJson, writePersistedJson } from '@/core/storage/localPersistence';
import { syncDevicePowerToEngine } from '@/core/simulation/adapters/ReactIntegration';

const DEVICE_SETTINGS_KEY = 'flipper_lab_device_settings_v1';

export const DEFAULT_ZERO_SETTINGS: ZeroDeviceSettings = {
  brightness: 88,
  displayTheme: 'phosphor-amber',
  soundEnabled: false,
  hapticEnabled: true,
  language: 'en',
  deviceName: 'Flipper Zero Sim',
};

export const DEFAULT_ONE_SETTINGS: OneDeviceSettings = {
  brightness: 92,
  displayTheme: 'graphite-emerald',
  soundEnabled: false,
  hapticEnabled: true,
  language: 'en',
  deviceName: 'Flipper One Sim',
};

const DEFAULT_SETTINGS_BUNDLE: PersistedDeviceSettingsBundle = {
  version: 1,
  zero: DEFAULT_ZERO_SETTINGS,
  one: DEFAULT_ONE_SETTINGS,
};

function persistBundle(zero: ZeroDeviceSettings, one: OneDeviceSettings): void {
  writePersistedJson(DEVICE_SETTINGS_KEY, PersistedDeviceSettingsBundleSchema, {
    version: 1,
    zero,
    one,
  });
}

export interface ZeroRuntimeSlice {
  powerState: DevicePowerState;
  screen: ZeroScreenMode;
  menuIndex: number;
  activeAppId: ZeroAppId | null;
  lastFeedbackLabel: string | null;
  hapticPulseCount: number;
  settings: ZeroDeviceSettings;
  status: SyntheticDeviceStatus;
}

export interface OneRuntimeSlice {
  powerState: DevicePowerState;
  screen: OneScreenMode;
  selectedIndex: number;
  activeAppId: OneAppId | null;
  history: OneAppId[];
  lastFeedbackLabel: string | null;
  hapticPulseCount: number;
  settings: OneDeviceSettings;
  status: SyntheticDeviceStatus;
}

export interface DeviceRuntimeStoreState {
  hydrated: boolean;
  zero: ZeroRuntimeSlice;
  one: OneRuntimeSlice;
  hydrateDeviceSettings: () => void;
  tickUptime: () => void;

  // Power actions
  powerOnDevice: (device: 'zero' | 'one', instant?: boolean) => void;
  powerOffDevice: (device: 'zero' | 'one', instant?: boolean) => void;
  restartDevice: (device: 'zero' | 'one', instant?: boolean) => void;
  toggleCharging: (device: 'zero' | 'one') => void;

  // Zero navigation actions
  zeroNavigate: (direction: 'up' | 'down' | 'left' | 'right') => void;
  zeroConfirm: () => void;
  zeroBack: () => void;
  zeroOpenMenu: () => void;
  zeroOpenApp: (appId: ZeroAppId) => void;

  // One navigation actions
  oneNavigate: (direction: 'up' | 'down' | 'left' | 'right') => void;
  oneConfirm: () => void;
  oneBack: () => void;
  oneOpenLauncher: () => void;
  oneOpenDesktop: () => void;
  oneOpenApp: (appId: OneAppId) => void;

  // Device settings actions
  updateZeroSettings: (patch: Partial<ZeroDeviceSettings>) => void;
  resetZeroSettings: () => void;
  updateOneSettings: (patch: Partial<OneDeviceSettings>) => void;
  resetOneSettings: () => void;
}

const powerTimers: Record<'zero' | 'one', ReturnType<typeof setTimeout> | null> = {
  zero: null,
  one: null,
};

function clearDeviceTimer(device: 'zero' | 'one') {
  const existing = powerTimers[device];
  if (existing) {
    clearTimeout(existing);
    powerTimers[device] = null;
  }
}

export const LANGUAGE_LABELS: Record<DeviceLanguage, string> = {
  en: 'English',
  fr: 'Français (UI Foundation)',
  de: 'Deutsch (UI Foundation)',
  es: 'Español (UI Foundation)',
};

export const ZERO_THEME_LABELS: Record<ZeroDisplayTheme, string> = {
  'phosphor-amber': 'Amber Backlight',
  'phosphor-green': 'Phosphor Green',
  'high-contrast': 'High Contrast Mono',
};

export const ONE_THEME_LABELS: Record<OneDisplayTheme, string> = {
  'graphite-emerald': 'Graphite Emerald',
  'midnight-cyan': 'Midnight Cyan',
  'slate-contrast': 'Slate Contrast',
};

export const useDeviceRuntimeStore = create<DeviceRuntimeStoreState>((set, get) => ({
  hydrated: false,

  zero: {
    powerState: 'on',
    screen: 'home-idle',
    menuIndex: 0,
    activeAppId: null,
    lastFeedbackLabel: null,
    hapticPulseCount: 0,
    settings: DEFAULT_ZERO_SETTINGS,
    status: {
      batteryPercent: 84,
      isCharging: false,
      uptimeSeconds: 142,
      firmwareLabel: 'SimFW 0.102-EDU',
      storageCapacityBytes: 262144,
      simulatedLabel: 'Simulated Device Telemetry',
    },
  },

  one: {
    powerState: 'on',
    screen: 'desktop',
    selectedIndex: 0,
    activeAppId: null,
    history: [],
    lastFeedbackLabel: null,
    hapticPulseCount: 0,
    settings: DEFAULT_ONE_SETTINGS,
    status: {
      batteryPercent: 91,
      isCharging: false,
      uptimeSeconds: 318,
      firmwareLabel: 'SimOS 1.0-EDU (Provisional)',
      storageCapacityBytes: 1048576,
      simulatedLabel: 'Simulated Device Telemetry',
    },
  },

  hydrateDeviceSettings: () => {
    const bundle = readPersistedJson(
      DEVICE_SETTINGS_KEY,
      PersistedDeviceSettingsBundleSchema,
      DEFAULT_SETTINGS_BUNDLE,
    );
    set((state) => ({
      hydrated: true,
      zero: { ...state.zero, settings: bundle.zero },
      one: { ...state.one, settings: bundle.one },
    }));
  },

  tickUptime: () => {
    set((state) => ({
      zero:
        state.zero.powerState === 'on'
          ? {
              ...state.zero,
              status: {
                ...state.zero.status,
                uptimeSeconds: state.zero.status.uptimeSeconds + 1,
              },
            }
          : state.zero,
      one:
        state.one.powerState === 'on'
          ? {
              ...state.one,
              status: {
                ...state.one.status,
                uptimeSeconds: state.one.status.uptimeSeconds + 1,
              },
            }
          : state.one,
    }));
  },

  powerOnDevice: (device, instant = false) => {
    clearDeviceTimer(device);
    const currentPower = get()[device].powerState;
    if (currentPower === 'on') return;

    const settings = get()[device].settings;
    playSimulatedClickSound(settings.soundEnabled);

    if (instant) {
      syncDevicePowerToEngine(device === 'zero' ? 'flipper-zero' : 'flipper-one', 'on', true);
      set((state) => ({
        [device]: {
          ...state[device],
          powerState: 'on',
          screen: device === 'zero' ? 'home-idle' : 'desktop',
          activeAppId: null,
          lastFeedbackLabel: 'Power On',
        },
      }));
      return;
    }

    syncDevicePowerToEngine(device === 'zero' ? 'flipper-zero' : 'flipper-one', 'booting', false);
    set((state) => ({
      [device]: {
        ...state[device],
        powerState: 'booting',
        lastFeedbackLabel: 'Booting...',
      },
    }));

    powerTimers[device] = setTimeout(() => {
      syncDevicePowerToEngine(device === 'zero' ? 'flipper-zero' : 'flipper-one', 'on', false);
      set((state) => ({
        [device]: {
          ...state[device],
          powerState: 'on',
          screen: device === 'zero' ? 'home-idle' : 'desktop',
          activeAppId: null,
          lastFeedbackLabel: 'Ready',
        },
      }));
    }, 650);
  },

  powerOffDevice: (device, instant = false) => {
    clearDeviceTimer(device);
    const currentPower = get()[device].powerState;
    if (currentPower === 'off') return;

    const settings = get()[device].settings;
    playSimulatedClickSound(settings.soundEnabled);

    if (instant) {
      syncDevicePowerToEngine(device === 'zero' ? 'flipper-zero' : 'flipper-one', 'off', true);
      set((state) => ({
        [device]: {
          ...state[device],
          powerState: 'off',
          activeAppId: null,
          screen: device === 'zero' ? 'home-idle' : 'desktop',
          lastFeedbackLabel: 'Powered Off',
        },
      }));
      return;
    }

    syncDevicePowerToEngine(device === 'zero' ? 'flipper-zero' : 'flipper-one', 'shutting-down', false);
    set((state) => ({
      [device]: {
        ...state[device],
        powerState: 'shutting-down',
        lastFeedbackLabel: 'Shutting down...',
      },
    }));

    powerTimers[device] = setTimeout(() => {
      syncDevicePowerToEngine(device === 'zero' ? 'flipper-zero' : 'flipper-one', 'off', false);
      set((state) => ({
        [device]: {
          ...state[device],
          powerState: 'off',
          activeAppId: null,
          screen: device === 'zero' ? 'home-idle' : 'desktop',
          lastFeedbackLabel: 'Powered Off',
        },
      }));
    }, 480);
  },

  restartDevice: (device, instant = false) => {
    clearDeviceTimer(device);
    const settings = get()[device].settings;
    playSimulatedClickSound(settings.soundEnabled);

    if (instant) {
      syncDevicePowerToEngine(device === 'zero' ? 'flipper-zero' : 'flipper-one', 'restarting', true);
      syncDevicePowerToEngine(device === 'zero' ? 'flipper-zero' : 'flipper-one', 'on', true);
      set((state) => ({
        [device]: {
          ...state[device],
          powerState: 'on',
          screen: device === 'zero' ? 'home-idle' : 'desktop',
          menuIndex: 0,
          selectedIndex: 0,
          activeAppId: null,
          history: [],
          status: {
            ...state[device].status,
            uptimeSeconds: 0,
          },
          lastFeedbackLabel: 'Restarted',
        },
      }));
      return;
    }

    syncDevicePowerToEngine(device === 'zero' ? 'flipper-zero' : 'flipper-one', 'restarting', false);
    set((state) => ({
      [device]: {
        ...state[device],
        powerState: 'restarting',
        activeAppId: null,
        lastFeedbackLabel: 'Restarting...',
      },
    }));

    powerTimers[device] = setTimeout(() => {
      syncDevicePowerToEngine(device === 'zero' ? 'flipper-zero' : 'flipper-one', 'on', false);
      set((state) => ({
        [device]: {
          ...state[device],
          powerState: 'on',
          screen: device === 'zero' ? 'home-idle' : 'desktop',
          activeAppId: null,
          status: {
            ...state[device].status,
            uptimeSeconds: 0,
          },
          lastFeedbackLabel: 'Boot Complete',
        },
      }));
    }, 750);
  },

  toggleCharging: (device) => {
    set((state) => ({
      [device]: {
        ...state[device],
        status: {
          ...state[device].status,
          isCharging: !state[device].status.isCharging,
        },
      },
    }));
  },

  zeroNavigate: (direction) => {
    const { zero } = get();
    if (zero.powerState !== 'on') return;
    playSimulatedClickSound(zero.settings.soundEnabled);

    const pulse = zero.settings.hapticEnabled ? zero.hapticPulseCount + 1 : zero.hapticPulseCount;
    const total = ZERO_APPLICATIONS.length;

    if (zero.screen === 'home-idle') {
      if (direction === 'down' || direction === 'right') {
        set({
          zero: {
            ...zero,
            screen: 'main-menu',
            menuIndex: 0,
            hapticPulseCount: pulse,
            lastFeedbackLabel: 'Main Menu',
          },
        });
      } else if (direction === 'up' || direction === 'left') {
        set({
          zero: {
            ...zero,
            screen: 'app-launcher',
            menuIndex: 0,
            hapticPulseCount: pulse,
            lastFeedbackLabel: 'App Launcher',
          },
        });
      }
      return;
    }

    if (zero.screen === 'main-menu' || zero.screen === 'app-launcher') {
      const delta = direction === 'down' || direction === 'right' ? 1 : -1;
      const nextIndex = (zero.menuIndex + delta + total) % total;
      set({
        zero: {
          ...zero,
          menuIndex: nextIndex,
          hapticPulseCount: pulse,
          lastFeedbackLabel: ZERO_APPLICATIONS[nextIndex].shortLabel,
        },
      });
    }
  },

  zeroConfirm: () => {
    const { zero } = get();
    if (zero.powerState !== 'on') return;
    playSimulatedClickSound(zero.settings.soundEnabled);
    const pulse = zero.settings.hapticEnabled ? zero.hapticPulseCount + 1 : zero.hapticPulseCount;

    if (zero.screen === 'home-idle') {
      set({
        zero: {
          ...zero,
          screen: 'main-menu',
          hapticPulseCount: pulse,
          lastFeedbackLabel: 'Opened Menu',
        },
      });
      return;
    }

    if (zero.screen === 'main-menu' || zero.screen === 'app-launcher') {
      const target = ZERO_APPLICATIONS[zero.menuIndex] ?? ZERO_APPLICATIONS[0];
      set({
        zero: {
          ...zero,
          screen: 'app-view',
          activeAppId: target.id,
          hapticPulseCount: pulse,
          lastFeedbackLabel: `Opened ${target.shortLabel}`,
        },
      });
    }
  },

  zeroBack: () => {
    const { zero } = get();
    if (zero.powerState !== 'on') return;
    playSimulatedClickSound(zero.settings.soundEnabled);
    const pulse = zero.settings.hapticEnabled ? zero.hapticPulseCount + 1 : zero.hapticPulseCount;

    if (zero.screen === 'app-view') {
      set({
        zero: {
          ...zero,
          screen: 'main-menu',
          activeAppId: null,
          hapticPulseCount: pulse,
          lastFeedbackLabel: 'Back to Menu',
        },
      });
      return;
    }

    if (zero.screen === 'main-menu' || zero.screen === 'app-launcher') {
      set({
        zero: {
          ...zero,
          screen: 'home-idle',
          activeAppId: null,
          hapticPulseCount: pulse,
          lastFeedbackLabel: 'Home Screen',
        },
      });
    }
  },

  zeroOpenMenu: () => {
    const { zero } = get();
    if (zero.powerState !== 'on') return;
    playSimulatedClickSound(zero.settings.soundEnabled);
    set({
      zero: {
        ...zero,
        screen: zero.screen === 'app-launcher' ? 'main-menu' : 'app-launcher',
        activeAppId: null,
        lastFeedbackLabel: zero.screen === 'app-launcher' ? 'Main Menu' : 'App Launcher',
      },
    });
  },

  zeroOpenApp: (appId) => {
    const { zero } = get();
    if (zero.powerState !== 'on') return;
    playSimulatedClickSound(zero.settings.soundEnabled);
    const index = ZERO_APPLICATIONS.findIndex((a) => a.id === appId);
    const pulse = zero.settings.hapticEnabled ? zero.hapticPulseCount + 1 : zero.hapticPulseCount;
    set({
      zero: {
        ...zero,
        screen: 'app-view',
        activeAppId: appId,
        menuIndex: index >= 0 ? index : zero.menuIndex,
        hapticPulseCount: pulse,
        lastFeedbackLabel: `Opened ${ZERO_APPLICATIONS[index >= 0 ? index : 0].shortLabel}`,
      },
    });
  },

  oneNavigate: (direction) => {
    const { one } = get();
    if (one.powerState !== 'on') return;
    playSimulatedClickSound(one.settings.soundEnabled);
    const pulse = one.settings.hapticEnabled ? one.hapticPulseCount + 1 : one.hapticPulseCount;
    const total = ONE_APPLICATIONS.length;
    const step =
      direction === 'right' ? 1 : direction === 'left' ? -1 : direction === 'down' ? 4 : -4;
    const nextIndex = (one.selectedIndex + step + total) % total;
    set({
      one: {
        ...one,
        selectedIndex: nextIndex,
        hapticPulseCount: pulse,
        lastFeedbackLabel: ONE_APPLICATIONS[nextIndex].shortLabel,
      },
    });
  },

  oneConfirm: () => {
    const { one } = get();
    if (one.powerState !== 'on') return;
    playSimulatedClickSound(one.settings.soundEnabled);
    const target = ONE_APPLICATIONS[one.selectedIndex] ?? ONE_APPLICATIONS[0];
    get().oneOpenApp(target.id);
  },

  oneBack: () => {
    const { one } = get();
    if (one.powerState !== 'on') return;
    playSimulatedClickSound(one.settings.soundEnabled);
    const pulse = one.settings.hapticEnabled ? one.hapticPulseCount + 1 : one.hapticPulseCount;

    if (one.screen === 'app-window') {
      const nextHistory = one.history.slice(0, -1);
      const previousApp = nextHistory[nextHistory.length - 1] ?? null;
      set({
        one: {
          ...one,
          screen: previousApp ? 'app-window' : 'desktop',
          activeAppId: previousApp,
          history: nextHistory,
          hapticPulseCount: pulse,
          lastFeedbackLabel: previousApp ? 'Previous Panel' : 'Desktop',
        },
      });
      return;
    }

    if (one.screen === 'launcher') {
      set({
        one: {
          ...one,
          screen: 'desktop',
          hapticPulseCount: pulse,
          lastFeedbackLabel: 'Desktop',
        },
      });
    }
  },

  oneOpenLauncher: () => {
    const { one } = get();
    if (one.powerState !== 'on') return;
    playSimulatedClickSound(one.settings.soundEnabled);
    set({
      one: {
        ...one,
        screen: 'launcher',
        activeAppId: null,
        lastFeedbackLabel: 'Applications',
      },
    });
  },

  oneOpenDesktop: () => {
    const { one } = get();
    if (one.powerState !== 'on') return;
    playSimulatedClickSound(one.settings.soundEnabled);
    set({
      one: {
        ...one,
        screen: 'desktop',
        activeAppId: null,
        history: [],
        lastFeedbackLabel: 'Desktop',
      },
    });
  },

  oneOpenApp: (appId) => {
    const { one } = get();
    if (one.powerState !== 'on') return;
    playSimulatedClickSound(one.settings.soundEnabled);
    const index = ONE_APPLICATIONS.findIndex((a) => a.id === appId);
    const pulse = one.settings.hapticEnabled ? one.hapticPulseCount + 1 : one.hapticPulseCount;

    if (appId === 'applications') {
      set({
        one: {
          ...one,
          screen: 'launcher',
          activeAppId: null,
          selectedIndex: index >= 0 ? index : one.selectedIndex,
          hapticPulseCount: pulse,
          lastFeedbackLabel: 'Applications',
        },
      });
      return;
    }

    const nextHistory =
      one.activeAppId === appId ? one.history : [...one.history, appId].slice(-12);

    set({
      one: {
        ...one,
        screen: 'app-window',
        activeAppId: appId,
        history: nextHistory,
        selectedIndex: index >= 0 ? index : one.selectedIndex,
        hapticPulseCount: pulse,
        lastFeedbackLabel: `Opened ${ONE_APPLICATIONS[index >= 0 ? index : 0].shortLabel}`,
      },
    });
  },

  updateZeroSettings: (patch) => {
    const { zero, one } = get();
    const nextZeroSettings: ZeroDeviceSettings = {
      ...zero.settings,
      ...patch,
      brightness: Math.min(100, Math.max(20, patch.brightness ?? zero.settings.brightness)),
      deviceName: (patch.deviceName ?? zero.settings.deviceName).slice(0, 32) || 'Flipper Zero Sim',
    };
    persistBundle(nextZeroSettings, one.settings);
    set({
      zero: {
        ...zero,
        settings: nextZeroSettings,
      },
    });
  },

  resetZeroSettings: () => {
    const { zero, one } = get();
    persistBundle(DEFAULT_ZERO_SETTINGS, one.settings);
    set({
      zero: {
        ...zero,
        settings: DEFAULT_ZERO_SETTINGS,
        lastFeedbackLabel: 'Settings Reset',
      },
    });
  },

  updateOneSettings: (patch) => {
    const { zero, one } = get();
    const nextOneSettings: OneDeviceSettings = {
      ...one.settings,
      ...patch,
      brightness: Math.min(100, Math.max(20, patch.brightness ?? one.settings.brightness)),
      deviceName: (patch.deviceName ?? one.settings.deviceName).slice(0, 32) || 'Flipper One Sim',
    };
    persistBundle(zero.settings, nextOneSettings);
    set({
      one: {
        ...one,
        settings: nextOneSettings,
      },
    });
  },

  resetOneSettings: () => {
    const { zero, one } = get();
    persistBundle(zero.settings, DEFAULT_ONE_SETTINGS);
    set({
      one: {
        ...one,
        settings: DEFAULT_ONE_SETTINGS,
        lastFeedbackLabel: 'Settings Reset',
      },
    });
  },
}));
