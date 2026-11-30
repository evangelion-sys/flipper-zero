import { BaseSimulationModule } from '@/core/simulation/modules/SimulationModule';
import type { SimulationContext, SimulationModuleDescriptor } from '@/core/simulation/types';
import type {
  LogicChannelState,
  LogicDecodedItem,
  LogicEventMarker,
} from '@/core/electronics/types';
import {
  analyzeDigitalEdges,
  decodeI2cFromLogicSamples,
  decodeSpiFromLogicSamples,
  decodeUartFromLogicSamples,
  type EdgeStatistics,
} from '@/core/electronics/logicDecoders';
import {
  executeI2cTransaction,
  generateSpiTransfer,
  I2C_CATALOG_PERIPHERALS,
  simulateUartTransfer,
  type SpiMode,
} from '@/core/electronics/serialProtocols';

export const LOGIC_MAX_SAMPLES_PER_CHANNEL = 2048;

export type LogicDecoderMode = 'none' | 'uart' | 'spi' | 'i2c';

export interface LogicAnalyzerState extends Record<string, unknown> {
  captureStatus: 'idle' | 'capturing' | 'paused' | 'stopped';
  sourceLabel: string;
  sampleRateHz: number;
  timeStepUs: number;
  zoomLevel: number;
  panOffset: number;
  cursorIndex: number;
  activeDecoder: LogicDecoderMode;
  spiDecodeMode: SpiMode;
  uartSamplesPerBit: number;
  channels: LogicChannelState[];
  edgeStats: Record<string, EdgeStatistics>;
  markers: LogicEventMarker[];
  decodedItems: LogicDecodedItem[];
}

function defaultEmptyChannels(): LogicChannelState[] {
  return [
    { id: 'CH0', name: 'CH0', visible: true, color: '#10b981', samples: [] },
    { id: 'CH1', name: 'CH1', visible: true, color: '#38bdf8', samples: [] },
    { id: 'CH2', name: 'CH2', visible: true, color: '#f59e0b', samples: [] },
    { id: 'CH3', name: 'CH3', visible: true, color: '#a78bfa', samples: [] },
  ];
}

function clampSamples(arr: ReadonlyArray<0 | 1>): Array<0 | 1> {
  if (arr.length <= LOGIC_MAX_SAMPLES_PER_CHANNEL) return [...arr];
  return arr.slice(arr.length - LOGIC_MAX_SAMPLES_PER_CHANNEL);
}

export class LogicAnalyzerModule extends BaseSimulationModule<LogicAnalyzerState> {
  public readonly descriptor: SimulationModuleDescriptor = {
    id: 'electronics-logic-analyzer',
    name: 'Shared Multi-Channel Logic Analyzer Module',
    version: '1.0.0',
    description:
      '4-channel bounded circular digital trace buffer (<=2048 samples/ch) with edge counters, cursor inspection, and UART/SPI/I2C decoders.',
    supportedDevices: ['flipper-zero', 'flipper-one'],
    requiredCapabilities: [],
    requiredPeripherals: ['display'],
    defaultMode: 'interactive',
    syntheticOnly: true,
  };

  private captureStatus: 'idle' | 'capturing' | 'paused' | 'stopped' = 'idle';
  private sourceLabel = 'Awaiting signal capture';
  private sampleRateHz = 460_800;
  private timeStepUs = 2.17;
  private zoomLevel = 1;
  private panOffset = 0;
  private cursorIndex = 0;
  private activeDecoder: LogicDecoderMode = 'none';
  private spiDecodeMode: SpiMode = 0;
  private uartSamplesPerBit = 4;
  private channels: LogicChannelState[] = defaultEmptyChannels();
  private markers: LogicEventMarker[] = [];
  private decodedItems: LogicDecodedItem[] = [];

