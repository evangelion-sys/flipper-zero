import { DeviceAppMeta, OneAppId, ZeroAppId } from '@/core/devices/runtime/types';

export const ZERO_APPLICATIONS: DeviceAppMeta<ZeroAppId>[] = [
  {
    id: 'subghz',
    name: 'Sub-GHz',
    shortLabel: 'Sub-GHz',
    category: 'protocol',
    implementedInPhase2: false,
    plannedPhase: 'Phase 4 · Protocol Laboratory',
    explanation: {
      whatItIs:
        'Low-power radio communication operating in license-exempt ISM frequency bands below 1 GHz (such as 315, 433.92, 868, and 915 MHz).',
      realDevicePurpose:
        'Inspects modulation timings (OOK, ASK, 2-FSK) and analyzes remote-control and sensor telemetry frames.',
      futureSimulationScope:
        'Interactive synthetic waveform capture, modulation decoding, and rolling-code replay defense exercises on isolated virtual targets.',
      targetPhase: 'Phase 4 — Protocol Laboratory',
    },
  },
  {
    id: 'nfc',
    name: 'NFC',
    shortLabel: 'NFC',
    category: 'protocol',
    implementedInPhase2: false,
    plannedPhase: 'Phase 4 · Protocol Laboratory',
    explanation: {
      whatItIs:
        'Near Field Communication operating at 13.56 MHz via inductive coupling over short distances (ISO 14443A/B, ISO 15693).',
      realDevicePurpose:
        'Reads contactless smartcard metadata, NDEF records, and protocol anti-collision parameters.',
      futureSimulationScope:
        'Synthetic virtual card inspection, APDU command-response step-through, and sector security analysis without physical card cloning.',
      targetPhase: 'Phase 4 — Protocol Laboratory',
    },
  },
  {
    id: 'rfid',
    name: '125 kHz RFID',
    shortLabel: 'RFID',
    category: 'protocol',
    implementedInPhase2: false,
    plannedPhase: 'Phase 4 · Protocol Laboratory',
    explanation: {
      whatItIs:
        'Low-frequency passive proximity transponder technology operating at 125 kHz using ASK, FSK, or PSK modulation.',
      realDevicePurpose:
        'Demonstrates legacy proximity badge framing such as EM4100 and Manchester/Biphase encoding.',
      futureSimulationScope:
        'Synthetic carrier demodulation traces, bit-level encoding inspection, and defensive migration comparisons against cryptographic smartcards.',
      targetPhase: 'Phase 4 — Protocol Laboratory',
    },
  },
  {
    id: 'infrared',
    name: 'Infrared',
    shortLabel: 'IR',
    category: 'protocol',
    implementedInPhase2: false,
    plannedPhase: 'Phase 4 · Protocol Laboratory',
    explanation: {
      whatItIs:
        'Optical pulse communication using 940 nm infrared light modulated onto a ~38 kHz carrier.',
      realDevicePurpose:
        'Learns and transmits consumer IR command frames across NEC, RC5, and Samsung timing protocols.',
      futureSimulationScope:
        'Interactive pulse-distance timing visualizer and virtual appliance receiver targets.',
      targetPhase: 'Phase 4 — Protocol Laboratory',
    },
  },
  {
    id: 'ibutton',
    name: 'iButton',
    shortLabel: 'iButton',
    category: 'protocol',
    implementedInPhase2: false,
    plannedPhase: 'Phase 4 · Protocol Laboratory',
    explanation: {
      whatItIs:
        'Single-wire open-drain contact protocol (1-Wire) carrying a factory-lasered 64-bit ROM identifier and CRC8 checksum.',
      realDevicePurpose:
        'Reads Dallas DS1990A, Cyfral, and Metakom contact token frames.',
      futureSimulationScope:
        'Interactive 1-Wire reset/presence pulse timing diagram and CRC8 integrity verification on synthetic tokens.',
      targetPhase: 'Phase 4 — Protocol Laboratory',
    },
  },
  {
    id: 'gpio',
    name: 'GPIO',
    shortLabel: 'GPIO',
    category: 'hardware',
    implementedInPhase2: false,
    plannedPhase: 'Phase 5 · Electronics Laboratory',
    explanation: {
      whatItIs:
        'General-Purpose Input/Output 18-pin header supporting 3.3V logic (5V-tolerant inputs) along with UART, SPI, and I2C buses.',
      realDevicePurpose:
        'Interfaces with external sensor boards, serial debug consoles, and hardware expansion modules.',
      futureSimulationScope:
        'Virtual pin matrix configuration, UART serial monitor, SPI/I2C transaction framing, and multi-channel logic analyzer.',
      targetPhase: 'Phase 5 — Electronics Laboratory',
    },
  },
  {
    id: 'ble',
    name: 'Bluetooth LE',
    shortLabel: 'BLE',
    category: 'protocol',
    implementedInPhase2: false,
    plannedPhase: 'Phase 4 · Protocol Laboratory',
    explanation: {
      whatItIs:
        'Bluetooth Low Energy 2.4 GHz wireless protocol built around GAP advertising and GATT service/characteristic profiles.',
      realDevicePurpose:
        'Inspects advertising packets, GATT service trees, and pairing security properties.',
      futureSimulationScope:
        'Sandboxed virtual BLE peripheral explorer and GATT characteristic read/write exercises.',
      targetPhase: 'Phase 4 — Protocol Laboratory',
    },
  },
  {
    id: 'usb',
    name: 'USB',
    shortLabel: 'USB',
    category: 'hardware',
    implementedInPhase2: false,
    plannedPhase: 'Phase 5 · Electronics & Security Lab',
    explanation: {
      whatItIs:
        'Full-speed USB-C device interface supporting CDC serial and HID class descriptors.',
      realDevicePurpose:
        'Acts as a serial bridge or educational HID demonstration device.',
      futureSimulationScope:
        'USB enumeration descriptor inspector and isolated HID defense exercises without touching the user host OS.',
      targetPhase: 'Phase 5 — Electronics & Security Lab',
    },
  },
  {
    id: 'u2f',
    name: 'U2F',
    shortLabel: 'U2F',
    category: 'system',
    implementedInPhase2: false,
    plannedPhase: 'Phase 5 · Cybersecurity Academy',
    explanation: {
      whatItIs:
        'FIDO Universal 2nd Factor cryptographic challenge-response authentication using ECDSA P-256 origin-bound keys.',
      realDevicePurpose:
        'Demonstrates hardware-backed second-factor authentication resistant to credential phishing.',
      futureSimulationScope:
        'Interactive ephemeral challenge-response walkthrough illustrating origin binding and signature verification.',
      targetPhase: 'Phase 5 — Cybersecurity Academy',
    },
  },
  {
    id: 'file-browser',
    name: 'File Browser',
    shortLabel: 'Files',
    category: 'utility',
    implementedInPhase2: true,
  },
  {
    id: 'settings',
    name: 'Settings',
    shortLabel: 'Settings',
    category: 'system',
    implementedInPhase2: true,
  },
  {
    id: 'about',
    name: 'About Device',
    shortLabel: 'About',
    category: 'system',
    implementedInPhase2: true,
  },
];

