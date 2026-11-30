import { BaseSimulationModule } from '@/core/simulation/modules/SimulationModule';
import {
  buildRfidEncodingWaveform,
  buildRfidTimeline,
  RFID_VIRTUAL_TAGS,
} from '@/core/protocol-labs/fixtures/rfidFixtures';
import type { TimelineEventItem, WaveformPoint } from '@/core/protocol-labs/types';
import type { SimulationContext, SimulationModuleDescriptor } from '@/core/simulation/types';

export interface RfidLabState extends Record<string, unknown> {
  selectedTagId: string;
  compareTagId: string | null;
  tagDetected: boolean;
  scanCount: number;
  waveform: WaveformPoint[];
  compareWaveform: WaveformPoint[];
  timeline: TimelineEventItem[];
}

export class RfidLabModule extends BaseSimulationModule<RfidLabState> {
  public readonly descriptor: SimulationModuleDescriptor = {
    id: 'protocol-rfid',
    name: '125 kHz RFID Transponder Module',
    version: '1.0.0',
    description:
      'Models 125 kHz low-frequency inductive coupling, virtual tag reads, and Manchester vs Biphase encoding waveforms.',
    supportedDevices: ['flipper-zero'],
    requiredCapabilities: ['rfid-125khz'],
    requiredPeripherals: ['display'],
    defaultMode: 'interactive',
    syntheticOnly: true,
  };

  private selectedTagId = RFID_VIRTUAL_TAGS[0].id;
  private compareTagId: string | null = null;
  private tagDetected = false;
  private scanCount = 0;
  private waveform: WaveformPoint[] = [];
  private compareWaveform: WaveformPoint[] = [];
  private timeline: TimelineEventItem[] = [];

  protected onInitialize(context: SimulationContext): void {
    this.selectedTagId = RFID_VIRTUAL_TAGS[0].id;
    this.compareTagId = null;
    this.tagDetected = false;
    this.scanCount = 0;
    this.waveform = buildRfidEncodingWaveform(
      RFID_VIRTUAL_TAGS[0].bitPattern,
      RFID_VIRTUAL_TAGS[0].encoding,
    );
    this.compareWaveform = [];
    this.timeline = [];
    this.syncDisplay(context);
  }

  protected onStart(context: SimulationContext): void {
    this.scanTag(context);
  }

  protected onReset(context: SimulationContext): void {
    this.onInitialize(context);
  }

  public triggerAction(action: string, payload?: Record<string, unknown>): void {
    if (!this.context) return;

    if (action === 'select-tag' && typeof payload?.tagId === 'string') {
      const tag = RFID_VIRTUAL_TAGS.find((t) => t.id === payload.tagId);
      if (tag) {
        this.selectedTagId = tag.id;
        this.tagDetected = false;
        this.waveform = buildRfidEncodingWaveform(tag.bitPattern, tag.encoding);
        this.syncDisplay(this.context);
      }
      return;
    }

    if (action === 'set-compare') {
      this.compareTagId = typeof payload?.tagId === 'string' && payload.tagId ? payload.tagId : null;
      if (this.compareTagId) {
        const cmp = RFID_VIRTUAL_TAGS.find((t) => t.id === this.compareTagId);
        this.compareWaveform = cmp ? buildRfidEncodingWaveform(cmp.bitPattern, cmp.encoding) : [];
      } else {
        this.compareWaveform = [];
      }
      return;
    }

    if (action === 'scan-tag') {
      this.scanTag(this.context);
    }
  }

  public getState(): RfidLabState {
    return {
      selectedTagId: this.selectedTagId,
      compareTagId: this.compareTagId,
      tagDetected: this.tagDetected,
      scanCount: this.scanCount,
      waveform: [...this.waveform],
      compareWaveform: [...this.compareWaveform],
      timeline: [...this.timeline],
    };
  }

  private scanTag(context: SimulationContext): void {
    const tag = RFID_VIRTUAL_TAGS.find((t) => t.id === this.selectedTagId) ?? RFID_VIRTUAL_TAGS[0];
    this.tagDetected = true;
    this.scanCount += 1;
    this.waveform = buildRfidEncodingWaveform(tag.bitPattern, tag.encoding);
    this.timeline = buildRfidTimeline(tag);

    if (this.compareTagId) {
      const cmp = RFID_VIRTUAL_TAGS.find((t) => t.id === this.compareTagId);
      this.compareWaveform = cmp ? buildRfidEncodingWaveform(cmp.bitPattern, cmp.encoding) : [];
    }

    context.emit('lab:signal-generated', {
      sessionId: context.sessionId,
      deviceId: context.deviceId,
      labId: 'rfid',
      summary: `Scanned fictional 125 kHz ID ${tag.fictionalIdHex} (${tag.encoding})`,
      seed: context.prng.initialSeed,
      synthetic: true,
    });
    context.log('info', `125 kHz LF coil decoded synthetic tag ${tag.fictionalIdHex}`);
    this.syncDisplay(context);
  }

  private syncDisplay(context: SimulationContext): void {
    const tag = RFID_VIRTUAL_TAGS.find((t) => t.id === this.selectedTagId) ?? RFID_VIRTUAL_TAGS[0];
    context.peripherals.display.writeScreen('125 kHz RFID (Sim)', [
      this.tagDetected ? `ID: ${tag.fictionalIdHex}` : 'LF Coil Standby (125 kHz)',
      `Enc: ${tag.encoding} (${tag.dataRateBps} bps)`,
      `Scans: ${this.scanCount} · Fictional`,
    ]);
  }
}