  protected onInitialize(context: SimulationContext): void {
    this.captureStatus = 'idle';
    this.sourceLabel = 'Awaiting signal capture';
    this.sampleRateHz = 460_800;
    this.timeStepUs = 2.17;
    this.zoomLevel = 1;
    this.panOffset = 0;
    this.cursorIndex = 0;
    this.activeDecoder = 'none';
    this.spiDecodeMode = 0;
    this.uartSamplesPerBit = 4;
    this.channels = defaultEmptyChannels();
    this.markers = [];
    this.decodedItems = [];
    this.syncDisplay(context);
  }

  protected onStart(context: SimulationContext): void {
    this.captureStatus = 'capturing';
    if (this.channels[0].samples.length === 0) {
      this.capturePresetSource('uart', context);
    } else {
      this.syncDisplay(context);
    }
  }

  protected onPause(context: SimulationContext): void {
    this.captureStatus = 'paused';
    this.syncDisplay(context);
  }

  protected onResume(context: SimulationContext): void {
    this.captureStatus = 'capturing';
    this.syncDisplay(context);
  }

  protected onStop(context: SimulationContext): void {
    this.captureStatus = 'stopped';
    this.syncDisplay(context);
  }

  protected onReset(context: SimulationContext): void {
    this.onInitialize(context);
  }

  public triggerAction(action: string, payload?: Record<string, unknown>): void {
    if (!this.context) return;

    if (action === 'start-capture') {
      this.captureStatus = 'capturing';
      this.syncDisplay(this.context);
      return;
    }

    if (action === 'pause-capture') {
      this.captureStatus = 'paused';
      this.syncDisplay(this.context);
      return;
    }

    if (action === 'resume-capture') {
      this.captureStatus = 'capturing';
      this.syncDisplay(this.context);
      return;
    }

    if (action === 'stop-capture') {
      this.captureStatus = 'stopped';
      this.syncDisplay(this.context);
      return;
    }

    if (action === 'clear-capture') {
      this.channels = this.channels.map((ch) => ({ ...ch, samples: [] }));
      this.markers = [];
      this.decodedItems = [];
      this.cursorIndex = 0;
      this.panOffset = 0;
      this.sourceLabel = 'Buffer cleared';
      this.syncDisplay(this.context);
      return;
    }

    if (action === 'toggle-channel') {
      const id = String(payload?.channelId ?? 'CH0');
      this.channels = this.channels.map((ch) =>
        ch.id === id ? { ...ch, visible: !ch.visible } : ch,
      );
      return;
    }

    if (action === 'set-channel-color') {
      const id = String(payload?.channelId ?? 'CH0');
      const color = typeof payload?.color === 'string' ? payload.color : '#10b981';
      this.channels = this.channels.map((ch) =>
        ch.id === id ? { ...ch, color } : ch,
      );
      return;
    }

    if (action === 'set-view') {
      if (typeof payload?.zoomLevel === 'number') {
        this.zoomLevel = Math.max(1, Math.min(8, Number(payload.zoomLevel.toFixed(1))));
      }
      if (typeof payload?.panOffset === 'number') {
        this.panOffset = Math.max(0, Math.round(payload.panOffset));
      }
      if (typeof payload?.cursorIndex === 'number') {
        const maxIdx = Math.max(0, (this.channels[0]?.samples.length ?? 1) - 1);
        this.cursorIndex = Math.max(0, Math.min(maxIdx, Math.round(payload.cursorIndex)));
      }
      return;
    }

    if (action === 'capture-source') {
      const source = String(payload?.source ?? 'uart') as 'uart' | 'spi' | 'i2c' | 'gpio';
      this.captureStatus = 'capturing';
      this.capturePresetSource(source, this.context);
      return;
    }

    if (action === 'ingest-frame') {
      if (this.captureStatus === 'paused') return;
      const incoming = payload?.channels as
        | Array<{ id: string; name: string; color: string; samples: Array<0 | 1> }>
        | undefined;
      if (!Array.isArray(incoming) || incoming.length === 0) return;

      const append = payload?.append === true;
      this.sourceLabel =
        typeof payload?.summary === 'string' ? payload.summary : 'Live Engine Signal Frame';
      this.sampleRateHz =
        typeof payload?.sampleRateHz === 'number' ? payload.sampleRateHz : 100_000;
      this.timeStepUs =
        typeof payload?.timeStepUs === 'number' ? payload.timeStepUs : 10;

      this.channels = this.channels.map((existing, idx) => {
        const src = incoming[idx];
        if (!src) {
          return append ? existing : { ...existing, name: `CH${idx}`, samples: [] };
        }
        const combined = append ? [...existing.samples, ...src.samples] : src.samples;
        return {
          ...existing,
          name: src.name || existing.name,
          samples: clampSamples(combined),
        };
      });

      this.cursorIndex = Math.min(
        this.cursorIndex,
        Math.max(0, (this.channels[0]?.samples.length ?? 1) - 1),
      );
      this.runActiveDecoder();
      this.syncDisplay(this.context);
      return;
    }

    if (action === 'decode-protocol') {
      const dec = (payload?.decoder as LogicDecoderMode) ?? 'none';
      if (
        payload?.spiMode === 0 ||
        payload?.spiMode === 1 ||
        payload?.spiMode === 2 ||
        payload?.spiMode === 3
      ) {
        this.spiDecodeMode = payload.spiMode;
      }
      if (typeof payload?.uartSamplesPerBit === 'number') {
        this.uartSamplesPerBit = Math.max(1, Math.round(payload.uartSamplesPerBit));
      }
      this.activeDecoder = dec;
      this.runActiveDecoder();
      this.syncDisplay(this.context);
    }
  }

