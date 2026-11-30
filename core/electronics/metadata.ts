import type { ElectronicsLabId, ElectronicsLabMetadata } from '@/core/electronics/types';

export const ELECTRONICS_LABS_METADATA: readonly ElectronicsLabMetadata[] = [
  {
    id: 'workbench',
    moduleId: 'electronics-workbench',
    slug: 'workbench',
    title: 'Electronics Workbench',
    shortTitle: 'Workbench',
    subtitle: 'Interactive digital & current-limiting circuit canvas with 12 virtual components and starter circuits.',
    capabilityTier: 'conceptual',
    requiredCapabilities: [],
    supportedDevices: ['flipper-zero', 'flipper-one'],
    safetyBoundarySummary:
      'Operates exclusively on a browser-isolated educational circuit solver. Does not drive physical voltages or external breadboards.',
    assumptionsAndLimitations: [
      'Uses a bounded DC threshold & digital logic connectivity model (LED forward drop modeled at ~2.0 V).',
      'Not an analog SPICE transient or AC impedance solver; capacitors display conceptual charge state across power rails.',
      'Flipper Zero GPIO PA7 bridge requires GPIO capability; generic circuit sandbox runs on both devices.',
    ],
  },
  {
    id: 'gpio',
    moduleId: 'electronics-gpio',
    slug: 'gpio',
    title: 'GPIO Studio',
    shortTitle: 'GPIO Studio',
    subtitle: 'Virtual pin direction, HIGH/LOW digital output, external button input, LED load, and VirtualGPIO event log.',
    capabilityTier: 'verified-hardware',
    requiredCapabilities: ['gpio'],
    supportedDevices: ['flipper-zero'],
    safetyBoundarySummary:
      'Connected directly to the Phase 4 VirtualGPIO peripheral. Flipper Zero 18-pin labels follow reference docs; Flipper One pins remain conceptual/unverified.',
    assumptionsAndLimitations: [
      'Flipper Zero GPIO pinout reflects documented 18-pin reference assignments mapped to VirtualGPIO.',
      'Flipper One physical expansion pins are unverified/provisional and therefore blocked from verified Flipper Zero GPIO experiments.',
      'Power, Ground, and SWD debug pins reject mode changes via VirtualGPIO safety guards.',
    ],
  },
  {
    id: 'uart',
    moduleId: 'electronics-uart',
    slug: 'uart',
    title: 'UART Laboratory',
    shortTitle: 'UART Serial',
    subtitle: 'Asynchronous serial frame encoder, baud/parity/stop configuration, TX/RX waveforms, and framing error lab.',
    capabilityTier: 'simulated',
    requiredCapabilities: ['gpio'],
    supportedDevices: ['flipper-zero'],
    safetyBoundarySummary:
      'Synthesizes TX/RX serial frames in memory and feeds the shared Logic Analyzer. Never opens Web Serial or physical UART ports.',
    assumptionsAndLimitations: [
      'Models discrete bit-cell timing across validated presets (9600–115200 bps).',
      'Baud mismatch simulates clock drift and deterministic stop-bit framing errors.',
    ],
  },
  {
    id: 'spi',
    moduleId: 'electronics-spi',
    slug: 'spi',
    title: 'SPI Laboratory',
    shortTitle: 'SPI Bus',
    subtitle: 'Full-duplex synchronous master/peripheral simulation across Modes 0–3 (CPOL/CPHA) and SCLK/MOSI/MISO/CS traces.',
    capabilityTier: 'simulated',
    requiredCapabilities: ['gpio'],
    supportedDevices: ['flipper-zero'],
    safetyBoundarySummary:
      'All SPI transactions execute against synthetic shift-register models. Zero physical SPI bus hardware is accessed.',
    assumptionsAndLimitations: [
      'Transfer length is bounded to 1–4 bytes per burst for interactive bit-level inspection.',
      'Simulated clock presets span 100 kHz – 8 MHz for timing calculations without real hardware jitter.',
    ],
  },
  {
    id: 'i2c',
    moduleId: 'electronics-i2c',
    slug: 'i2c',
    title: 'I²C Laboratory',
    shortTitle: 'I²C Bus',
    subtitle: 'Virtual 7-bit address scanner, START/STOP conditions, ACK/NACK handshakes, and synthetic peripheral registers.',
    capabilityTier: 'simulated',
    requiredCapabilities: ['gpio'],
    supportedDevices: ['flipper-zero'],
    safetyBoundarySummary:
      'Scans only the local virtual peripheral registry (e.g., 0x3C, 0x48, 0x50, 0x68). Never probes physical I²C buses.',
    assumptionsAndLimitations: [
      'Reserved 7-bit addresses (0x00–0x07, 0x78–0x7F) are rejected per I²C specification rules.',
      'Clock stretching is covered conceptually in Fundamentals rather than real hardware stall loops.',
    ],
  },
  {
    id: 'usb',
    moduleId: 'electronics-usb',
    slug: 'usb',
    title: 'USB Architecture Laboratory',
    shortTitle: 'USB & HID',
    subtitle: 'Virtual USB enumeration timeline, Device/Config/Interface/Endpoint descriptor explorer, and isolated HID report study.',
    capabilityTier: 'simulated',
    requiredCapabilities: ['usb'],
    supportedDevices: ['flipper-zero', 'flipper-one'],
    safetyBoundarySummary:
      'Uses reserved/fictional VIDs (0xCAFE, 0xFEED, 0x1209). Strictly isolated from WebUSB and never injects keyboard/mouse HID events into your OS.',
    assumptionsAndLimitations: [
      'Flipper Zero implements verified-reference USB device educational profiles; Flipper One uses conceptual USB-C gadget comparison metadata.',
      'HID reports display 8-byte boot keyboard payloads only inside the simulator inspector.',
    ],
  },
  {
    id: 'logic-analyzer',
    moduleId: 'electronics-logic-analyzer',
    slug: 'logic-analyzer',
    title: 'Shared Logic Analyzer',
    shortTitle: 'Logic Analyzer',
    subtitle: '4-channel digital capture engine ingesting Workbench, GPIO, UART, SPI, and I²C signals with real protocol decoders.',
    capabilityTier: 'simulated',
    requiredCapabilities: [],
    supportedDevices: ['flipper-zero', 'flipper-one'],
    safetyBoundarySummary:
      'Captures strictly from internal SimulationEngine logic frames with a 2,048-sample circular cap per channel.',
    assumptionsAndLimitations: [
      'Decodes real sample streams produced by UART, SPI, and I²C simulations.',
      'Bounded to 4 digital channels and 2,048 samples per channel for responsive browser rendering.',
    ],
  },
];

export function getElectronicsLabMetadata(labId: ElectronicsLabId): ElectronicsLabMetadata {
  const found = ELECTRONICS_LABS_METADATA.find((item) => item.id === labId);
  if (!found) {
    throw new Error(`Unknown electronics lab "${labId}".`);
  }
  return found;
}
