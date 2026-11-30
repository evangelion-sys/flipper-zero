import { BaseSimulationModule } from '@/core/simulation/modules/SimulationModule';
import {
  buildNfcExchangeTimeline,
  buildSyntheticNdefRecord,
  NFC_VIRTUAL_TAGS,
  type SynthesizedNdefRecord,
} from '@/core/protocol-labs/fixtures/nfcFixtures';
import type { TimelineEventItem } from '@/core/protocol-labs/types';
import type { SimulationContext, SimulationModuleDescriptor } from '@/core/simulation/types';

export interface NfcLabState extends Record<string, unknown> {
  selectedTagId: string;
  compareTagId: string | null;
  tagDetected: boolean;
  scanCount: number;
  lastNdefRecord: SynthesizedNdefRecord | null;
  timeline: TimelineEventItem[];
}

export class NfcLabModule extends BaseSimulationModule<NfcLabState> {
  public readonly descriptor: SimulationModuleDescriptor = {
    id: 'protocol-nfc',
    name: 'NFC Virtual Reader & Tag Module',
    version: '1.0.0',
    description:
      'Simulates 13.56 MHz virtual reader detection, fictional ISO 14443 Type 2/4 memory maps, and NDEF record synthesis.',
    supportedDevices: ['flipper-zero'],
    requiredCapabilities: ['nfc'],
    requiredPeripherals: ['display'],
    defaultMode: 'interactive',
    syntheticOnly: true,
  };

  private selectedTagId = NFC_VIRTUAL_TAGS[0].id;
  private compareTagId: string | null = null;
  private tagDetected = false;
  private scanCount = 0;
  private lastNdefRecord: SynthesizedNdefRecord | null = null;
  private timeline: TimelineEventItem[] = [];

  protected onInitialize(context: SimulationContext): void {
    this.selectedTagId = NFC_VIRTUAL_TAGS[0].id;
    this.compareTagId = null;
    this.tagDetected = false;
    this.scanCount = 0;
    this.lastNdefRecord = buildSyntheticNdefRecord('T', NFC_VIRTUAL_TAGS[0].defaultNdefText);
    this.timeline = [];
    this.syncDisplay(context);
  }

  protected onStart(context: SimulationContext): void {
    this.detectCurrentTag(context);
  }

  protected onReset(context: SimulationContext): void {
    this.onInitialize(context);
  }

  public triggerAction(action: string, payload?: Record<string, unknown>): void {
    if (!this.context) return;

    if (action === 'select-tag' && typeof payload?.tagId === 'string') {
      const tag = NFC_VIRTUAL_TAGS.find((t) => t.id === payload.tagId);
      if (tag) {
        this.selectedTagId = tag.id;
        this.tagDetected = false;
        this.timeline = [];
        this.syncDisplay(this.context);
      }
      return;
    }

    if (action === 'set-compare') {
      this.compareTagId = typeof payload?.tagId === 'string' && payload.tagId ? payload.tagId : null;
      return;
    }

    if (action === 'detect-tag') {
      this.detectCurrentTag(this.context);
      return;
    }

    if (action === 'write-ndef') {
      const recordType = payload?.recordType === 'U' ? 'U' : 'T';
      const rawText = typeof payload?.text === 'string' ? payload.text : 'FLIPPER-LAB-EDU';
      this.lastNdefRecord = buildSyntheticNdefRecord(recordType, rawText);
      this.context.log('info', `Synthesized NFC NDEF ${recordType} record (${this.lastNdefRecord.totalBytes} B)`);
      this.context.emit('lab:signal-generated', {
        sessionId: this.context.sessionId,
        deviceId: this.context.deviceId,
        labId: 'nfc',
        summary: `Synthesized NDEF ${recordType} record (${this.lastNdefRecord.textPayload})`,
        seed: this.context.prng.initialSeed,
        synthetic: true,
      });
      this.syncDisplay(this.context);
    }
  }

  public getState(): NfcLabState {
    return {
      selectedTagId: this.selectedTagId,
      compareTagId: this.compareTagId,
      tagDetected: this.tagDetected,
      scanCount: this.scanCount,
      lastNdefRecord: this.lastNdefRecord,
      timeline: [...this.timeline],
    };
  }

  private detectCurrentTag(context: SimulationContext): void {
    const tag = NFC_VIRTUAL_TAGS.find((t) => t.id === this.selectedTagId) ?? NFC_VIRTUAL_TAGS[0];
    this.tagDetected = true;
    this.scanCount += 1;
    this.timeline = buildNfcExchangeTimeline(tag);
    this.lastNdefRecord = buildSyntheticNdefRecord(
      tag.defaultNdefText.startsWith('http') ? 'U' : 'T',
      tag.defaultNdefText,
    );

    context.emit('lab:signal-generated', {
      sessionId: context.sessionId,
      deviceId: context.deviceId,
      labId: 'nfc',
      summary: `Virtual NFC reader detected ${tag.name} (UID ${tag.fictionalUid})`,
      seed: context.prng.initialSeed,
      synthetic: true,
    });
    context.log('info', `Detected virtual NFC tag ${tag.fictionalUid} (${tag.tagStandard})`);
    this.syncDisplay(context);
  }

  private syncDisplay(context: SimulationContext): void {
    const tag = NFC_VIRTUAL_TAGS.find((t) => t.id === this.selectedTagId) ?? NFC_VIRTUAL_TAGS[0];
    context.peripherals.display.writeScreen('NFC 13.56 MHz (Sim)', [
      this.tagDetected ? `UID: ${tag.fictionalUid}` : 'Polling 13.56 MHz Field...',
      `Std: ${tag.tagStandard.split('/')[0].trim()}`,
      `Scans: ${this.scanCount} · NDEF: ${this.lastNdefRecord?.recordType ?? '-'}`,
    ]);
  }
}
