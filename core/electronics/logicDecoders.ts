import type { LogicDecodedItem } from '@/core/electronics/types';
import type { SpiMode } from '@/core/electronics/serialProtocols';

export interface EdgeStatistics {
  risingEdges: number;
  fallingEdges: number;
  highSamples: number;
  lowSamples: number;
}

export function analyzeDigitalEdges(samples: ReadonlyArray<0 | 1>): EdgeStatistics {
  let risingEdges = 0;
  let fallingEdges = 0;
  let highSamples = 0;
  let lowSamples = 0;

  for (let i = 0; i < samples.length; i += 1) {
    const s = samples[i];
    if (s === 1) highSamples += 1;
    else lowSamples += 1;
    if (i > 0) {
      if (samples[i - 1] === 0 && s === 1) risingEdges += 1;
      else if (samples[i - 1] === 1 && s === 0) fallingEdges += 1;
    }
  }

  return { risingEdges, fallingEdges, highSamples, lowSamples };
}

/**
 * Genuine algorithmic UART decoder operating directly on captured 0/1 samples.
 * Detects falling edge start bits, samples center of each bit cell, validates parity & stop bits.
 */
export function decodeUartFromLogicSamples(
  samples: ReadonlyArray<0 | 1>,
  options: {
    samplesPerBit?: number;
    dataBits?: 7 | 8;
    parity?: 'none' | 'even' | 'odd';
    stopBits?: 1 | 2;
  } = {},
): LogicDecodedItem[] {
  const spb = Math.max(1, options.samplesPerBit ?? 4);
  const dataBits = options.dataBits ?? 8;
  const parity = options.parity ?? 'none';
  const stopBits = options.stopBits ?? 1;
  const totalBits = 1 + dataBits + (parity === 'none' ? 0 : 1) + stopBits;
  const results: LogicDecodedItem[] = [];

  let i = 1;
  while (i < samples.length) {
    // Detect falling edge from IDLE HIGH -> START LOW
    if (samples[i - 1] === 1 && samples[i] === 0) {
      const startSample = i;
      const frameEnd = startSample + totalBits * spb - 1;
      if (frameEnd >= samples.length) break;

      const sampleBit = (bitIdx: number): 0 | 1 => {
        const center = startSample + bitIdx * spb + Math.floor(spb / 2);
        return samples[Math.min(samples.length - 1, center)] ?? 1;
      };

      const startLevel = sampleBit(0);
      if (startLevel !== 0) {
        i += 1;
        continue;
      }

      let byteVal = 0;
      let onesCount = 0;
      for (let b = 0; b < dataBits; b += 1) {
        const bit = sampleBit(1 + b);
        if (bit === 1) {
          byteVal |= 1 << b;
          onesCount += 1;
        }
      }

      let parityOk = true;
      let nextIdx = 1 + dataBits;
      if (parity !== 'none') {
        const pBit = sampleBit(nextIdx);
        const expected = parity === 'even' ? (onesCount % 2 === 0 ? 0 : 1) : onesCount % 2 === 0 ? 1 : 0;
        if (pBit !== expected) parityOk = false;
        nextIdx += 1;
      }

      let framingOk = true;
      for (let s = 0; s < stopBits; s += 1) {
        if (sampleBit(nextIdx + s) !== 1) framingOk = false;
      }

      const hexValue = `0x${byteVal.toString(16).toUpperCase().padStart(2, '0')}`;
      const asciiValue = byteVal >= 32 && byteVal <= 126 ? String.fromCharCode(byteVal) : undefined;
      const status: LogicDecodedItem['status'] = !framingOk || !parityOk ? 'framing-error' : 'ok';

      results.push({
        id: `uart-${startSample}`,
        protocol: 'uart',
        startSample,
        endSample: frameEnd,
        label: asciiValue ? `'${asciiValue}' (${hexValue})` : hexValue,
        hexValue,
        asciiValue,
        status,
        detail:
          status === 'ok'
            ? `Valid ${dataBits}${parity[0].toUpperCase()}${stopBits} frame at samples ${startSample}..${frameEnd}`
            : `Framing/parity error detected at samples ${startSample}..${frameEnd}`,
      });

      // Advance past stop bits cleanly
      i = frameEnd + 1;
      continue;
    }
    i += 1;
  }

  return results;
}

/**
 * Genuine algorithmic SPI decoder sampling MOSI/MISO on the active CPOL/CPHA clock edge while CS is active.
 */
