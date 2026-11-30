import type { DeviceId } from '@/types/device';
import type { CapabilityTier } from '@/core/electronics/types';

export interface HardwarePinReference {
  pinId: string;
  pinNumber: number;
  label: string;
  pinType: 'digital-io' | 'power' | 'ground' | 'uart' | 'debug' | 'provisional-io';
  supportedModes: Array<'input' | 'output' | 'fixed'>;
  voltageRating: string;
  alternateFunctions: string[];
  certainty: CapabilityTier;
  educationalDescription: string;
}

/**
 * Documented Flipper Zero 18-pin header reference assignments.
 * Pin IDs map 1:1 to VirtualGPIO in core/simulation/peripherals/VirtualGPIO.ts.
 */
export const FLIPPER_ZERO_GPIO_PINOUT: readonly HardwarePinReference[] = [
  {
    pinId: '5V',
    pinNumber: 1,
    label: '5V Power Rail',
    pinType: 'power',
    supportedModes: ['fixed'],
    voltageRating: '5.0 V regulated output (bounded educational model)',
    alternateFunctions: ['External 5V supply rail'],
    certainty: 'verified-hardware',
    educationalDescription:
      'Fixed 5V supply pin on the reference Flipper Zero header. Cannot be toggled as digital GPIO.',
  },
  {
    pinId: 'PA7',
    pinNumber: 2,
    label: 'PA7 (A7 / MOSI)',
    pinType: 'digital-io',
    supportedModes: ['input', 'output'],
    voltageRating: '3.3 V logic (5V tolerant input reference)',
    alternateFunctions: ['GPIO PA7', 'SPI1_MOSI'],
    certainty: 'verified-hardware',
    educationalDescription:
      'General-purpose digital I/O pin shared with SPI1 Master-Out Slave-In (MOSI).',
  },
  {
    pinId: 'PA6',
    pinNumber: 3,
    label: 'PA6 (A6 / MISO)',
    pinType: 'digital-io',
    supportedModes: ['input', 'output'],
    voltageRating: '3.3 V logic (5V tolerant input reference)',
    alternateFunctions: ['GPIO PA6', 'SPI1_MISO'],
    certainty: 'verified-hardware',
    educationalDescription:
      'General-purpose digital I/O pin shared with SPI1 Master-In Slave-Out (MISO).',
  },
  {
    pinId: 'PA4',
    pinNumber: 4,
    label: 'PA4 (A4 / CS)',
    pinType: 'digital-io',
    supportedModes: ['input', 'output'],
    voltageRating: '3.3 V logic (5V tolerant input reference)',
    alternateFunctions: ['GPIO PA4', 'SPI1_NSS / Chip Select'],
    certainty: 'verified-hardware',
    educationalDescription:
      'Digital I/O pin commonly configured as active-LOW Chip Select (CS) for SPI peripherals.',
  },
  {
    pinId: 'PB3',
    pinNumber: 5,
    label: 'PB3 (B3 / SCK)',
    pinType: 'digital-io',
    supportedModes: ['input', 'output'],
    voltageRating: '3.3 V logic (5V tolerant input reference)',
    alternateFunctions: ['GPIO PB3', 'SPI1_SCK'],
    certainty: 'verified-hardware',
    educationalDescription:
      'Digital I/O pin supporting SPI clock (SCK) or external button/sensor input sensing.',
  },
  {
    pinId: 'PB2',
    pinNumber: 6,
    label: 'PB2 (B2)',
    pinType: 'digital-io',
    supportedModes: ['input', 'output'],
    voltageRating: '3.3 V logic (5V tolerant input reference)',
    alternateFunctions: ['GPIO PB2'],
    certainty: 'verified-hardware',
    educationalDescription:
      'General-purpose 3.3V digital pin suitable for switches, LEDs (with resistor), and interrupts.',
  },
  {
    pinId: 'PC3',
    pinNumber: 7,
    label: 'PC3 (C3)',
    pinType: 'digital-io',
    supportedModes: ['input', 'output'],
    voltageRating: '3.3 V logic (5V tolerant input reference)',
    alternateFunctions: ['GPIO PC3'],
    certainty: 'verified-hardware',
    educationalDescription:
      'General-purpose digital I/O pin available on the 18-pin reference header.',
  },
  {
    pinId: 'GND',
    pinNumber: 8,
    label: 'GND (Ground)',
    pinType: 'ground',
    supportedModes: ['fixed'],
    voltageRating: '0 V reference',
    alternateFunctions: ['Common Ground Reference'],
    certainty: 'verified-hardware',
    educationalDescription:
      'Common 0V reference required to complete every external voltage and serial bus loop.',
  },
  {
    pinId: '3V3',
    pinNumber: 9,
    label: '3V3 Power Rail',
    pinType: 'power',
    supportedModes: ['fixed'],
    voltageRating: '3.3 V regulated rail',
    alternateFunctions: ['3.3V logic power supply'],
    certainty: 'verified-hardware',
    educationalDescription:
      'Fixed 3.3V supply pin matching the STM32WB55 logic domain. Protected against software direction writes.',
  },
  {
    pinId: 'SWC',
    pinNumber: 10,
    label: 'SWC (SWCLK)',
    pinType: 'debug',
    supportedModes: ['fixed'],
    voltageRating: '3.3 V debug clock',
    alternateFunctions: ['SWD Clock (Debug)'],
    certainty: 'verified-hardware',
    educationalDescription:
      'Serial Wire Debug clock pin. Locked as fixed debug pin in VirtualGPIO to prevent unsafe software reconfiguration.',
  },
  {
    pinId: 'SIO',
    pinNumber: 12,
    label: 'SIO (SWDIO)',
    pinType: 'debug',
    supportedModes: ['fixed'],
    voltageRating: '3.3 V debug data',
    alternateFunctions: ['SWD Data I/O (Debug)'],
    certainty: 'verified-hardware',
    educationalDescription:
      'Serial Wire Debug bidirectional data line. Locked in VirtualGPIO for safety.',
  },
  {
    pinId: 'TX',
    pinNumber: 13,
    label: 'TX (PB6 / UART)',
    pinType: 'uart',
    supportedModes: ['input', 'output'],
    voltageRating: '3.3 V TTL UART',
    alternateFunctions: ['USART1_TX', 'GPIO PB6'],
    certainty: 'verified-hardware',
    educationalDescription:
      'Asynchronous UART transmit pin (idles HIGH per TTL serial convention).',
  },
  {
    pinId: 'RX',
    pinNumber: 14,
    label: 'RX (PB7 / UART)',
    pinType: 'uart',
    supportedModes: ['input', 'output'],
    voltageRating: '3.3 V TTL UART',
    alternateFunctions: ['USART1_RX', 'GPIO PB7'],
    certainty: 'verified-hardware',
    educationalDescription:
      'Asynchronous UART receive pin expecting 3.3V logic serial frames.',
  },
  {
    pinId: 'C1',
    pinNumber: 15,
    label: 'C1 (PC1 / I²C SDA)',
    pinType: 'digital-io',
    supportedModes: ['input', 'output'],
    voltageRating: '3.3 V open-drain with pull-up',
    alternateFunctions: ['I2C1_SDA', 'GPIO PC1'],
    certainty: 'verified-hardware',
    educationalDescription:
      'Bidirectional I²C Serial Data (SDA) pin using open-drain signaling and pull-up resistors.',
  },
  {
    pinId: 'C0',
    pinNumber: 16,
    label: 'C0 (PC0 / I²C SCL)',
    pinType: 'digital-io',
    supportedModes: ['input', 'output'],
    voltageRating: '3.3 V open-drain with pull-up',
    alternateFunctions: ['I2C1_SCL', 'GPIO PC0'],
    certainty: 'verified-hardware',
    educationalDescription:
      'I²C Serial Clock (SCL) line synchronizing master and peripheral transfers.',
  },
  {
    pinId: '1W',
    pinNumber: 17,
    label: '1W (1-Wire / iButton)',
    pinType: 'digital-io',
    supportedModes: ['input', 'output'],
    voltageRating: '3.3 V open-drain',
    alternateFunctions: ['1-Wire Data', 'GPIO'],
    certainty: 'verified-hardware',
    educationalDescription:
      'Shared single-wire open-drain pin used for Dallas/Maxim 1-Wire & iButton educational communication.',
  },
];

