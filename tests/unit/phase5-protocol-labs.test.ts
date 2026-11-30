import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { SimulationEngine } from '@/core/simulation';
import { getBreadcrumbsForPath } from '@/config/navigation';
import { PROTOCOL_LABS_METADATA } from '@/core/protocol-labs/metadata';
import { LAB_CHALLENGES, getChallengesForLab } from '@/core/protocol-labs/curriculum';
import {
  ONEWIRE_VIRTUAL_DEVICES,
  computeOneWireCrc8,
  buildOneWireRom,
} from '@/core/protocol-labs/fixtures/ibuttonFixtures';
import { buildSubGhzSpectrum, buildSubGhzWaveform } from '@/core/protocol-labs/fixtures/subghzFixtures';
import { buildSyntheticNdefRecord } from '@/core/protocol-labs/fixtures/nfcFixtures';
import { buildRfidEncodingWaveform } from '@/core/protocol-labs/fixtures/rfidFixtures';
import { buildIrPulseSequence } from '@/core/protocol-labs/fixtures/infraredFixtures';
import {
  PROTOCOL_PROGRESS_STORAGE_KEY,
  useProtocolProgressStore,
} from '@/stores/useProtocolProgressStore';

describe('Phase 5 Protocol Education Labs & Engine Integration', () => {
  let engine: SimulationEngine;

  beforeEach(() => {
    localStorage.clear();
    useProtocolProgressStore.getState().resetAllProgress();
    engine = new SimulationEngine({ maxEventListeners: 30, maxLogEntries: 300 });
    engine.initialize();
  });

  afterEach(async () => {
    vi.useRealTimers();
    if (!engine.isDisposed()) {
      await engine.dispose();
    }
  });

  it('registers all 6 protocol modules and enforces Flipper Zero vs Flipper One capabilities', async () => {
    const moduleIds = engine.listModules().map((m) => m.id);
    expect(moduleIds).toEqual(
      expect.arrayContaining([
        'protocol-subghz',
        'protocol-nfc',
        'protocol-rfid',
        'protocol-infrared',
        'protocol-ibutton',
        'protocol-ble',
      ]),
    );

    // Flipper Zero supports all 6 protocol laboratories
    for (const lab of PROTOCOL_LABS_METADATA) {
      const zeroCompat = engine.checkCompatibility('flipper-zero', lab.moduleId);
      expect(zeroCompat.compatible).toBe(true);
    }

    // Flipper One lacks subghz/nfc/rfid-125khz/infrared/ibutton, but supports BLE via bluetooth-dual
    for (const moduleId of [
      'protocol-subghz',
      'protocol-nfc',
      'protocol-rfid',
      'protocol-infrared',
      'protocol-ibutton',
    ]) {
      const oneCompat = engine.checkCompatibility('flipper-one', moduleId);
      expect(oneCompat.compatible).toBe(false);
      await expect(
        engine.createSession({ deviceId: 'flipper-one', moduleId }),
      ).rejects.toMatchObject({ code: 'INCOMPATIBLE_CAPABILITY' });
    }

    const bleOnOne = engine.checkCompatibility('flipper-one', 'protocol-ble');
    expect(bleOnOne.compatible).toBe(true);
    const bleSession = await engine.createSession({
      deviceId: 'flipper-one',
      moduleId: 'protocol-ble',
      seed: 42,
    });
    expect(bleSession.deviceId).toBe('flipper-one');
    await engine.disposeSession(bleSession.sessionId);
  });

  it('produces deterministic synthetic fixtures and cleans up active lab timers on dispose', async () => {
    vi.useFakeTimers();

    // Deterministic math checks
    expect(
      buildSubGhzWaveform({
        bits: '10101100',
        modulation: 'ASK_OOK',
        frequencyMhz: 433.92,
        amplitude: 0.8,
        noiseLevel: 0.15,
        seed: 1337,
      }),
    ).toEqual(
      buildSubGhzWaveform({
        bits: '10101100',
        modulation: 'ASK_OOK',
        frequencyMhz: 433.92,
        amplitude: 0.8,
        noiseLevel: 0.15,
        seed: 1337,
      }),
    );
    expect(
      buildSubGhzWaveform({
        bits: '10101100',
        modulation: 'ASK_OOK',
        frequencyMhz: 433.92,
        amplitude: 0.8,
        noiseLevel: 0.15,
        seed: 1337,
      }),
    ).not.toEqual(
      buildSubGhzWaveform({
        bits: '10101100',
        modulation: 'ASK_OOK',
        frequencyMhz: 433.92,
        amplitude: 0.8,
        noiseLevel: 0.15,
        seed: 9999,
      }),
    );
    const fskSpectrum = buildSubGhzSpectrum({
      centerFreqMhz: 868.35,
      modulation: 'FSK_2',
      amplitude: 0.8,
      noiseLevel: 0.05,
      bandwidthKhz: 100,
      seed: 1337,
    });
    const peakCount = fskSpectrum.filter((b) => b.isCarrierPeak).length;
    expect(peakCount).toBe(2);

    const ndefUri = buildSyntheticNdefRecord('U', 'https://lab.edu/nfc');
    expect(ndefUri.recordType).toBe('U');
    expect(ndefUri.tnfHeaderHex).toContain('0xD1');

    const manchester = buildRfidEncodingWaveform('1010', 'Manchester');
    const biphase = buildRfidEncodingWaveform('1010', 'Biphase');
    expect(manchester.length).toBeGreaterThan(0);
    expect(biphase.length).toBeGreaterThan(0);

    const necPulses = buildIrPulseSequence({
      protocolId: 'NEC_EDU',
      addressHex: '0x04',
      commandHex: '0x1A',
    });
    expect(necPulses[0].durationUs).toBe(9000);

    // Real Dallas CRC-8 check
    const thermalProbe = ONEWIRE_VIRTUAL_DEVICES[1];
    const bytes7 = [
      Number.parseInt(thermalProbe.familyCodeHex, 16),
      ...thermalProbe.serialBytesHex.map((h) => Number.parseInt(h, 16)),
    ];
    const crc = computeOneWireCrc8(bytes7);
    const rom = buildOneWireRom(thermalProbe);
    expect(rom.crcValid).toBe(true);
    expect(rom.crc8Hex).toBe(crc.toString(16).toUpperCase().padStart(2, '0'));

    // Timer cleanup check on active interval labs (Sub-GHz & BLE)
    const subSession = await engine.createSession({
      deviceId: 'flipper-zero',
      moduleId: 'protocol-subghz',
      seed: 100,
    });
    await engine.startSession(subSession.sessionId);
    expect(engine.getSession(subSession.sessionId).getScheduler().getActiveTaskIds()).toEqual([
      'subghz-spectrum-sweep',
    ]);
    await engine.disposeSession(subSession.sessionId);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('validates all 3 Sub-GHz challenges strictly from real module state', async () => {
    const session = await engine.createSession({
      deviceId: 'flipper-zero',
      moduleId: 'protocol-subghz',
      seed: 1337,
    });
    const challenges = getChallengesForLab('subghz');
    expect(challenges).toHaveLength(3);

    // Initial state should fail challenges 1, 2, 3
    for (const ch of challenges) {
      expect(ch.validate(engine.getSession(session.sessionId).getSnapshot().moduleState).passed).toBe(
        false,
      );
    }

    // Challenge 1: 868.35 MHz 2-FSK + generate
    await engine.triggerSessionAction(session.sessionId, 'configure', {
      frequencyMhz: 868.35,
      modulation: 'FSK_2',
    });
    await engine.triggerSessionAction(session.sessionId, 'generate');
    expect(
      challenges[0].validate(engine.getSession(session.sessionId).getSnapshot().moduleState).passed,
    ).toBe(true);

    // Challenge 2: noise >= 0.35, amplitude >= 0.70, comparison selected
    await engine.triggerSessionAction(session.sessionId, 'configure', {
      noiseLevel: 0.4,
      amplitude: 0.85,
      compareSampleId: 'subghz-915-packet',
    });
    expect(
      challenges[1].validate(engine.getSession(session.sessionId).getSnapshot().moduleState).passed,
    ).toBe(true);

    // Challenge 3: 915 MHz, ASK_OOK, amplitude >= 0.85, noise <= 0.10
    await engine.triggerSessionAction(session.sessionId, 'configure', {
      frequencyMhz: 915,
      modulation: 'ASK_OOK',
      amplitude: 0.9,
      noiseLevel: 0.05,
    });
    expect(
      challenges[2].validate(engine.getSession(session.sessionId).getSnapshot().moduleState).passed,
    ).toBe(true);
  });

  it('validates NFC, RFID, and Infrared challenges via real simulation actions', async () => {
    // NFC
    const nfc = await engine.createSession({ deviceId: 'flipper-zero', moduleId: 'protocol-nfc' });
    const nfcCh = getChallengesForLab('nfc');
    expect(nfcCh[0].validate(engine.getSession(nfc.sessionId).getSnapshot().moduleState).passed).toBe(false);

    await engine.triggerSessionAction(nfc.sessionId, 'select-tag', { tagId: 'nfc-type2-library' });
    await engine.triggerSessionAction(nfc.sessionId, 'detect-tag');
    expect(nfcCh[0].validate(engine.getSession(nfc.sessionId).getSnapshot().moduleState).passed).toBe(true);

    await engine.triggerSessionAction(nfc.sessionId, 'write-ndef', {
      recordType: 'U',
      text: 'https://lab.edu/nfc-guide',
    });
    expect(nfcCh[1].validate(engine.getSession(nfc.sessionId).getSnapshot().moduleState).passed).toBe(true);

    await engine.triggerSessionAction(nfc.sessionId, 'select-tag', { tagId: 'nfc-type4-conference' });
    await engine.triggerSessionAction(nfc.sessionId, 'set-compare', { tagId: 'nfc-type2-library' });
    await engine.triggerSessionAction(nfc.sessionId, 'detect-tag');
    expect(nfcCh[2].validate(engine.getSession(nfc.sessionId).getSnapshot().moduleState).passed).toBe(true);

    // RFID
    const rfid = await engine.createSession({ deviceId: 'flipper-zero', moduleId: 'protocol-rfid' });
    const rfidCh = getChallengesForLab('rfid');
    await engine.triggerSessionAction(rfid.sessionId, 'select-tag', { tagId: 'rfid-em4100-demo' });
    await engine.triggerSessionAction(rfid.sessionId, 'scan-tag');
    expect(rfidCh[0].validate(engine.getSession(rfid.sessionId).getSnapshot().moduleState).passed).toBe(true);

    await engine.triggerSessionAction(rfid.sessionId, 'select-tag', { tagId: 'rfid-biphase-demo' });
    await engine.triggerSessionAction(rfid.sessionId, 'set-compare', { tagId: 'rfid-em4100-demo' });
    await engine.triggerSessionAction(rfid.sessionId, 'scan-tag');
    expect(rfidCh[1].validate(engine.getSession(rfid.sessionId).getSnapshot().moduleState).passed).toBe(true);

    await engine.triggerSessionAction(rfid.sessionId, 'select-tag', { tagId: 'rfid-asset-pet-demo' });
    await engine.triggerSessionAction(rfid.sessionId, 'scan-tag');
    expect(rfidCh[2].validate(engine.getSession(rfid.sessionId).getSnapshot().moduleState).passed).toBe(true);

    // Infrared
    const ir = await engine.createSession({
      deviceId: 'flipper-zero',
      moduleId: 'protocol-infrared',
    });
    const irCh = getChallengesForLab('infrared');
    await engine.triggerSessionAction(ir.sessionId, 'generate');
    await engine.triggerSessionAction(ir.sessionId, 'select-pulse', { index: 0 });
    expect(irCh[0].validate(engine.getSession(ir.sessionId).getSnapshot().moduleState).passed).toBe(true);

    await engine.triggerSessionAction(ir.sessionId, 'configure', {
      protocolId: 'SIRC_EDU',
      carrierKhz: 40,
      compareProtocolId: 'NEC_EDU',
    });
    await engine.triggerSessionAction(ir.sessionId, 'generate');
    expect(irCh[1].validate(engine.getSession(ir.sessionId).getSnapshot().moduleState).passed).toBe(true);

    await engine.triggerSessionAction(ir.sessionId, 'configure', {
      protocolId: 'RC5_EDU',
      carrierKhz: 36,
      addressHex: '0x12',
      commandHex: '0x34',
    });
    await engine.triggerSessionAction(ir.sessionId, 'generate');
    expect(irCh[2].validate(engine.getSession(ir.sessionId).getSnapshot().moduleState).passed).toBe(true);
  });

  it('validates iButton Reset/Presence, empty-bus handling, and BLE GATT errors + notifications', async () => {
    vi.useFakeTimers();

    // iButton
    const ow = await engine.createSession({
      deviceId: 'flipper-zero',
      moduleId: 'protocol-ibutton',
    });
    const owCh = getChallengesForLab('ibutton');
    await engine.triggerSessionAction(ow.sessionId, 'probe-bus');
    expect(owCh[0].validate(engine.getSession(ow.sessionId).getSnapshot().moduleState).passed).toBe(true);

    await engine.triggerSessionAction(ow.sessionId, 'toggle-attach', { attached: false });
    await engine.triggerSessionAction(ow.sessionId, 'probe-bus');
    expect(owCh[1].validate(engine.getSession(ow.sessionId).getSnapshot().moduleState).passed).toBe(true);

    await engine.triggerSessionAction(ow.sessionId, 'select-device', { deviceId: 'ow-thermal-probe' });
    await engine.triggerSessionAction(ow.sessionId, 'toggle-attach', { attached: true });
    await engine.triggerSessionAction(ow.sessionId, 'set-compare', { deviceId: 'ow-serial-demo' });
    await engine.triggerSessionAction(ow.sessionId, 'probe-bus');
    expect(owCh[2].validate(engine.getSession(ow.sessionId).getSnapshot().moduleState).passed).toBe(true);

    // BLE
    const ble = await engine.createSession({ deviceId: 'flipper-zero', moduleId: 'protocol-ble' });
    const bleCh = getChallengesForLab('ble');

    // Disconnected read rejected
    await expect(
      engine.triggerSessionAction(ble.sessionId, 'read-characteristic', { uuid: '0x2A6E' }),
    ).rejects.toMatchObject({ code: 'INVALID_PERIPHERAL_INPUT' });

    await engine.triggerSessionAction(ble.sessionId, 'scan');
    await engine.triggerSessionAction(ble.sessionId, 'select-peripheral', {
      peripheralId: 'ble-env-sensor',
    });
    await engine.triggerSessionAction(ble.sessionId, 'connect');
    expect(bleCh[0].validate(engine.getSession(ble.sessionId).getSnapshot().moduleState).passed).toBe(true);

    // Invalid value outside domain rejected
    await expect(
      engine.triggerSessionAction(ble.sessionId, 'write-characteristic', {
        uuid: '0x2A6F',
        value: 'UNSAFE_VALUE',
      }),
    ).rejects.toMatchObject({ code: 'INVALID_PERIPHERAL_INPUT' });

    await engine.triggerSessionAction(ble.sessionId, 'read-characteristic', { uuid: '0x2A6E' });
    await engine.triggerSessionAction(ble.sessionId, 'write-characteristic', {
      uuid: '0x2A6F',
      value: 'FAST_POLL',
    });
    expect(bleCh[1].validate(engine.getSession(ble.sessionId).getSnapshot().moduleState).passed).toBe(true);

    await engine.startSession(ble.sessionId);
    await engine.triggerSessionAction(ble.sessionId, 'toggle-notifications', { enabled: true });
    await vi.advanceTimersByTimeAsync(1100);
    expect(bleCh[2].validate(engine.getSession(ble.sessionId).getSnapshot().moduleState).passed).toBe(true);

    await engine.disposeSession(ble.sessionId);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('persists protocol progress, milestones, and experiment history and supports clean reset', () => {
    const store = useProtocolProgressStore.getState();
    expect(LAB_CHALLENGES).toHaveLength(18);
    expect(store.getOverallCompletionPercent()).toBe(0);

    store.markLessonCompleted('subghz', 'subghz-bands');
    store.markChallengeCompleted('subghz', 'subghz-ch-fsk-band');
    store.recordExperiment({
      labId: 'subghz',
      deviceId: 'flipper-zero',
      seed: 1337,
      actionSummary: 'Synthesized 868.35 MHz 2-FSK frame',
      configSnapshot: { frequencyMhz: 868.35, modulation: 'FSK_2' },
    });

    const updated = useProtocolProgressStore.getState();
    expect(updated.progress.completedLessons.subghz).toEqual(['subghz-bands']);
    expect(updated.progress.completedChallenges.subghz).toEqual(['subghz-ch-fsk-band']);
    expect(updated.progress.unlockedMilestones).toEqual(
      expect.arrayContaining(['first-fundamentals-complete', 'first-challenge-validated']),
    );
    expect(updated.progress.history).toHaveLength(1);
    expect(localStorage.getItem(PROTOCOL_PROGRESS_STORAGE_KEY)).toBeTruthy();

    // Hydrate from localStorage safely
    updated.hydrateProgress();
    expect(useProtocolProgressStore.getState().progress.history).toHaveLength(1);

    // Reset progress
    updated.resetAllProgress();
    expect(useProtocolProgressStore.getState().getOverallCompletionPercent()).toBe(0);
    expect(localStorage.getItem(PROTOCOL_PROGRESS_STORAGE_KEY)).toBeNull();
  });

  it('resolves breadcrumbs cleanly for all /protocol-lab/<slug> routes', () => {
    expect(getBreadcrumbsForPath('/protocol-lab/subghz')).toEqual([
      { label: 'FLIPPER LAB', href: '/dashboard' },
      { label: 'Protocol Lab', href: '/protocol-lab' },
      { label: 'Sub-GHz RF' },
    ]);
    expect(getBreadcrumbsForPath('/protocol-lab/ble')).toEqual([
      { label: 'FLIPPER LAB', href: '/dashboard' },
      { label: 'Protocol Lab', href: '/protocol-lab' },
      { label: 'Bluetooth LE' },
    ]);
  });
});