  public getState(): LogicAnalyzerState {
    const edgeStats: Record<string, EdgeStatistics> = {};
    for (const ch of this.channels) {
      edgeStats[ch.id] = analyzeDigitalEdges(ch.samples);
    }
    return {
      captureStatus: this.captureStatus,
      sourceLabel: this.sourceLabel,
      sampleRateHz: this.sampleRateHz,
      timeStepUs: this.timeStepUs,
      zoomLevel: this.zoomLevel,
      panOffset: this.panOffset,
      cursorIndex: this.cursorIndex,
      activeDecoder: this.activeDecoder,
      spiDecodeMode: this.spiDecodeMode,
      uartSamplesPerBit: this.uartSamplesPerBit,
      channels: this.channels.map((ch) => ({ ...ch, samples: [...ch.samples] })),
      edgeStats,
      markers: [...this.markers],
      decodedItems: [...this.decodedItems],
    };
  }

  private capturePresetSource(
    source: 'uart' | 'spi' | 'i2c' | 'gpio',
    context: SimulationContext,
  ): void {
    if (source === 'uart') {
      const uart = simulateUartTransfer({
        txConfig: { baudRate: 115200, dataBits: 8, parity: 'none', stopBits: 1 },
        rxConfig: { baudRate: 115200, dataBits: 8, parity: 'none', stopBits: 1 },
        text: 'LAB',
        samplesPerBit: 4,
      });
      this.sourceLabel = 'UART 115200 8N1 ("LAB")';
      this.sampleRateHz = 460_800;
      this.timeStepUs = 2.17;
      this.uartSamplesPerBit = 4;
      this.channels = [
        { ...this.channels[0], name: 'UART_TX', samples: clampSamples(uart.txSamples) },
        { ...this.channels[1], name: 'UART_RX', samples: clampSamples(uart.rxSamples) },
        { ...this.channels[2], name: 'CH2 (Idle)', samples: clampSamples(uart.txSamples.map(() => 0)) },
        { ...this.channels[3], name: 'CH3 (Idle)', samples: clampSamples(uart.txSamples.map(() => 0)) },
      ];
      this.activeDecoder = 'uart';
    } else if (source === 'spi') {
      const spi = generateSpiTransfer({
        mode: this.spiDecodeMode,
        clockKhz: 1000,
        mosiHex: '9F 01',
        csActiveLow: true,
      });
      this.sourceLabel = `SPI Mode ${this.spiDecodeMode} (0x9F 0x01)`;
      this.sampleRateHz = 2_000_000;
      this.timeStepUs = 0.5;
      this.channels = [
        { ...this.channels[0], name: 'SCLK', samples: clampSamples(spi.sclkSamples) },
        { ...this.channels[1], name: 'MOSI', samples: clampSamples(spi.mosiSamples) },
        { ...this.channels[2], name: 'MISO', samples: clampSamples(spi.misoSamples) },
        { ...this.channels[3], name: 'CS', samples: clampSamples(spi.csSamples) },
      ];
      this.activeDecoder = 'spi';
    } else if (source === 'i2c') {
      const i2c = executeI2cTransaction({
        address7Bit: 0x48,
        operation: 'read',
        registerHex: '0x00',
        registeredPeripherals: [...I2C_CATALOG_PERIPHERALS],
      });
      this.sourceLabel = 'I²C Read 0x48 Reg 0x00 (ACK)';
      this.sampleRateHz = 300_000;
      this.timeStepUs = 3.33;
      this.channels = [
        { ...this.channels[0], name: 'SDA', samples: clampSamples(i2c.result.sdaSamples) },
        { ...this.channels[1], name: 'SCL', samples: clampSamples(i2c.result.sclSamples) },
        { ...this.channels[2], name: 'CH2 (Idle)', samples: clampSamples(i2c.result.sdaSamples.map(() => 0)) },
        { ...this.channels[3], name: 'CH3 (Idle)', samples: clampSamples(i2c.result.sdaSamples.map(() => 0)) },
      ];
      this.activeDecoder = 'i2c';
    } else {
      const sqA: Array<0 | 1> = Array.from({ length: 48 }, (_, i) => (Math.floor(i / 4) % 2 === 0 ? 1 : 0));
      const sqB: Array<0 | 1> = Array.from({ length: 48 }, (_, i) => (Math.floor(i / 8) % 2 === 0 ? 0 : 1));
      this.sourceLabel = 'GPIO Square-Wave Probe';
      this.sampleRateHz = 100_000;
      this.timeStepUs = 10;
      this.channels = [
        { ...this.channels[0], name: 'GPIO_PA7', samples: sqA },
        { ...this.channels[1], name: 'GPIO_PB2', samples: sqB },
        { ...this.channels[2], name: 'CH2 (Idle)', samples: sqA.map(() => 0) },
        { ...this.channels[3], name: 'CH3 (Idle)', samples: sqA.map(() => 0) },
      ];
      this.activeDecoder = 'none';
    }

    this.cursorIndex = Math.min(4, Math.max(0, this.channels[0].samples.length - 1));
    this.runActiveDecoder();
    this.syncDisplay(context);
  }

