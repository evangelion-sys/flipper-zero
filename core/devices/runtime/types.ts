import { z } from 'zod';

export type DevicePowerState = 'off' | 'booting' | 'on' | 'shutting-down' | 'restarting';

export type ZeroScreenMode = 'home-idle' | 'main-menu' | 'app-launcher' | 'app-view';
export type OneScreenMode = 'desktop' | 'launcher' | 'app-window';

export const ZeroDisplayThemeSchema = z.enum([
  'phosphor-amber',
  'phosphor-green',
  'high-contrast',
]);
export type ZeroDisplayTheme = z.infer<typeof ZeroDisplayThemeSchema>;

export const OneDisplayThemeSchema = z.enum([
  'graphite-emerald',
  'midnight-cyan',
  'slate-contrast',
]);
export type OneDisplayTheme = z.infer<typeof OneDisplayThemeSchema>;

export const DeviceLanguageSchema = z.enum(['en', 'fr', 'de', 'es']);
export type DeviceLanguage = z.infer<typeof DeviceLanguageSchema>;

export const ZeroDeviceSettingsSchema = z.object({
  brightness: z.number().int().min(20).max(100),
  displayTheme: ZeroDisplayThemeSchema,
  soundEnabled: z.boolean(),
  hapticEnabled: z.boolean(),
  language: DeviceLanguageSchema,
  deviceName: z.string().min(1).max(32),
});
export type ZeroDeviceSettings = z.infer<typeof ZeroDeviceSettingsSchema>;

export const OneDeviceSettingsSchema = z.object({
  brightness: z.number().int().min(20).max(100),
  displayTheme: OneDisplayThemeSchema,
  soundEnabled: z.boolean(),
  hapticEnabled: z.boolean(),
  language: DeviceLanguageSchema,
  deviceName: z.string().min(1).max(32),
});
export type OneDeviceSettings = z.infer<typeof OneDeviceSettingsSchema>;

export const PersistedDeviceSettingsBundleSchema = z.object({
  version: z.literal(1),
  zero: ZeroDeviceSettingsSchema,
  one: OneDeviceSettingsSchema,
});
export type PersistedDeviceSettingsBundle = z.infer<typeof PersistedDeviceSettingsBundleSchema>;

export interface SyntheticDeviceStatus {
  batteryPercent: number;
  isCharging: boolean;
  uptimeSeconds: number;
  firmwareLabel: string;
  storageCapacityBytes: number;
  simulatedLabel: string;
}

export type ZeroAppId =
  | 'subghz'
  | 'nfc'
  | 'rfid'
  | 'infrared'
  | 'ibutton'
  | 'gpio'
  | 'ble'
  | 'usb'
  | 'u2f'
  | 'file-browser'
  | 'settings'
  | 'about';

export type OneAppId =
  | 'system-overview'
  | 'applications'
  | 'file-manager'
  | 'terminal-preview'
  | 'network-preview'
  | 'hardware-overview'
  | 'bluetooth'
  | 'wifi'
  | 'expansion-modules'
  | 'settings'
  | 'documentation'
  | 'about';

export interface DeviceAppMeta<TId extends string> {
  id: TId;
  name: string;
  shortLabel: string;
  category: 'protocol' | 'hardware' | 'system' | 'preview' | 'utility';
  implementedInPhase2: boolean;
  plannedPhase?: string;
  explanation?: {
    whatItIs: string;
    realDevicePurpose: string;
    futureSimulationScope: string;
    targetPhase: string;
  };
}
