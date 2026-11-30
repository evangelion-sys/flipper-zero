import { SimulationError } from '@/core/simulation/types';
import type { WaveformPoint } from '@/core/protocol-labs/types';

// ========================
// 1. UART ENGINE & PRESETS
// ========================
export const UART_BAUD_PRESETS = [9600, 19200, 38400, 57600, 115200] as const;
export type UartBaudRate = (typeof UART_BAUD_PRESETS)[number];
export type UartParity = 'none' | 'even' | 'odd';
export type UartDataBits = 7 | 8;
export type UartStopBits = 1 | 2;

export interface UartEndpointConfig {
  baudRate: number;
  dataBits: UartDataBits;
  parity: UartParity;
  stopBits: UartStopBits;
}

export interface UartBitSlot {
  index: number;
  role: 'idle' | 'start' | 'data' | 'parity' | 'stop';
  bitIndex?: number;
  level: 0 | 1;
  label: string;
}

export interface UartFrameDetail {
  charIndex: number;
  char: string;
  byteHex: string;
  bits: UartBitSlot[];
  parityValid: boolean;
  framingValid: boolean;
}

export interface UartTransferResult {
  txText: string;
  rxDecodedText: string;
  baudMismatch: boolean;
  configMismatchSummary: string | null;
  framingErrorCount: number;
  parityErrorCount: number;
  bitDurationUs: number;
  frames: UartFrameDetail[];
  txWaveform: WaveformPoint[];
  rxWaveform: WaveformPoint[];
  txSamples: Array<0 | 1>;
  rxSamples: Array<0 | 1>;
}

export function validateUartConfig(cfg: UartEndpointConfig): void {
  if (!UART_BAUD_PRESETS.includes(cfg.baudRate as UartBaudRate)) {
    throw new SimulationError(
      'INVALID_PERIPHERAL_INPUT',
      `Unsupported UART baud rate ${cfg.baudRate}. Supported presets: ${UART_BAUD_PRESETS.join(', ')}.`,
    );
  }
  if (cfg.dataBits !== 7 && cfg.dataBits !== 8) {
    throw new SimulationError('INVALID_PERIPHERAL_INPUT', `UART dataBits must be 7 or 8.`);
  }
  if (cfg.stopBits !== 1 && cfg.stopBits !== 2) {
    throw new SimulationError('INVALID_PERIPHERAL_INPUT', `UART stopBits must be 1 or 2.`);
  }
}

function computeParityBit(value: number, dataBits: UartDataBits, parity: UartParity): 0 | 1 | null {
  if (parity === 'none') return null;
  let ones = 0;
  for (let i = 0; i < dataBits; i += 1) {
    if ((value >> i) & 1) ones += 1;
  }
  if (parity === 'even') return ones % 2 === 0 ? 0 : 1;
  return ones % 2 === 0 ? 1 : 0;
}