export const ONE_APPLICATIONS: DeviceAppMeta<OneAppId>[] = [
  {
    id: 'system-overview',
    name: 'System Overview',
    shortLabel: 'Overview',
    category: 'system',
    implementedInPhase2: true,
  },
  {
    id: 'applications',
    name: 'Applications',
    shortLabel: 'Apps',
    category: 'system',
    implementedInPhase2: true,
  },
  {
    id: 'file-manager',
    name: 'File Manager',
    shortLabel: 'Files',
    category: 'utility',
    implementedInPhase2: true,
  },
  {
    id: 'terminal-preview',
    name: 'Terminal Preview',
    shortLabel: 'Terminal',
    category: 'preview',
    implementedInPhase2: true,
    plannedPhase: 'Phase 6 · Network & Linux Lab',
  },
  {
    id: 'network-preview',
    name: 'Network Tools Preview',
    shortLabel: 'Net Tools',
    category: 'preview',
    implementedInPhase2: true,
    plannedPhase: 'Phase 6 · Network & Linux Lab',
  },
  {
    id: 'hardware-overview',
    name: 'Hardware Overview',
    shortLabel: 'Hardware',
    category: 'hardware',
    implementedInPhase2: true,
  },
  {
    id: 'bluetooth',
    name: 'Bluetooth',
    shortLabel: 'Bluetooth',
    category: 'protocol',
    implementedInPhase2: false,
    plannedPhase: 'Phase 4 · Protocol Laboratory',
    explanation: {
      whatItIs:
        'Dual-mode Bluetooth Classic and BLE Host Controller Interface (HCI) subsystem (provisional Flipper One capability).',
      realDevicePurpose:
        'Explores HCI packet events, L2CAP channels, and Secure Simple Pairing concepts.',
      futureSimulationScope:
        'Virtual HCI frame trace explorer and pairing security comparison.',
      targetPhase: 'Phase 4 — Protocol Laboratory',
    },
  },
  {
    id: 'wifi',
    name: 'Wi-Fi',
    shortLabel: 'Wi-Fi',
    category: 'protocol',
    implementedInPhase2: false,
    plannedPhase: 'Phase 6 · Network Laboratory',
    explanation: {
      whatItIs:
        'Dual-band 2.4 GHz / 5 GHz IEEE 802.11 wireless networking education module (provisional capability).',
      realDevicePurpose:
        'Examines 802.11 beacon frames, channel utilization, and WPA3 defensive hardening.',
      futureSimulationScope:
        'Simulated virtual access-point beacon inspector and handshake theory walkthroughs without live capture or injection.',
      targetPhase: 'Phase 6 — Network Laboratory',
    },
  },
  {
    id: 'expansion-modules',
    name: 'Expansion Modules',
    shortLabel: 'Modules',
    category: 'hardware',
    implementedInPhase2: false,
    plannedPhase: 'Phase 3 · 3D Hardware Studio',
    explanation: {
      whatItIs:
        'Modular M.2 2230 bay and external bus attachment architecture modeled as a provisional Flipper One feature.',
      realDevicePurpose:
        'Supports plug-in hardware modules for specialized educational radio or bus analysis.',
      futureSimulationScope:
        'Interactive 3D module attachment, exploded CAD inspection, and bus lane diagrams.',
      targetPhase: 'Phase 3 — 3D Hardware Studio',
    },
  },
  {
    id: 'settings',
    name: 'Settings',
    shortLabel: 'Settings',
    category: 'system',
    implementedInPhase2: true,
  },
  {
    id: 'documentation',
    name: 'Documentation',
    shortLabel: 'Docs',
    category: 'utility',
    implementedInPhase2: true,
  },
  {
    id: 'about',
    name: 'About Device',
    shortLabel: 'About',
    category: 'system',
    implementedInPhase2: true,
  },
];

export function getZeroAppMeta(id: ZeroAppId): DeviceAppMeta<ZeroAppId> {
  return ZERO_APPLICATIONS.find((app) => app.id === id) ?? ZERO_APPLICATIONS[0];
}

export function getOneAppMeta(id: OneAppId): DeviceAppMeta<OneAppId> {
  return ONE_APPLICATIONS.find((app) => app.id === id) ?? ONE_APPLICATIONS[0];
}