  private runActiveDecoder(): void {
    if (this.activeDecoder === 'uart') {
      this.decodedItems = decodeUartFromLogicSamples(this.channels[0]?.samples ?? [], {
        samplesPerBit: this.uartSamplesPerBit,
      });
    } else if (this.activeDecoder === 'spi') {
      this.decodedItems = decodeSpiFromLogicSamples({
        sclk: this.channels[0]?.samples ?? [],
        mosi: this.channels[1]?.samples ?? [],
        miso: this.channels[2]?.samples ?? [],
        cs: this.channels[3]?.samples ?? [],
        mode: this.spiDecodeMode,
      });
    } else if (this.activeDecoder === 'i2c') {
      this.decodedItems = decodeI2cFromLogicSamples(
        this.channels[0]?.samples ?? [],
        this.channels[1]?.samples ?? [],
      );
    } else {
      this.decodedItems = [];
    }

    this.markers = this.decodedItems.slice(0, 12).map((item) => ({
      sampleIndex: item.startSample,
      label: item.label,
    }));
  }

  private syncDisplay(context: SimulationContext): void {
    const sampleLen = this.channels[0]?.samples.length ?? 0;
    context.peripherals.display.writeScreen('Logic Analyzer (Sim)', [
      `State: ${this.captureStatus.toUpperCase()} · ${sampleLen} smpl`,
      `Decoder: ${this.activeDecoder.toUpperCase()} (${this.decodedItems.length})`,
      this.sourceLabel.slice(0, 26),
    ]);
  }
}