export function simulateUartTransfer(params: {
  txConfig: UartEndpointConfig;
  rxConfig: UartEndpointConfig;
  text: string;
  samplesPerBit?: number;
}): UartTransferResult {
  validateUartConfig(params.txConfig);
  validateUartConfig(params.rxConfig);

  const cleanText = params.text.slice(0, 16) || 'OK';
  const samplesPerBit = params.samplesPerBit ?? 4;
  const bitDurationUs = Number((1_000_000 / params.txConfig.baudRate).toFixed(2));
  const baudMismatch = params.txConfig.baudRate !== params.rxConfig.baudRate;
  const framingConfigMismatch =
    params.txConfig.dataBits !== params.rxConfig.dataBits ||
    params.txConfig.parity !== params.rxConfig.parity ||
    params.txConfig.stopBits !== params.rxConfig.stopBits;

  const frames: UartFrameDetail[] = [];
  const txSamples: Array<0 | 1> = [];
  const rxSamples: Array<0 | 1> = [];

  // Leading idle HIGH bits
  for (let k = 0; k < 2; k += 1) {
    for (let s = 0; s < samplesPerBit; s += 1) {
      txSamples.push(1);
      rxSamples.push(1);
    }
  }

  let rxDecodedText = '';
  let framingErrorCount = 0;
  let parityErrorCount = 0;

  for (let cIdx = 0; cIdx < cleanText.length; cIdx += 1) {
    const ch = cleanText[cIdx];
    const mask = params.txConfig.dataBits === 7 ? 0x7f : 0xff;
    const rawCode = ch.charCodeAt(0) & mask;
    const slots: UartBitSlot[] = [];

    // Start bit (0)
    slots.push({ index: slots.length, role: 'start', level: 0, label: 'START (0)' });

    // Data bits LSB first
    for (let b = 0; b < params.txConfig.dataBits; b += 1) {
      const bit: 0 | 1 = ((rawCode >> b) & 1) as 0 | 1;
      slots.push({
        index: slots.length,
        role: 'data',
        bitIndex: b,
        level: bit,
        label: `D${b}=${bit}`,
      });
    }

    // Parity bit if configured
    const pBit = computeParityBit(rawCode, params.txConfig.dataBits, params.txConfig.parity);
    if (pBit !== null) {
      slots.push({
        index: slots.length,
        role: 'parity',
        level: pBit,
        label: `PAR(${params.txConfig.parity[0].toUpperCase()})=${pBit}`,
      });
    }

    // Stop bits (1)
    for (let sb = 0; sb < params.txConfig.stopBits; sb += 1) {
      slots.push({
        index: slots.length,
        role: 'stop',
        level: 1,
        label: `STOP${sb + 1} (1)`,
      });
    }

    // Expand TX samples
    for (const slot of slots) {
      for (let s = 0; s < samplesPerBit; s += 1) {
        txSamples.push(slot.level);
      }
    }

    // Receiver sampling simulation: if baud mismatch or frame mismatch, simulate garbled sampling + framing error
    let frameValid = true;
    let parityValid = true;

    if (baudMismatch) {
      const ratio = params.txConfig.baudRate / params.rxConfig.baudRate;
      // Resample TX bits at RX clock ratio -> misaligned stop bit sampling causes deterministic framing error
      const totalRxBitPositions = Math.round(slots.length / ratio);
      const rxBitSamples: Array<0 | 1> = [];
      for (let r = 0; r < totalRxBitPositions; r += 1) {
        const mappedSlot = Math.min(slots.length - 1, Math.floor(r * ratio));
        const lvl = slots[mappedSlot]?.level ?? 1;
        rxBitSamples.push(lvl);
        for (let s = 0; s < samplesPerBit; s += 1) rxSamples.push(lvl);
      }
      // Check expected stop bit index on RX framing
      const rxStopIdx = 1 + params.rxConfig.dataBits + (params.rxConfig.parity !== 'none' ? 1 : 0);
      const sampledStop = rxBitSamples[rxStopIdx];
      if (sampledStop !== 1 || totalRxBitPositions !== slots.length) {
        frameValid = false;
        framingErrorCount += 1;
      }
      let decodedByte = 0;
      for (let b = 0; b < params.rxConfig.dataBits; b += 1) {
        decodedByte |= (rxBitSamples[1 + b] ?? 0) << b;
      }
      rxDecodedText += frameValid && decodedByte >= 32 && decodedByte <= 126
        ? String.fromCharCode(decodedByte)
        : '?';
    } else if (framingConfigMismatch) {
      for (const slot of slots) {
        for (let s = 0; s < samplesPerBit; s += 1) rxSamples.push(slot.level);
      }
      // Check RX parity expectation vs TX
      if (params.rxConfig.parity !== params.txConfig.parity) {
        parityValid = false;
        parityErrorCount += 1;
      }
      if (params.rxConfig.dataBits !== params.txConfig.dataBits || params.rxConfig.stopBits > params.txConfig.stopBits) {
        frameValid = false;
        framingErrorCount += 1;
      }
      rxDecodedText += frameValid && parityValid ? String.fromCharCode(rawCode) : '?';
    } else {
      for (const slot of slots) {
        for (let s = 0; s < samplesPerBit; s += 1) rxSamples.push(slot.level);
      }
      rxDecodedText += String.fromCharCode(rawCode);
    }

    frames.push({
      charIndex: cIdx,
      char: ch,
      byteHex: `0x${rawCode.toString(16).toUpperCase().padStart(2, '0')}`,
      bits: slots,
      parityValid,
      framingValid: frameValid,
    });
  }

  // Trailing idle HIGH
  for (let s = 0; s < samplesPerBit * 2; s += 1) {
    txSamples.push(1);
    rxSamples.push(1);
  }

  const txWaveform: WaveformPoint[] = txSamples.map((lvl, idx) => ({
    index: idx,
    timeUs: Number(((idx / samplesPerBit) * bitDurationUs).toFixed(1)),
    amplitude: lvl === 1 ? 0.9 : -0.9,
    bitValue: lvl,
  }));

  const rxBitUs = Number((1_000_000 / params.rxConfig.baudRate).toFixed(2));
  const rxWaveform: WaveformPoint[] = rxSamples.map((lvl, idx) => ({
    index: idx,
    timeUs: Number(((idx / samplesPerBit) * rxBitUs).toFixed(1)),
    amplitude: lvl === 1 ? 0.9 : -0.9,
    bitValue: lvl,
  }));

  let configMismatchSummary: string | null = null;
  if (baudMismatch) {
    configMismatchSummary = `Baud mismatch: TX ${params.txConfig.baudRate} bps vs RX ${params.rxConfig.baudRate} bps causes sampling drift and framing errors.`;
  } else if (framingConfigMismatch) {
    configMismatchSummary = `Frame format mismatch: TX ${params.txConfig.dataBits}${params.txConfig.parity[0].toUpperCase()}${params.txConfig.stopBits} vs RX ${params.rxConfig.dataBits}${params.rxConfig.parity[0].toUpperCase()}${params.rxConfig.stopBits}.`;
  }

  return {
    txText: cleanText,
    rxDecodedText,
    baudMismatch,
    configMismatchSummary,
    framingErrorCount,
    parityErrorCount,
    bitDurationUs,
    frames,
    txWaveform,
    rxWaveform,
    txSamples,
    rxSamples,
  };
}