export function decodeSpiFromLogicSamples(params: {
  sclk: ReadonlyArray<0 | 1>;
  mosi: ReadonlyArray<0 | 1>;
  miso: ReadonlyArray<0 | 1>;
  cs: ReadonlyArray<0 | 1>;
  mode?: SpiMode;
  csActiveLow?: boolean;
}): LogicDecodedItem[] {
  const { sclk, mosi, miso, cs } = params;
  const mode = params.mode ?? 0;
  const cpol = mode >= 2 ? 1 : 0;
  const cpha = mode === 1 || mode === 3 ? 1 : 0;
  const csActiveLevel: 0 | 1 = (params.csActiveLow ?? true) ? 0 : 1;

  // Determine exact sample edge transition from CPOL/CPHA
  // Mode 0 (0,0): rising; Mode 1 (0,1): falling; Mode 2 (1,0): falling; Mode 3 (1,1): rising
  const sampleOnRising = (cpol === 0 && cpha === 0) || (cpol === 1 && cpha === 1);

  const len = Math.min(sclk.length, mosi.length, miso.length, cs.length);
  const results: LogicDecodedItem[] = [];

  let mosiByte = 0;
  let misoByte = 0;
  let bitCount = 0;
  let byteStart = 0;

  for (let i = 1; i < len; i += 1) {
    if (cs[i] !== csActiveLevel) {
      bitCount = 0;
      mosiByte = 0;
      misoByte = 0;
      continue;
    }

    const rising = sclk[i - 1] === 0 && sclk[i] === 1;
    const falling = sclk[i - 1] === 1 && sclk[i] === 0;
    const isSampleEdge = sampleOnRising ? rising : falling;

    if (isSampleEdge) {
      // Sample data just before/at the clock transition for CPHA=0 stability, or at the edge
      const sampleIdx = cpha === 0 ? i - 1 : i - 1;
      const mosiBit = mosi[sampleIdx] ?? 0;
      const misoBit = miso[sampleIdx] ?? 0;

      if (bitCount === 0) byteStart = i;
      mosiByte = (mosiByte << 1) | mosiBit;
      misoByte = (misoByte << 1) | misoBit;
      bitCount += 1;

      if (bitCount === 8) {
        const mosiHex = `0x${mosiByte.toString(16).toUpperCase().padStart(2, '0')}`;
        const misoHex = `0x${misoByte.toString(16).toUpperCase().padStart(2, '0')}`;
        results.push({
          id: `spi-${byteStart}`,
          protocol: 'spi',
          startSample: byteStart,
          endSample: i,
          label: `MOSI ${mosiHex} / MISO ${misoHex}`,
          hexValue: mosiHex,
          status: 'ok',
          detail: `Mode ${mode} byte decoded across 8 SCLK cycles (samples ${byteStart}..${i})`,
        });
        mosiByte = 0;
        misoByte = 0;
        bitCount = 0;
      }
    }
  }

  return results;
}

/**
 * Genuine algorithmic I2C decoder inspecting SDA/SCL transitions for START, STOP, 7-bit Address+RW, ACK/NACK, and Data bytes.
 */
export function decodeI2cFromLogicSamples(
  sda: ReadonlyArray<0 | 1>,
  scl: ReadonlyArray<0 | 1>,
): LogicDecodedItem[] {
  const len = Math.min(sda.length, scl.length);
  const results: LogicDecodedItem[] = [];

  let inFrame = false;
  let currentBits: Array<0 | 1> = [];
  let frameByteIndex = 0;
  let byteStartSample = 0;

  for (let i = 1; i < len; i += 1) {
    const startCond = scl[i - 1] === 1 && scl[i] === 1 && sda[i - 1] === 1 && sda[i] === 0;
    const stopCond = scl[i - 1] === 1 && scl[i] === 1 && sda[i - 1] === 0 && sda[i] === 1;

    if (startCond) {
      inFrame = true;
      currentBits = [];
      frameByteIndex = 0;
      byteStartSample = i;
      results.push({
        id: `i2c-start-${i}`,
        protocol: 'i2c',
        startSample: i,
        endSample: i,
        label: 'START',
        hexValue: 'START',
        status: 'info',
        detail: `START condition (SDA fell while SCL HIGH) at sample ${i}`,
      });
      continue;
    }

    if (stopCond && inFrame) {
      inFrame = false;
      currentBits = [];
      results.push({
        id: `i2c-stop-${i}`,
        protocol: 'i2c',
        startSample: i,
        endSample: i,
        label: 'STOP',
        hexValue: 'STOP',
        status: 'info',
        detail: `STOP condition (SDA rose while SCL HIGH) at sample ${i}`,
      });
      continue;
    }

    if (inFrame && scl[i - 1] === 0 && scl[i] === 1) {
      if (currentBits.length === 0) byteStartSample = i;
      currentBits.push(sda[i]);

      if (currentBits.length === 9) {
        let val = 0;
        for (let b = 0; b < 8; b += 1) {
          val = (val << 1) | currentBits[b];
        }
        const ackBit = currentBits[8];
        const ackStr = ackBit === 0 ? 'ACK' : 'NACK';

        if (frameByteIndex === 0) {
          const addr = val >> 1;
          const rw = (val & 1) === 1 ? 'R' : 'W';
          const addrHex = `0x${addr.toString(16).toUpperCase().padStart(2, '0')}`;
          results.push({
            id: `i2c-addr-${byteStartSample}`,
            protocol: 'i2c',
            startSample: byteStartSample,
            endSample: i,
            label: `ADDR ${addrHex} ${rw} (${ackStr})`,
            hexValue: addrHex,
            status: ackBit === 0 ? 'ok' : 'nack',
            detail: `7-bit Address ${addrHex}, R/W=${rw}, Slave ${ackStr}`,
          });
        } else {
          const byteHex = `0x${val.toString(16).toUpperCase().padStart(2, '0')}`;
          results.push({
            id: `i2c-data-${byteStartSample}`,
            protocol: 'i2c',
            startSample: byteStartSample,
            endSample: i,
            label: `DATA ${byteHex} (${ackStr})`,
            hexValue: byteHex,
            status: ackBit === 0 ? 'ok' : 'info',
            detail: `Data byte #${frameByteIndex} = ${byteHex} (${ackStr})`,
          });
        }

        frameByteIndex += 1;
        currentBits = [];
      }
    }
  }

  return results;
}
