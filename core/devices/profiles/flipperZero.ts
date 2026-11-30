import { DeviceProfile, DeviceProfileSchema } from '@/types/device';

export const FLIPPER_ZERO_PROFILE: DeviceProfile = DeviceProfileSchema.parse({
  id: 'flipper-zero',
  slug: 'zero',
  name: 'Flipper Zero',
  codeName: 'FZ-MCU',
  tagline: 'Dual-Core Microcontroller & Sub-GHz Educational Multitool',
  formFactor: 'Pocket Embedded Hardware Instrument',
  summary:
    'Microcontroller-based educational platform focused on low-power RF modulation, contactless smartcards, 1-Wire probes, and deterministic wired serial buses.',
  display: {
    type: 'Monochrome Transflective LCD (ST7565R)',
    resolution: '128 × 64 px',
    aspectNote: '1.4-inch sunlight-readable pixel matrix with amber/phosphor backlight model',
    certainty: 'verified-reference',
  },
  hardware: {
    processorSummary: 'STM32WB55RG Dual-Core (ARM Cortex-M4 + ARM Cortex-M0+)',
    architectureSummary: '64 MHz Application Core + 32 MHz Radio Coprocessor',
    memorySummary: '1024 KB Flash · 256 KB SRAM',
    storageSummary: 'microSD Card Slot (SPI / Virtual FatFS planned)',
    connectivitySummary: 'Sub-GHz CC1101, 13.56 MHz NFC, 125 kHz LF RFID, IR, BLE, USB-C, 18-pin GPIO',
    certainty: 'verified-reference',
    referenceDisclosure:
      'Hardware overview reflects published Flipper Zero reference specifications. Internal CAD assemblies without verified manufacturer models will be labeled illustrative in Phase 3.',
  },
  operatingEnvironment: {
    environmentName: 'Embedded Firmware Menu Environment (Phase 2)',
    executionModel: 'Deterministic RTOS / Event-Driven Virtual Firmware',
    filesystemModel: 'Virtual SD & Internal Asset Registry',
    certainty: 'verified-reference',
    notes: 'Virtual device UI and interactive firmware state navigation will be built in Phase 2.',
  },
  expansion: {
    supported: true,
    interfaces: ['18-Pin 3.3V/5V-Tolerant GPIO Header', 'UART', 'SPI', 'I2C', '1-Wire', 'USB-C'],
    notes: 'Supports virtual GPIO breadboard & serial module experiments in Electronics Lab.',
    certainty: 'verified-reference',
  },
  capabilityIds: [
    'nfc',
    'rfid-125khz',
    'subghz',
    'infrared',
    'ble',
    'ibutton',
    'gpio',
    'usb',
    'u2f-edu',
    'applications',
    'archive',
  ],
  plannedModules: [
    { id: 'fz-mod-ui', title: 'Virtual Firmware Menu & 128×64 Display', capabilityId: 'applications', plannedPhase: 'phase-2', status: 'unimplemented' },
    { id: 'fz-mod-3d', title: '3D Enclosure & Module Attachment Viewer', capabilityId: 'gpio', plannedPhase: 'phase-3', status: 'unimplemented' },
    { id: 'fz-mod-proto', title: 'Synthetic RF & Contactless Protocol Lab', capabilityId: 'subghz', plannedPhase: 'future-phase', status: 'unimplemented' },
    { id: 'fz-mod-elec', title: 'GPIO / UART / SPI / I2C Logic Bench', capabilityId: 'gpio', plannedPhase: 'future-phase', status: 'unimplemented' },
  ],
});