// ========================
// 2. SPI ENGINE & PRESETS
// ========================
export type SpiMode = 0 | 1 | 2 | 3;

export interface SpiModeDefinition {
  mode: SpiMode;
  cpol: 0 | 1;
  cpha: 0 | 1;
  idleClock: 'LOW' | 'HIGH';
  sampleEdge: 'Rising' | 'Falling';
  shiftEdge: 'Falling' | 'Rising';
  summary: string;
}

export const SPI_MODE_DEFINITIONS: readonly SpiModeDefinition[] = [
  {
    mode: 0,
    cpol: 0,
    cpha: 0,
    idleClock: 'LOW',
    sampleEdge: 'Rising',
    shiftEdge: 'Falling',
    summary: 'Clock idles LOW; data sampled on first (rising) edge and shifted on falling edge.',
  },
  {
    mode: 1,
    cpol: 0,
    cpha: 1,
    idleClock: 'LOW',
    sampleEdge: 'Falling',
    shiftEdge: 'Rising',
    summary: 'Clock idles LOW; data shifted on rising edge and sampled on second (falling) edge.',
  },
  {
    mode: 2,
    cpol: 1,
    cpha: 0,
    idleClock: 'HIGH',
    sampleEdge: 'Falling',
    shiftEdge: 'Rising',
    summary: 'Clock idles HIGH; data sampled on first (falling) edge and shifted on rising edge.',
  },
  {
    mode: 3,
    cpol: 1,
    cpha: 1,
    idleClock: 'HIGH',
    sampleEdge: 'Rising',
    shiftEdge: 'Falling',
    summary: 'Clock idles HIGH; data shifted on falling edge and sampled on second (rising) edge.',
  },
];

export const SPI_CLOCK_KHZ_PRESETS = [100, 500, 1000, 4000, 8000] as const;

export interface SpiClockCycleDetail {
  cycleIndex: number;
  byteIndex: number;
  bitInByte: number;
  mosiBit: 0 | 1;
  misoBit: 0 | 1;
  sampleEdge: 'Rising' | 'Falling';
}

export interface SpiTransferResult {
  mode: SpiMode;
  cpol: 0 | 1;
  cpha: 0 | 1;
  clockKhz: number;
  csActiveLow: boolean;
  mosiBytes: number[];
  misoBytes: number[];
  cycles: SpiClockCycleDetail[];
  sclkSamples: Array<0 | 1>;
  mosiSamples: Array<0 | 1>;
  misoSamples: Array<0 | 1>;
  csSamples: Array<0 | 1>;
}

