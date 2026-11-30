import { BaseSimulationModule } from '@/core/simulation/modules/SimulationModule';
import type { SimulationContext, SimulationModuleDescriptor } from '@/core/simulation/types';
import {
  simulateUartTransfer,
  validateUartConfig,
  type UartDataBits,
  type UartEndpointConfig,
  type UartFrameDetail,
  type UartParity,
  type UartStopBits,
} from '@/core/electronics/serialProtocols';
import type { WaveformPoint } from '@/core/protocol-labs/types';

export interface UartLabState extends Record<string, unknown> {
  txConfig: UartEndpointConfig;
  rxConfig: UartEndpointConfig;
  messageText: string;
  rxDecodedText: string;
  baudMismatch: boolean;
  configMismatchSummary: string | null;
  framingErrorCount: number;
  parityErrorCount: number;
  bitDurationUs: number;
  transmitCount: number;
  frames: UartFrameDetail[];
  txWaveform: WaveformPoint[];
  rxWaveform: WaveformPoint[];
  selectedBitSlotIndex: number | null;
}

export class UartLabModule extends BaseSimulationModule<UartLabState> {
  public readonly descriptor: SimulationModuleDescriptor = {
    id: 'electronics-uart',
    name: 'UART Serial Communication Module',
    version: '1.0.0',
    description:
      'Asynchronous serial framing lab modeling baud rates, parity, stop bits, framing errors, and TX/RX bit traces.',
    supportedDevices: ['flipper-zero'],
    requiredCapabilities: ['gpio'],
    requiredPeripherals: ['display', 'gpio'],
    defaultMode: 'interactive',
    syntheticOnly: true,
  };

  private txConfig: UartEndpointConfig = {
    baudRate: 115200,
    dataBits: 8,
    parity: 'none',
    stopBits: 1,
  };
  private rxConfig: UartEndpointConfig = {
    baudRate: 115200,
    dataBits: 8,
    parity: 'none',
    stopBits: 1,
  };
  private messageText = 'FLIPPER';
  private rxDecodedText = 'FLIPPER';
  private baudMismatch = false;
  private configMismatchSummary: string | null = null;
  private framingErrorCount = 0;
  private parityErrorCount = 0;
  private bitDurationUs = 8.68;
  private transmitCount = 0;
  private frames: UartFrameDetail[] = [];
  private txWaveform: WaveformPoint[] = [];
  private rxWaveform: WaveformPoint[] = [];
  private txSamples: Array<0 | 1> = [];
  private rxSamples: Array<0 | 1> = [];
  private selectedBitSlotIndex: number | null = 0;

  protected onInitialize(context: SimulationContext): void {
    this.txConfig = { baudRate: 115200, dataBits: 8, parity: 'none', stopBits: 1 };
    this.rxConfig = { baudRate: 115200, dataBits: 8, parity: 'none', stopBits: 1 };
    this.messageText = 'FLIPPER';
    this.transmitCount = 0;
    this.selectedBitSlotIndex = 0;
    this.computeTransfer(context, false);
  }

  protected onStart(context: SimulationContext): void {
    this.computeTransfer(context, true);
  }

  protected onStop(_context: SimulationContext): void {}

  protected onReset(context: SimulationContext): void {
    this.onInitialize(context);
  }

  public triggerAction(action: string, payload?: Record<string, unknown>): void {
    if (!this.context) return;

    if (action === 'configure') {
      const nextTx: UartEndpointConfig = {
        baudRate:
          typeof payload?.txBaudRate === 'number' ? payload.txBaudRate : this.txConfig.baudRate,
        dataBits:
          payload?.txDataBits === 7 || payload?.txDataBits === 8
            ? (payload.txDataBits as UartDataBits)
            : this.txConfig.dataBits,
        parity:
          payload?.txParity === 'none' || payload?.txParity === 'even' || payload?.txParity === 'odd'
            ? (payload.txParity as UartParity)
            : this.txConfig.parity,
        stopBits:
          payload?.txStopBits === 1 || payload?.txStopBits === 2
            ? (payload.txStopBits as UartStopBits)
            : this.txConfig.stopBits,
      };
      const nextRx: UartEndpointConfig = {
        baudRate:
          typeof payload?.rxBaudRate === 'number' ? payload.rxBaudRate : this.rxConfig.baudRate,
        dataBits:
          payload?.rxDataBits === 7 || payload?.rxDataBits === 8
            ? (payload.rxDataBits as UartDataBits)
            : this.rxConfig.dataBits,
        parity:
          payload?.rxParity === 'none' || payload?.rxParity === 'even' || payload?.rxParity === 'odd'
            ? (payload.rxParity as UartParity)
            : this.rxConfig.parity,
        stopBits:
          payload?.rxStopBits === 1 || payload?.rxStopBits === 2
            ? (payload.rxStopBits as UartStopBits)
            : this.rxConfig.stopBits,
      };

      validateUartConfig(nextTx);
      validateUartConfig(nextRx);
      this.txConfig = nextTx;
      this.rxConfig = nextRx;

      if (typeof payload?.messageText === 'string') {
        this.messageText = payload.messageText.slice(0, 16) || 'OK';
      }

      this.computeTransfer(this.context, false);
      return;
    }

    if (action === 'select-slot') {
      this.selectedBitSlotIndex =
        typeof payload?.slotIndex === 'number' ? payload.slotIndex : null;
      return;
    }

    if (action === 'transmit') {
      if (typeof payload?.messageText === 'string') {
        this.messageText = payload.messageText.slice(0, 16) || 'OK';
      }
      this.computeTransfer(this.context, true);
    }
  }

