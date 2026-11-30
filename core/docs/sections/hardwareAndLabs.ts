import type { DocArticle } from '@/core/docs/types';

export const HARDWARE_AND_LABS_DOCS: DocArticle[] = [
  {
    slug: 'device-profiles',
    href: '/docs/device-profiles',
    title: 'Device Profiles & Capabilities',
    shortTitle: 'Device Profiles',
    category: 'Hardware & Labs',
    description:
      'Schema-validated hardware profiles comparing Flipper Zero (verified-reference MCU model) and Flipper One (provisional Linux SBC model).',
    keywords: ['flipper-zero', 'flipper-one', 'DeviceProfileSchema', 'certainty', 'provisional', 'capabilities'],
    sections: [
      {
        id: 'provenance-contract',
        heading: 'Hardware Provenance Contract',
        blocks: [
          {
            type: 'prose',
            paragraphs: [
              'Every device profile in core/devices/profiles/ parses through DeviceProfileSchema (types/device.ts) and carries explicit certainty tags (verified-reference vs provisional) on display, hardware architecture, operating environment, and expansion specs.',
              'Module compatibility checks (validateModuleCompatibility / assertModuleCompatibility in core/simulation/devices/DeviceCapabilities.ts) inspect capabilityIds before allowing a simulation session to start on a target device.',
            ],
          },
        ],
      },
      {
        id: 'comparison-table',
        heading: 'Flipper Zero vs. Flipper One Comparison',
        blocks: [
          {
            type: 'table',
            headers: ['Attribute', 'Flipper Zero (flipper-zero)', 'Flipper One (flipper-one)'],
            rows: [
              ['Code Name', 'FZ-MCU', 'FO-LINUX'],
              ['Processor Model', 'STM32WB55RG Dual-Core (ARM Cortex-M4 64 MHz + M0+ 32 MHz)', 'ARM64 Application Processor + Auxiliary Coprocessor (Provisional)'],
              ['Memory / Storage', '1024 KB Flash · 256 KB SRAM · microSD Slot', 'Provisional Virtual Memory Profile & Virtual RootFS'],
              ['Display Spec', 'Monochrome Transflective LCD (ST7565R), 128 × 64 px', 'Color Handheld Display (Provisional 800 × 480 workspace model)'],
              ['Capabilities', 'nfc, rfid-125khz, subghz, infrared, ble, ibutton, gpio, usb, u2f-edu, applications, archive', 'linux-desktop, terminal, filesystem, network-management, wifi-edu, ethernet, bluetooth-dual, system-monitoring, m2-expansion, hardware-modules'],
              ['Certainty Status', 'verified-reference (published specs)', 'provisional (illustrative educational approximation)'],
            ],
          },
          {
            type: 'callout',
            tone: 'provisional',
            title: 'Provisional Specification Notice',
            text: 'Flipper One hardware silicon, memory sizing, M.2 bay geometry, and 3D mechanical CAD layouts are explicitly labeled provisional where official manufacturer details are unavailable or unfinalized.',
          },
        ],
      },
    ],
    relatedRoutes: [
      { label: 'Flipper Zero Profile', href: '/devices/zero' },
      { label: 'Flipper One Profile', href: '/devices/one' },
      { label: '3D Hardware Studio', href: '/hardware-studio' },
    ],
  },
  {
    slug: 'labs',
    href: '/docs/labs',
    title: 'Protocol & Electronics Laboratories',
    shortTitle: 'Protocol & Electronics Labs',
    category: 'Hardware & Labs',
    description:
      'Reference for all synthetic Protocol Labs (Sub-GHz, NFC, RFID, IR, iButton, BLE) and Electronics Labs (Workbench, GPIO, UART, SPI, I²C, USB, Logic Analyzer).',
    keywords: ['subghz', 'nfc', 'rfid', 'infrared', 'ibutton', 'ble', 'gpio', 'uart', 'spi', 'i2c', 'usb', 'logic analyzer'],
    sections: [
      {
        id: 'protocol-labs',
        heading: 'Synthetic Protocol Laboratories (/protocol-lab)',
        blocks: [
          {
            type: 'prose',
            paragraphs: [
              'Protocol Labs teach carrier physics, modulation, frame encoding, and why legacy static tokens are vulnerable compared to modern cryptographic handshakes. All signals are generated mathematically in browser memory.',
            ],
          },
          {
            type: 'table',
            headers: ['Laboratory', 'Route / Module ID', 'Simulated Concepts'],
            rows: [
              ['Sub-GHz RF', '/protocol-lab/subghz · protocol-subghz', 'ISM bands, ASK/OOK vs 2-FSK modulation, SNR, fixed vs KeeLoq-style rolling codes'],
              ['NFC (13.56 MHz)', '/protocol-lab/nfc · protocol-nfc', 'ISO 14443A UID/ATQA/SAK headers, NDEF records, static UID vs cryptographic challenge'],
              ['125 kHz LF RFID', '/protocol-lab/rfid · protocol-rfid', 'EM4100 and HID Prox bitstreams, Manchester/FSK encoding, lack of mutual auth'],
              ['Infrared (IR)', '/protocol-lab/infrared · protocol-infrared', '38 kHz optical carrier bursts, NEC/RC5 pulse spacing, receiver tolerance'],
              ['iButton / 1-Wire', '/protocol-lab/ibutton · protocol-ibutton', '64-bit Dallas ROM (8-bit family, 48-bit serial, CRC-8), open-drain bus timing'],
              ['Bluetooth LE', '/protocol-lab/ble · protocol-ble', 'Advertising PDUs, GATT services/characteristics, CCCD notification subscriptions'],
            ],
          },
        ],
      },
      {
        id: 'electronics-labs',
        heading: 'Electronics Studio & Logic Analyzer (/electronics-lab)',
        blocks: [
          {
            type: 'prose',
            paragraphs: [
              'Electronics Lab models digital pin safety, DC current limits, serial framing rules, and synchronized multi-channel logic captures.',
            ],
          },
          {
            type: 'table',
            headers: ['Instrument', 'Route / Module ID', 'Simulated Concepts'],
            rows: [
              ['Electronics Workbench', '/electronics-lab/workbench · electronics-workbench', 'LED resistor current math, switches, continuity, short-circuit hazard detection'],
              ['GPIO Studio', '/electronics-lab/gpio · electronics-gpio', 'Push-pull output, floating input, pull-up/pull-down configuration, PA7/PB2 pin control'],
              ['UART Serial', '/electronics-lab/uart · electronics-uart', 'Async baud rate alignment (9600/115200 bps), 8N1 start/stop bits, framing errors'],
              ['SPI Bus', '/electronics-lab/spi · electronics-spi', 'Full-duplex MOSI/MISO, SCLK, Chip Select polarity, Modes 0–3 (CPOL/CPHA)'],
              ['I²C Bus', '/electronics-lab/i2c · electronics-i2c', '7-bit addressing, SDA/SCL open-drain pull-ups, ACK/NACK handshakes, register reads'],
              ['USB Architecture', '/electronics-lab/usb · electronics-usb', 'Device/Configuration/Interface descriptor enumeration, HID/CDC endpoints, power budget'],
              ['Logic Analyzer', '/electronics-lab/logic-analyzer · electronics-logic-analyzer', '4-channel waveform trigger, edge measurement, UART/SPI/I²C protocol decoders'],
            ],
          },
          {
            type: 'callout',
            tone: 'safety',
            title: 'Zero RF Transmission & Purely Mathematical Models',
            text: 'Protocol and Electronics labs never access host USB/serial devices, software-defined radios, or hardware GPIO headers. Voltage, current, and RF noise curves are deterministic educational approximations.',
          },
        ],
      },
    ],
    relatedRoutes: [
      { label: 'Open Protocol Lab', href: '/protocol-lab' },
      { label: 'Open Electronics Lab', href: '/electronics-lab' },
    ],
  },
];