export function parseHexPayload(hexInput: string, maxBytes = 4): number[] {
  const cleaned = hexInput
    .replace(/0x/gi, '')
    .replace(/[^0-9a-fA-F\s,]/g, ' ')
    .trim();
  if (!cleaned) {
    throw new SimulationError(
      'INVALID_PERIPHERAL_INPUT',
      'SPI hex payload cannot be empty. Provide 1–4 hex bytes (e.g., "9F 01").',
    );
  }
  const tokens = cleaned.split(/[\s,]+/).filter(Boolean);
  const bytes: number[] = [];
  for (const tok of tokens) {
    if (tok.length > 2) {
      // Split packed hex string like "9F01"
      for (let i = 0; i < tok.length; i += 2) {
        const chunk = tok.slice(i, i + 2);
        const val = Number.parseInt(chunk, 16);
        if (!Number.isFinite(val)) {
          throw new SimulationError('INVALID_PERIPHERAL_INPUT', `Invalid hex byte "${chunk}".`);
        }
        bytes.push(val & 0xff);
      }
    } else {
      const val = Number.parseInt(tok, 16);
      if (!Number.isFinite(val)) {
        throw new SimulationError('INVALID_PERIPHERAL_INPUT', `Invalid hex byte "${tok}".`);
      }
      bytes.push(val & 0xff);
    }
  }
  if (bytes.length === 0 || bytes.length > maxBytes) {
    throw new SimulationError(
      'INVALID_PERIPHERAL_INPUT',
      `SPI transfer length must be between 1 and ${maxBytes} bytes (got ${bytes.length}).`,
    );
  }
  return bytes;
}

export function generateSpiTransfer(params: {
  mode: SpiMode;
  clockKhz: number;
  mosiHex: string;
  csActiveLow?: boolean;
  peripheralEchoXor?: number;
}): SpiTransferResult {
  const modeDef = SPI_MODE_DEFINITIONS.find((m) => m.mode === params.mode);
  if (!modeDef) {
    throw new SimulationError('INVALID_PERIPHERAL_INPUT', `Invalid SPI mode ${params.mode}. Must be 0–3.`);
  }
  if (params.clockKhz < 50 || params.clockKhz > 16000) {
    throw new SimulationError(
      'INVALID_PERIPHERAL_INPUT',
      `SPI simulated clock ${params.clockKhz} kHz is outside documented range (50–16000 kHz).`,
    );
  }

  const mosiBytes = parseHexPayload(params.mosiHex, 4);
  const xorMask = params.peripheralEchoXor ?? 0x5a;
  // Synthetic full-duplex MISO response modeling peripheral shift register output
  const misoBytes = mosiBytes.map((b, idx) => ((b ^ xorMask) + idx * 0x11) & 0xff);
  const csActiveLow = params.csActiveLow ?? true;
  const idleCs: 0 | 1 = csActiveLow ? 1 : 0;
  const activeCs: 0 | 1 = csActiveLow ? 0 : 1;

  const sclkSamples: Array<0 | 1> = [];
  const mosiSamples: Array<0 | 1> = [];
  const misoSamples: Array<0 | 1> = [];
  const csSamples: Array<0 | 1> = [];
  const cycles: SpiClockCycleDetail[] = [];

  const pushSample = (sclk: 0 | 1, mosi: 0 | 1, miso: 0 | 1, cs: 0 | 1) => {
    sclkSamples.push(sclk);
    mosiSamples.push(mosi);
    misoSamples.push(miso);
    csSamples.push(cs);
  };

  // Pre-CS setup (2 ticks idle)
  pushSample(modeDef.cpol, 0, 0, idleCs);
  pushSample(modeDef.cpol, 0, 0, idleCs);
  // Assert CS before clock starts
  pushSample(modeDef.cpol, (mosiBytes[0] >> 7) & 1 ? 1 : 0, (misoBytes[0] >> 7) & 1 ? 1 : 0, activeCs);

  let cycleCounter = 0;
  for (let bIdx = 0; bIdx < mosiBytes.length; bIdx += 1) {
    const mosiByte = mosiBytes[bIdx];
    const misoByte = misoBytes[bIdx];
    for (let bit = 7; bit >= 0; bit -= 1) {
      const mosiBit: 0 | 1 = (mosiByte >> bit) & 1 ? 1 : 0;
      const misoBit: 0 | 1 = (misoByte >> bit) & 1 ? 1 : 0;
      const firstHalfSclk: 0 | 1 = modeDef.cpol === 0 ? 0 : 1;
      const secondHalfSclk: 0 | 1 = modeDef.cpol === 0 ? 1 : 0;

      if (modeDef.cpha === 0) {
        // CPHA=0: data stable during idle->first transition (sampled on first edge)
        pushSample(firstHalfSclk, mosiBit, misoBit, activeCs);
        pushSample(secondHalfSclk, mosiBit, misoBit, activeCs);
      } else {
        // CPHA=1: first edge shifts data, second edge samples data
        pushSample(secondHalfSclk, mosiBit, misoBit, activeCs);
        pushSample(firstHalfSclk, mosiBit, misoBit, activeCs);
      }

      cycles.push({
        cycleIndex: cycleCounter,
        byteIndex: bIdx,
        bitInByte: bit,
        mosiBit,
        misoBit,
        sampleEdge: modeDef.sampleEdge,
      });
      cycleCounter += 1;
    }
  }

  // Return clock to idle, deassert CS
  pushSample(modeDef.cpol, 0, 0, activeCs);
  pushSample(modeDef.cpol, 0, 0, idleCs);
  pushSample(modeDef.cpol, 0, 0, idleCs);

  return {
    mode: params.mode,
    cpol: modeDef.cpol,
    cpha: modeDef.cpha,
    clockKhz: params.clockKhz,
    csActiveLow,
    mosiBytes,
    misoBytes,
    cycles,
    sclkSamples,
    mosiSamples,
    misoSamples,
    csSamples,
  };
}