  public getState(): UartLabState {
    return {
      txConfig: { ...this.txConfig },
      rxConfig: { ...this.rxConfig },
      messageText: this.messageText,
      rxDecodedText: this.rxDecodedText,
      baudMismatch: this.baudMismatch,
      configMismatchSummary: this.configMismatchSummary,
      framingErrorCount: this.framingErrorCount,
      parityErrorCount: this.parityErrorCount,
      bitDurationUs: this.bitDurationUs,
      transmitCount: this.transmitCount,
      frames: this.frames,
      txWaveform: this.txWaveform,
      rxWaveform: this.rxWaveform,
      selectedBitSlotIndex: this.selectedBitSlotIndex,
    };
  }

  private computeTransfer(context: SimulationContext, emitTransfer: boolean): void {
    const res = simulateUartTransfer({
      txConfig: this.txConfig,
      rxConfig: this.rxConfig,
      text: this.messageText,
      samplesPerBit: 4,
    });

    this.messageText = res.txText;
    this.rxDecodedText = res.rxDecodedText;
    this.baudMismatch = res.baudMismatch;
    this.configMismatchSummary = res.configMismatchSummary;
    this.framingErrorCount = res.framingErrorCount;
    this.parityErrorCount = res.parityErrorCount;
    this.bitDurationUs = res.bitDurationUs;
    this.frames = res.frames;
    this.txWaveform = res.txWaveform;
    this.rxWaveform = res.rxWaveform;
    this.txSamples = res.txSamples;
    this.rxSamples = res.rxSamples;

    context.peripherals.display.writeScreen('UART Serial Lab', [
      `TX: ${this.txConfig.baudRate} ${this.txConfig.dataBits}${this.txConfig.parity[0].toUpperCase()}${this.txConfig.stopBits}`,
      `RX: "${this.rxDecodedText}"`,
      this.framingErrorCount > 0 || this.parityErrorCount > 0
        ? `ERR: ${this.framingErrorCount} frame / ${this.parityErrorCount} par`
        : `Clean (${this.bitDurationUs} µs/bit)`,
    ]);

    if (emitTransfer) {
      this.transmitCount += 1;
      // Reflect transient activity on VirtualGPIO TX pin
      context.peripherals.gpio.writePin('TX', 'LOW');
      context.peripherals.gpio.writePin('TX', 'HIGH');

      const summary = `UART TX "${this.messageText}" @ ${this.txConfig.baudRate} -> RX "${this.rxDecodedText}" (framingErr=${this.framingErrorCount})`;
      context.emit('lab:signal-generated', {
        sessionId: context.sessionId,
        deviceId: context.deviceId,
        labId: 'uart',
        summary,
        seed: context.prng.initialSeed,
        synthetic: true,
      });

      context.emit('logic:signal-frame', {
        sessionId: context.sessionId,
        deviceId: context.deviceId,
        sourceLab: 'uart',
        protocolHint: 'uart',
        sampleRateHz: this.txConfig.baudRate * 4,
        timeStepUs: Number((this.bitDurationUs / 4).toFixed(2)),
        summary,
        channels: [
          { id: 'CH0', name: 'UART_TX', color: '#10b981', samples: this.txSamples },
          { id: 'CH1', name: 'UART_RX', color: '#38bdf8', samples: this.rxSamples },
        ],
        meta: {
          txConfig: this.txConfig,
          rxConfig: this.rxConfig,
          samplesPerBit: 4,
        },
      });
    }
  }
}