/**
 * Flipper One pinout is explicitly marked conceptual/provisional because finalized
 * manufacturer silicon & expansion header pin assignments are not verified.
 */
export const FLIPPER_ONE_CONCEPTUAL_PINOUT: readonly HardwarePinReference[] = [
  {
    pinId: 'AUX_3V3',
    pinNumber: 1,
    label: 'AUX 3.3V (Provisional Conceptual)',
    pinType: 'power',
    supportedModes: ['fixed'],
    voltageRating: '3.3 V conceptual expansion rail',
    alternateFunctions: ['Conceptual expansion supply'],
    certainty: 'conceptual',
    educationalDescription:
      'Conceptual educational power rail placeholder. Does not represent verified Flipper One silicon pinouts.',
  },
  {
    pinId: 'AUX_IO0',
    pinNumber: 2,
    label: 'AUX IO0 (Provisional Conceptual)',
    pinType: 'provisional-io',
    supportedModes: ['input', 'output'],
    voltageRating: '3.3 V conceptual I/O',
    alternateFunctions: ['Conceptual Digital Line 0'],
    certainty: 'conceptual',
    educationalDescription:
      'Provisional educational GPIO slot pending finalized Flipper One hardware documentation.',
  },
  {
    pinId: 'AUX_IO1',
    pinNumber: 3,
    label: 'AUX IO1 (Provisional Conceptual)',
    pinType: 'provisional-io',
    supportedModes: ['input', 'output'],
    voltageRating: '3.3 V conceptual I/O',
    alternateFunctions: ['Conceptual Digital Line 1'],
    certainty: 'conceptual',
    educationalDescription:
      'Provisional educational GPIO slot pending finalized Flipper One hardware documentation.',
  },
  {
    pinId: 'AUX_GND',
    pinNumber: 4,
    label: 'AUX GND (Provisional Conceptual)',
    pinType: 'ground',
    supportedModes: ['fixed'],
    voltageRating: '0 V conceptual reference',
    alternateFunctions: ['Ground reference'],
    certainty: 'conceptual',
    educationalDescription: 'Conceptual ground return reference for auxiliary expansion.',
  },
];

export function getPinoutReferenceForDevice(deviceId: DeviceId): {
  headerTitle: string;
  certainty: CapabilityTier;
  disclaimer: string;
  pins: readonly HardwarePinReference[];
} {
  if (deviceId === 'flipper-zero') {
    return {
      headerTitle: 'Flipper Zero 18-Pin Reference GPIO Header',
      certainty: 'verified-hardware',
      disclaimer:
        'Pin assignments reflect documented Flipper Zero reference header signals mapped to VirtualGPIO. External circuit limits are bounded educational models.',
      pins: FLIPPER_ZERO_GPIO_PINOUT,
    };
  }
  return {
    headerTitle: 'Flipper One Auxiliary Expansion (Conceptual Layout)',
    certainty: 'conceptual',
    disclaimer:
      'Flipper One physical GPIO pin assignments are unverified/provisional. No unverified physical pin numbers are invented; this view uses a conceptual educational layout.',
    pins: FLIPPER_ONE_CONCEPTUAL_PINOUT,
  };
}