// ========================
// 3. I2C VIRTUAL REGISTRY & BUS ENGINE
// ========================
export interface I2cRegisterDef {
  regHex: string;
  name: string;
  writable: boolean;
  valueHex: string;
  allowedValuesHex?: string[];
  description: string;
}

export interface I2cVirtualPeripheral {
  id: string;
  addressHex: string;
  address7Bit: number;
  name: string;
  modelSummary: string;
  registers: I2cRegisterDef[];
  synthetic: true;
}

export const I2C_CATALOG_PERIPHERALS: readonly I2cVirtualPeripheral[] = [
  {
    id: 'i2c-env-sensor',
    addressHex: '0x48',
    address7Bit: 0x48,
    name: 'Virtual Thermal Sensor (TMP-Edu)',
    modelSummary: '7-bit address 0x48 with temperature & config registers.',
    registers: [
      { regHex: '0x00', name: 'TEMP_REG', writable: false, valueHex: '0x1A', description: 'Simulated ambient 26 °C byte' },
      { regHex: '0x01', name: 'CONFIG_REG', writable: true, valueHex: '0x60', allowedValuesHex: ['0x60', '0x40', '0x20'], description: 'Resolution control bits' },
      { regHex: '0x0F', name: 'WHO_AM_I', writable: false, valueHex: '0xA5', description: 'Fixed synthetic device ID' },
    ],
    synthetic: true,
  },
  {
    id: 'i2c-eeprom-sim',
    addressHex: '0x50',
    address7Bit: 0x50,
    name: 'Synthetic 24Cxx EEPROM Model',
    modelSummary: '7-bit address 0x50 educational byte-storage register block.',
    registers: [
      { regHex: '0x00', name: 'PAGE0_B0', writable: true, valueHex: '0x46', allowedValuesHex: ['0x46', '0x4C', '0xAA', '0x55'], description: 'Editable synthetic byte slot 0' },
      { regHex: '0x01', name: 'PAGE0_B1', writable: true, valueHex: '0x4C', allowedValuesHex: ['0x4C', '0x41', '0x42', '0x00'], description: 'Editable synthetic byte slot 1' },
    ],
    synthetic: true,
  },
  {
    id: 'i2c-oled-ctrl',
    addressHex: '0x3C',
    address7Bit: 0x3c,
    name: 'Virtual OLED Controller (SSD-Edu)',
    modelSummary: '7-bit address 0x3C display control & status register model.',
    registers: [
      { regHex: '0x00', name: 'DISP_STAT', writable: false, valueHex: '0x03', description: 'Display ready status byte' },
      { regHex: '0x81', name: 'CONTRAST', writable: true, valueHex: '0x7F', allowedValuesHex: ['0x3F', '0x7F', '0xCF'], description: 'Conceptual contrast register' },
    ],
    synthetic: true,
  },
  {
    id: 'i2c-rtc-sim',
    addressHex: '0x68',
    address7Bit: 0x68,
    name: 'Virtual Real-Time Clock (RTC-Edu)',
    modelSummary: '7-bit address 0x68 BCD counter conceptual model.',
    registers: [
      { regHex: '0x00', name: 'SECONDS_BCD', writable: false, valueHex: '0x42', description: 'Synthetic BCD seconds counter' },
      { regHex: '0x0E', name: 'CTRL_REG', writable: true, valueHex: '0x1C', allowedValuesHex: ['0x1C', '0x00', '0x04'], description: 'Square-wave conceptual output control' },
    ],
    synthetic: true,
  },
];

