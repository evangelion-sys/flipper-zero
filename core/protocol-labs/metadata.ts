import type { ProtocolLabId, ProtocolLabMetadata } from '@/core/protocol-labs/types';

export const PROTOCOL_LABS_METADATA: readonly ProtocolLabMetadata[] = [
  {
    id: 'subghz',
    moduleId: 'protocol-subghz',
    slug: 'subghz',
    title: 'Sub-GHz Signal Laboratory',
    shortTitle: 'Sub-GHz RF',
    subtitle: 'Synthetic ISM waveform synthesis, ASK/OOK & 2-FSK modulation, spectrum, and noise margin analysis.',
    frequencyOrBus: '315 / 433.92 / 868.35 / 915 MHz (Simulated)',
    defaultDeviceId: 'flipper-zero',
    requiredCapabilities: ['subghz'],
    accentLabel: 'CC1101 Model · Synthetic RF',
    safetyBoundarySummary:
      'All frequency selections, waveforms, and spectra are mathematically synthesized locally. Zero real RF transmission, reception, replay, or rolling-code analysis occurs.',
    prohibitedActions: [
      'Real RF transmission or jamming',
      'Live RF signal capture or replay of real-world remotes',
      'Rolling-code cracking or access-control bypass',
    ],
    hardwareVsSimulatorNote: {
      hardwareCapability: 'Flipper Zero CC1101 Sub-GHz transceiver (300–928 MHz reference hardware).',
      simulatorCapability: 'Deterministic waveform/spectrum math & synthetic packet field dissection.',
      implementedScope: 'ASK/OOK & 2-FSK synthesis, amplitude/noise scaling, signal comparison, and spectrum view.',
    },
  },
  {
    id: 'nfc',
    moduleId: 'protocol-nfc',
    slug: 'nfc',
    title: 'NFC Laboratory',
    shortTitle: 'NFC (13.56 MHz)',
    subtitle: 'Virtual 13.56 MHz reader/tag detection, ISO 14443 timing concepts, synthetic memory maps, and NDEF synthesis.',
    frequencyOrBus: '13.56 MHz HF Contactless (Virtual)',
    defaultDeviceId: 'flipper-zero',
    requiredCapabilities: ['nfc'],
    accentLabel: 'ISO 14443 Model · Fictional Tags',
    safetyBoundarySummary:
      'Operates strictly against fictional Type 2 and Type 4 synthetic tag models. Does not read, write, clone, or emulate payment cards or physical access badges.',
    prohibitedActions: [
      'Reading or cloning physical NFC tags or payment cards',
      'Extracting cryptographic keys or real credentials',
      'Emulating physical access control tokens',
    ],
    hardwareVsSimulatorNote: {
      hardwareCapability: 'Flipper Zero ST25R3916 13.56 MHz NFC reader/emulator hardware.',
      simulatorCapability: 'Virtual reader polling, fictional UID anti-collision timeline, and NDEF builder.',
      implementedScope: 'Type 2 & Type 4 conceptual profiles, page memory inspector, NDEF record creator, and profile comparison.',
    },
  },
  {
    id: 'rfid',
    moduleId: 'protocol-rfid',
    slug: 'rfid',
    title: '125 kHz RFID Laboratory',
    shortTitle: '125 kHz RFID',
    subtitle: 'Low-frequency inductive coupling, virtual transponder detection, Manchester/Biphase timing, and NFC comparison.',
    frequencyOrBus: '125 kHz LF Inductive (Virtual)',
    defaultDeviceId: 'flipper-zero',
    requiredCapabilities: ['rfid-125khz'],
    accentLabel: 'LF Coil Model · Synthetic IDs',
    safetyBoundarySummary:
      'All transponder IDs and facility codes are fictional educational models. Never interacts with physical 125 kHz badges or facility readers.',
    prohibitedActions: [
      'Physical LF RFID reading, writing, or tag cloning',
      'Real facility badge replay or emulation',
      'Access-control bypass testing',
    ],
    hardwareVsSimulatorNote: {
      hardwareCapability: 'Flipper Zero 125 kHz LF antenna & analog front-end.',
      simulatorCapability: 'Manchester & Biphase bit-cell timing encoder and inductive field timeline.',
      implementedScope: 'Virtual LF tag detection, Manchester vs Biphase waveform comparison, and format inspection.',
    },
  },
  {
    id: 'infrared',
    moduleId: 'protocol-infrared',
    slug: 'infrared',
    title: 'Infrared Laboratory',
    shortTitle: 'Infrared (IR)',
    subtitle: '36–40 kHz optical carrier modulation, pulse-distance/width/Manchester timing diagrams, and synthetic frame decoding.',
    frequencyOrBus: '36–40 kHz Optical Carrier (Virtual)',
    defaultDeviceId: 'flipper-zero',
    requiredCapabilities: ['infrared'],
    accentLabel: 'Optical Timing · Virtual Target',
    safetyBoundarySummary:
      'No physical IR LED transmission or receiver hardware is accessed. Commands target only the internal virtual analyzer.',
    prohibitedActions: [
      'Controlling physical televisions, appliances, or receivers',
      'Capturing live IR signals from external remotes',
    ],
    hardwareVsSimulatorNote: {
      hardwareCapability: 'Flipper Zero 940 nm IR transmitter LED & TSOP demodulator.',
      simulatorCapability: 'NEC-style, RC5-style, and SIRC-style pulse sequence synthesizer and decoder.',
      implementedScope: 'Carrier tuning, selectable pulse timeline inspection, encoding comparison, and waveform comparison.',
    },
  },
  {
    id: 'ibutton',
    moduleId: 'protocol-ibutton',
    slug: 'ibutton',
    title: 'iButton / 1-Wire Laboratory',
    shortTitle: 'iButton / 1-Wire',
    subtitle: 'Open-drain 1-Wire master/slave bus, Reset & Presence pulse timing, and 64-bit ROM CRC-8 verification.',
    frequencyOrBus: '1-Wire Open-Drain Bus (Virtual)',
    defaultDeviceId: 'flipper-zero',
    requiredCapabilities: ['ibutton'],
    accentLabel: '1-Wire Bus · CRC-8 ROM Model',
    safetyBoundarySummary:
      'Models conceptual 1-Wire timing and fictional ROM IDs strictly in browser memory. Does not touch physical iButton probes or duplicate keys.',
    prohibitedActions: [
      'Physical iButton contact probe reading',
      'Duplicating or emulating real access keys',
    ],
    hardwareVsSimulatorNote: {
      hardwareCapability: 'Flipper Zero pogo-pin 1-Wire interface.',
      simulatorCapability: 'Virtual open-drain bus state machine, reset/presence slots, and real CRC-8 ROM verification.',
      implementedScope: 'Bus initialization, virtual device attach/detach, presence pulse simulation, and ROM field breakdown.',
    },
  },
  {
    id: 'ble',
    moduleId: 'protocol-ble',
    slug: 'ble',
    title: 'Bluetooth Low Energy Laboratory',
    shortTitle: 'Bluetooth LE',
    subtitle: 'Synthetic BLE advertising PDUs, virtual discovery, GATT hierarchy explorer, safe read/write, and notifications.',
    frequencyOrBus: '2.4 GHz BLE Conceptual Stack (Virtual)',
    defaultDeviceId: 'flipper-zero',
    requiredCapabilities: ['ble'],
    capabilityAlternatives: ['bluetooth-dual'],
    accentLabel: 'GATT Stack · Fictional Peripherals',
    safetyBoundarySummary:
      'Never triggers Web Bluetooth or scans physical nearby devices. All peripherals, addresses (FA:CE:...), and GATT characteristics are synthetic.',
    prohibitedActions: [
      'Scanning physical Bluetooth devices or tracking users',
      'Connecting to or exploiting external BLE hardware',
    ],
    hardwareVsSimulatorNote: {
      hardwareCapability: 'Flipper Zero STM32WB55 BLE 5.0 radio & Flipper One provisional dual-mode controller.',
      simulatorCapability: 'Virtual discovery scanner, GATT service/characteristic tree, and notification stream.',
      implementedScope: 'Advertising bursts, virtual connect/disconnect, characteristic read/write validation, and CCCD notifications.',
    },
  },
];

export function getProtocolLabMetadata(labId: ProtocolLabId): ProtocolLabMetadata {
  const found = PROTOCOL_LABS_METADATA.find((l) => l.id === labId);
  if (!found) {
    throw new Error(`Unknown protocol lab "${labId}".`);
  }
  return found;
}