export function validateI2c7BitAddress(addr: number): { valid: boolean; reason?: string } {
  if (!Number.isInteger(addr) || addr < 0 || addr > 0x7f) {
    return { valid: false, reason: '7-bit I²C address must be an integer between 0x00 and 0x7F.' };
  }
  if (addr <= 0x07 || addr >= 0x78) {
    return {
      valid: false,
      reason: `Address 0x${addr.toString(16).toUpperCase().padStart(2, '0')} falls in the reserved I²C specification range (0x00–0x07 or 0x78–0x7F). Use 0x08–0x77.`,
    };
  }
  return { valid: true };
}

export interface I2cTransactionPhase {
  step: number;
  phase: 'START' | 'ADDR_RW' | 'ACK_ADDR' | 'REG_PTR' | 'ACK_REG' | 'DATA' | 'ACK_DATA' | 'STOP';
  bits: string;
  ack: 'ACK' | 'NACK' | 'CTRL';
  detail: string;
}

export interface I2cTransactionResult {
  address7Bit: number;
  addressHex: string;
  operation: 'read' | 'write';
  registerHex: string;
  dataHex: string;
  acknowledged: boolean;
  phases: I2cTransactionPhase[];
  sdaSamples: Array<0 | 1>;
  sclSamples: Array<0 | 1>;
}

export function executeI2cTransaction(params: {
  address7Bit: number;
  operation: 'read' | 'write';
  registerHex: string;
  writeValueHex?: string;
  registeredPeripherals: I2cVirtualPeripheral[];
}): { result: I2cTransactionResult; updatedPeripherals: I2cVirtualPeripheral[] } {
  const addrCheck = validateI2c7BitAddress(params.address7Bit);
  if (!addrCheck.valid) {
    throw new SimulationError('INVALID_PERIPHERAL_INPUT', addrCheck.reason ?? 'Invalid I²C address.');
  }

  const addrHex = `0x${params.address7Bit.toString(16).toUpperCase().padStart(2, '0')}`;
  const target = params.registeredPeripherals.find((p) => p.address7Bit === params.address7Bit);

  const sdaSamples: Array<0 | 1> = [];
  const sclSamples: Array<0 | 1> = [];
  const phases: I2cTransactionPhase[] = [];

  const pushSdaScl = (sda: 0 | 1, scl: 0 | 1) => {
    sdaSamples.push(sda);
    sclSamples.push(scl);
  };

  const pushByte = (byteVal: number, ackLow: boolean) => {
    for (let b = 7; b >= 0; b -= 1) {
      const bit: 0 | 1 = (byteVal >> b) & 1 ? 1 : 0;
      pushSdaScl(bit, 0);
      pushSdaScl(bit, 1);
      pushSdaScl(bit, 0);
    }
    const ackSda: 0 | 1 = ackLow ? 0 : 1; // ACK = SDA pulled LOW, NACK = SDA released HIGH
    pushSdaScl(ackSda, 0);
    pushSdaScl(ackSda, 1);
    pushSdaScl(ackSda, 0);
  };

  // Idle HIGH, HIGH
  pushSdaScl(1, 1);
  // START: SDA falls while SCL is HIGH
  pushSdaScl(0, 1);
  pushSdaScl(0, 0);

  const rwBit = params.operation === 'read' ? 1 : 0;
  const addrByte = (params.address7Bit << 1) | rwBit;

  phases.push({
    step: 1,
    phase: 'START',
    bits: 'SDA 1->0 @ SCL=1',
    ack: 'CTRL',
    detail: 'Master asserts START condition on open-drain bus.',
  });

  if (!target) {
    // Address + R/W followed by NACK + STOP
    pushByte(addrByte, false);
    phases.push({
      step: 2,
      phase: 'ADDR_RW',
      bits: `${params.address7Bit.toString(2).padStart(7, '0')}+${rwBit}`,
      ack: 'NACK',
      detail: `Transmitted ${addrHex} (${params.operation.toUpperCase()}); no virtual slave pulled SDA LOW -> NACK.`,
    });
    // STOP: SDA rises while SCL is HIGH
    pushSdaScl(0, 0);
    pushSdaScl(0, 1);
    pushSdaScl(1, 1);
    phases.push({
      step: 3,
      phase: 'STOP',
      bits: 'SDA 0->1 @ SCL=1',
      ack: 'CTRL',
      detail: 'Master releases STOP condition after NACK.',
    });

    return {
      result: {
        address7Bit: params.address7Bit,
        addressHex: addrHex,
        operation: params.operation,
        registerHex: params.registerHex,
        dataHex: '0xFF',
        acknowledged: false,
        phases,
        sdaSamples,
        sclSamples,
      },
      updatedPeripherals: params.registeredPeripherals,
    };
  }

  // Slave present -> ACK address!
  const regNum = Number.parseInt(params.registerHex.replace(/^0x/i, ''), 16) & 0xff;
  const regDef = target.registers.find(
    (r) => Number.parseInt(r.regHex.replace(/^0x/i, ''), 16) === regNum,
  );
  if (!regDef) {
    throw new SimulationError(
      'INVALID_PERIPHERAL_INPUT',
      `Register ${params.registerHex} does not exist on ${target.name} (${addrHex}).`,
    );
  }

  let outDataHex = regDef.valueHex;
  let updatedPeripherals = params.registeredPeripherals;

  if (params.operation === 'write') {
    const rawHex = (params.writeValueHex ?? '').trim().replace(/^0x/i, '').toUpperCase();
    const writeHex = rawHex ? `0x${rawHex}` : '';
    if (!regDef.writable) {
      throw new SimulationError(
        'INVALID_PERIPHERAL_INPUT',
        `Register ${regDef.name} (${regDef.regHex}) on ${target.name} is read-only.`,
      );
    }
    if (
      regDef.allowedValuesHex &&
      regDef.allowedValuesHex.length > 0 &&
      !regDef.allowedValuesHex.some((v) => v.toUpperCase() === writeHex.toUpperCase())
    ) {
      throw new SimulationError(
        'INVALID_PERIPHERAL_INPUT',
        `Value "${writeHex || '(empty)'}" is outside allowed synthetic values [${regDef.allowedValuesHex.join(', ')}] for ${regDef.name}.`,
      );
    }
    outDataHex = writeHex;
    updatedPeripherals = params.registeredPeripherals.map((p) =>
      p.address7Bit !== target.address7Bit
        ? p
        : {
            ...p,
            registers: p.registers.map((r) =>
              r.regHex === regDef.regHex ? { ...r, valueHex: writeHex } : r,
            ),
          },
    );
  }

  const dataByte = Number.parseInt(outDataHex.replace(/^0x/i, ''), 16) & 0xff;

  pushByte(addrByte, true);
  phases.push({
    step: 2,
    phase: 'ADDR_RW',
    bits: `${params.address7Bit.toString(2).padStart(7, '0')}+${rwBit}`,
    ack: 'ACK',
    detail: `${target.name} (${addrHex}) acknowledged address (${params.operation.toUpperCase()}).`,
  });

  pushByte(regNum, true);
  phases.push({
    step: 3,
    phase: 'REG_PTR',
    bits: regNum.toString(2).padStart(8, '0'),
    ack: 'ACK',
    detail: `Register pointer ${regDef.regHex} (${regDef.name}) acknowledged.`,
  });

  pushByte(dataByte, params.operation === 'write');
  phases.push({
    step: 4,
    phase: 'DATA',
    bits: dataByte.toString(2).padStart(8, '0'),
    ack: params.operation === 'write' ? 'ACK' : 'NACK',
    detail:
      params.operation === 'write'
        ? `Wrote ${outDataHex} -> ${regDef.name} (Slave ACK).`
        : `Read ${outDataHex} <- ${regDef.name} (Master NACK final byte).`,
  });

  // STOP condition: SDA rises while SCL=1
  pushSdaScl(0, 0);
  pushSdaScl(0, 1);
  pushSdaScl(1, 1);
  phases.push({
    step: 5,
    phase: 'STOP',
    bits: 'SDA 0->1 @ SCL=1',
    ack: 'CTRL',
    detail: 'Master generates STOP condition; bus returns idle HIGH.',
  });

  return {
    result: {
      address7Bit: params.address7Bit,
      addressHex: addrHex,
      operation: params.operation,
      registerHex: regDef.regHex,
      dataHex: outDataHex,
      acknowledged: true,
      phases,
      sdaSamples,
      sclSamples,
    },
    updatedPeripherals,
  };
}
