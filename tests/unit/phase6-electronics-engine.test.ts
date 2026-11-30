import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { SimulationEngine } from '@/core/simulation';
import { getBreadcrumbsForPath } from '@/config/navigation';
import { ELECTRONICS_LABS_METADATA } from '@/core/electronics/metadata';
import {
  ELECTRONICS_CHALLENGES,
  getElectronicsChallenges,
} from '@/core/electronics/curriculum';
import { getPinoutReferenceForDevice } from '@/core/electronics/pinouts';
import {
  WORKBENCH_COMPONENT_CATALOG,
  createStarterCircuit,
  evaluateWorkbenchCircuit,
} from '@/core/electronics/workbenchSolver';
import {
  decodeI2cFromLogicSamples,
  decodeSpiFromLogicSamples,
  decodeUartFromLogicSamples,
  analyzeDigitalEdges,
} from '@/core/electronics/logicDecoders';
import {
  executeI2cTransaction,
  generateSpiTransfer,
  I2C_CATALOG_PERIPHERALS,
  simulateUartTransfer,
  validateI2c7BitAddress,
} from '@/core/electronics/serialProtocols';
import {
  PROTOCOL_PROGRESS_STORAGE_KEY,
  useProtocolProgressStore,
} from '@/stores/useProtocolProgressStore';
import { useLogicStreamStore } from '@/stores/useLogicStreamStore';
import { useSimulationStore } from '@/stores/useSimulationStore';

describe('Phase 6 Electronics Studio, GPIO, Serial & USB Engine', () => {
  let engine: SimulationEngine;

  beforeEach(async () => {
    localStorage.clear();
    useProtocolProgressStore.getState().resetAllProgress();
    useLogicStreamStore.getState().clearBuffer();
    await useSimulationStore.getState().resetEngineForTests();
    engine = new SimulationEngine({ maxEventListeners: 40, maxLogEntries: 300 });
    engine.initialize();
  });

  afterEach(async () => {
    if (!engine.isDisposed()) {
      await engine.dispose();
    }
    await useSimulationStore.getState().resetEngineForTests();
  });

  it('registers all 7 electronics modules and enforces Flipper Zero vs Flipper One capabilities', async () => {
    const moduleIds = engine.listModules().map((m) => m.id);
    expect(moduleIds).toEqual(
      expect.arrayContaining([
        'electronics-workbench',
        'electronics-gpio',
        'electronics-uart',
        'electronics-spi',
        'electronics-i2c',
        'electronics-usb',
        'electronics-logic-analyzer',
      ]),
    );

    for (const lab of ELECTRONICS_LABS_METADATA) {
      expect(engine.checkCompatibility('flipper-zero', lab.moduleId).compatible).toBe(true);
    }

    // Flipper One lacks Flipper Zero verified GPIO/serial buses
    for (const modId of ['electronics-gpio', 'electronics-uart', 'electronics-spi', 'electronics-i2c']) {
      expect(engine.checkCompatibility('flipper-one', modId).compatible).toBe(false);
      await expect(
        engine.createSession({ deviceId: 'flipper-one', moduleId: modId }),
      ).rejects.toMatchObject({ code: 'INCOMPATIBLE_CAPABILITY' });
    }

    // Flipper One supports workbench, usb (via hardware-modules), and logic-analyzer
    for (const modId of ['electronics-workbench', 'electronics-usb', 'electronics-logic-analyzer']) {
      expect(engine.checkCompatibility('flipper-one', modId).compatible).toBe(true);
    }

    // Pinout certainty guarantees
    expect(getPinoutReferenceForDevice('flipper-zero').certainty).toBe('verified-hardware');
    expect(getPinoutReferenceForDevice('flipper-one').certainty).toBe('conceptual');
  });

  it('evaluates all 12 workbench components, detects shorts/polarity/missing resistors, and bridges VirtualGPIO PA7', async () => {
    expect(WORKBENCH_COMPONENT_CATALOG).toHaveLength(12);

    // Direct 0 ohm short circuit warning
    const shortEval = evaluateWorkbenchCircuit(
      [
        { id: 'pwr', type: 'power-source', label: '3.3V', x: 0, y: 0, rotation: 0, voltageVolts: 3.3 },
      ],
      [
        { id: 'w-short', fromComponentId: 'pwr', fromPinId: 'vcc', toComponentId: 'pwr', toPinId: 'gnd', color: '#fff' },
      ],
    );
    expect(shortEval.shortDetected).toBe(true);
    expect(shortEval.warnings.some((w) => w.code === 'SHORT_CIRCUIT')).toBe(true);

    // Reversed LED polarity + missing resistor checks
    const revEval = evaluateWorkbenchCircuit(
      [
        { id: 'pwr', type: 'power-source', label: '3.3V', x: 0, y: 0, rotation: 0, voltageVolts: 3.3 },
        { id: 'led', type: 'led', label: 'LED1', x: 100, y: 0, rotation: 0 },
      ],
      [
        { id: 'w1', fromComponentId: 'pwr', fromPinId: 'vcc', toComponentId: 'led', toPinId: 'cathode', color: '#fff' },
        { id: 'w2', fromComponentId: 'led', fromPinId: 'anode', toComponentId: 'pwr', toPinId: 'gnd', color: '#fff' },
      ],
    );
    expect(revEval.ledLitCount).toBe(0);
    expect(revEval.warnings.some((w) => w.code === 'REVERSED_POLARITY')).toBe(true);

    const noResEval = evaluateWorkbenchCircuit(
      [
        { id: 'pwr', type: 'power-source', label: '3.3V', x: 0, y: 0, rotation: 0, voltageVolts: 3.3 },
        { id: 'led', type: 'led', label: 'LED1', x: 100, y: 0, rotation: 0 },
      ],
      [
        { id: 'w1', fromComponentId: 'pwr', fromPinId: 'vcc', toComponentId: 'led', toPinId: 'anode', color: '#fff' },
        { id: 'w2', fromComponentId: 'led', fromPinId: 'cathode', toComponentId: 'pwr', toPinId: 'gnd', color: '#fff' },
      ],
    );
    expect(noResEval.warnings.some((w) => w.code === 'MISSING_RESISTOR')).toBe(true);

    // Full Workbench SimulationModule + all 3 Workbench Challenges
    const wb = await engine.createSession({ deviceId: 'flipper-zero', moduleId: 'electronics-workbench' });
    const wbCh = getElectronicsChallenges('workbench');

    await engine.triggerSessionAction(wb.sessionId, 'load-starter', { presetId: 'button-led' });
    await engine.triggerSessionAction(wb.sessionId, 'toggle-component', { id: 'btn-1', pressed: true });
    expect(wbCh[0].validate(engine.getSession(wb.sessionId).getSnapshot().moduleState).passed).toBe(true);

    await engine.triggerSessionAction(wb.sessionId, 'load-starter', { presetId: 'logic-gate' });
    await engine.triggerSessionAction(wb.sessionId, 'toggle-component', { id: 'sw-b', closed: true });
    expect(wbCh[1].validate(engine.getSession(wb.sessionId).getSnapshot().moduleState).passed).toBe(true);

    await engine.triggerSessionAction(wb.sessionId, 'load-starter', { presetId: 'gpio-led' });
    await engine.triggerSessionAction(wb.sessionId, 'set-gpio-pin', {
      pinId: 'PA7',
      mode: 'output',
      level: 'HIGH',
    });
    expect(wbCh[2].validate(engine.getSession(wb.sessionId).getSnapshot().moduleState).passed).toBe(true);
    expect(createStarterCircuit('switch-circuit').components.length).toBeGreaterThanOrEqual(4);
  });

  it('controls VirtualGPIO directly in GPIO Studio with safety guards and validates all GPIO challenges', async () => {
    const gpioSession = await engine.createSession({
      deviceId: 'flipper-zero',
      moduleId: 'electronics-gpio',
    });
    const gpioCh = getElectronicsChallenges('gpio');

    // Reject writing directly to fixed power pin or input pin
    await expect(
      engine.triggerSessionAction(gpioSession.sessionId, 'write-level', {
        pinId: 'PB3',
        level: 'HIGH',
      }),
    ).rejects.toMatchObject({ code: 'INVALID_GPIO_OPERATION' });

    await expect(
      engine.triggerSessionAction(gpioSession.sessionId, 'set-mode', {
        pinId: '3V3',
        mode: 'output',
      }),
    ).rejects.toMatchObject({ code: 'INVALID_GPIO_OPERATION' });

    // Challenge 1: PB2 OUTPUT HIGH
    await engine.triggerSessionAction(gpioSession.sessionId, 'set-mode', { pinId: 'PB2', mode: 'output' });
    await engine.triggerSessionAction(gpioSession.sessionId, 'write-level', { pinId: 'PB2', level: 'HIGH' });
    let snap = engine.getSession(gpioSession.sessionId).getSnapshot();
    expect(gpioCh[0].validate(snap.moduleState, { gpioPins: snap.peripherals.gpio.pins }).passed).toBe(true);

    // Challenge 2: External button input on PB3
    await engine.triggerSessionAction(gpioSession.sessionId, 'simulate-external-button', {
      pinId: 'PB3',
      high: true,
    });
    snap = engine.getSession(gpioSession.sessionId).getSnapshot();
    expect(gpioCh[1].validate(snap.moduleState, { gpioPins: snap.peripherals.gpio.pins }).passed).toBe(true);

    // Challenge 3: Virtual LED on PA7 with >= 2 transitions leaving PA7 HIGH
    await engine.triggerSessionAction(gpioSession.sessionId, 'attach-led', { pinId: 'PA7' });
    await engine.triggerSessionAction(gpioSession.sessionId, 'write-level', { pinId: 'PA7', level: 'HIGH' });
    await engine.triggerSessionAction(gpioSession.sessionId, 'write-level', { pinId: 'PA7', level: 'LOW' });
    await engine.triggerSessionAction(gpioSession.sessionId, 'write-level', { pinId: 'PA7', level: 'HIGH' });
    snap = engine.getSession(gpioSession.sessionId).getSnapshot();
    expect(gpioCh[2].validate(snap.moduleState, { gpioPins: snap.peripherals.gpio.pins }).passed).toBe(true);
  });

  it('runs UART, SPI (Modes 0-3), I2C (reserved address + ACK/NACK), and USB isolated labs + challenges', async () => {
    // UART
    const uart = await engine.createSession({ deviceId: 'flipper-zero', moduleId: 'electronics-uart' });
    const uartCh = getElectronicsChallenges('uart');
    await engine.triggerSessionAction(uart.sessionId, 'transmit', { messageText: 'FLIPPER' });
    expect(uartCh[0].validate(engine.getSession(uart.sessionId).getSnapshot().moduleState).passed).toBe(true);

    await engine.triggerSessionAction(uart.sessionId, 'configure', { txParity: 'even', rxParity: 'even' });
    await engine.triggerSessionAction(uart.sessionId, 'transmit', { messageText: 'LAB' });
    expect(uartCh[1].validate(engine.getSession(uart.sessionId).getSnapshot().moduleState).passed).toBe(true);

    await engine.triggerSessionAction(uart.sessionId, 'configure', { txBaudRate: 115200, rxBaudRate: 9600 });
    await engine.triggerSessionAction(uart.sessionId, 'transmit', { messageText: 'TEST' });
    expect(uartCh[2].validate(engine.getSession(uart.sessionId).getSnapshot().moduleState).passed).toBe(true);

    // SPI Modes 0-3 + validation
    const spi = await engine.createSession({ deviceId: 'flipper-zero', moduleId: 'electronics-spi' });
    const spiCh = getElectronicsChallenges('spi');
    await expect(
      engine.triggerSessionAction(spi.sessionId, 'transfer', { mosiHexInput: '9F 01 02 03 04' }),
    ).rejects.toMatchObject({ code: 'INVALID_PERIPHERAL_INPUT' });

    await engine.triggerSessionAction(spi.sessionId, 'configure', { mode: 0, mosiHexInput: '9F 01' });
    await engine.triggerSessionAction(spi.sessionId, 'transfer');
    expect(spiCh[0].validate(engine.getSession(spi.sessionId).getSnapshot().moduleState).passed).toBe(true);

    await engine.triggerSessionAction(spi.sessionId, 'configure', { mode: 3 });
    await engine.triggerSessionAction(spi.sessionId, 'transfer');
    await engine.triggerSessionAction(spi.sessionId, 'select-cycle', { cycleIndex: 3 });
    expect(spiCh[1].validate(engine.getSession(spi.sessionId).getSnapshot().moduleState).passed).toBe(true);

    await engine.triggerSessionAction(spi.sessionId, 'configure', { clockKhz: 4000, mosiHexInput: 'AA 55 F0' });
    await engine.triggerSessionAction(spi.sessionId, 'transfer');
    expect(spiCh[2].validate(engine.getSession(spi.sessionId).getSnapshot().moduleState).passed).toBe(true);

    // I2C reserved validation + scan + ACK + NACK + EEPROM write
    expect(validateI2c7BitAddress(0x03).valid).toBe(false);
    expect(validateI2c7BitAddress(0x7c).valid).toBe(false);
    expect(validateI2c7BitAddress(0x48).valid).toBe(true);

    const i2c = await engine.createSession({ deviceId: 'flipper-zero', moduleId: 'electronics-i2c' });
    const i2cCh = getElectronicsChallenges('i2c');
    await expect(
      engine.triggerSessionAction(i2c.sessionId, 'add-peripheral', { address7Bit: 0x02 }),
    ).rejects.toMatchObject({ code: 'INVALID_PERIPHERAL_INPUT' });

    await engine.triggerSessionAction(i2c.sessionId, 'scan');
    await engine.triggerSessionAction(i2c.sessionId, 'execute', {
      address7Bit: 0x48,
      operation: 'read',
      registerHex: '0x00',
    });
    expect(i2cCh[0].validate(engine.getSession(i2c.sessionId).getSnapshot().moduleState).passed).toBe(true);

    await engine.triggerSessionAction(i2c.sessionId, 'execute', {
      address7Bit: 0x29,
      operation: 'read',
      registerHex: '0x00',
    });
    expect(i2cCh[1].validate(engine.getSession(i2c.sessionId).getSnapshot().moduleState).passed).toBe(true);

    await engine.triggerSessionAction(i2c.sessionId, 'execute', {
      address7Bit: 0x50,
      operation: 'write',
      registerHex: '0x00',
      writeValueHex: '0xAA',
    });
    expect(i2cCh[2].validate(engine.getSession(i2c.sessionId).getSnapshot().moduleState).passed).toBe(true);

    // USB Architecture & isolated HID
    const usb = await engine.createSession({ deviceId: 'flipper-one', moduleId: 'electronics-usb' });
    const usbCh = getElectronicsChallenges('usb');
    await engine.triggerSessionAction(usb.sessionId, 'select-device', { deviceId: 'usb-cdc-serial' });
    await engine.triggerSessionAction(usb.sessionId, 'run-enumeration');
    expect(usbCh[0].validate(engine.getSession(usb.sessionId).getSnapshot().moduleState).passed).toBe(true);

    await engine.triggerSessionAction(usb.sessionId, 'select-device', { deviceId: 'usb-hid-isolated' });
    await engine.triggerSessionAction(usb.sessionId, 'build-hid-report', {
      modifierMask: 0x02,
      usageHex: '0x04',
    });
    expect(usbCh[1].validate(engine.getSession(usb.sessionId).getSnapshot().moduleState).passed).toBe(true);

    await engine.triggerSessionAction(usb.sessionId, 'select-device', { deviceId: 'usb-msc-concept' });
    await engine.triggerSessionAction(usb.sessionId, 'run-enumeration');
    expect(usbCh[2].validate(engine.getSession(usb.sessionId).getSnapshot().moduleState).passed).toBe(true);
  });

  it('decodes genuine UART, SPI Modes 0-3, and I2C waveforms in Logic Analyzer within 2048-sample cap', async () => {
    // 1. Algorithmic UART decode check directly on generated waveform samples
    const uartTx = simulateUartTransfer({
      txConfig: { baudRate: 115200, dataBits: 8, parity: 'none', stopBits: 1 },
      rxConfig: { baudRate: 115200, dataBits: 8, parity: 'none', stopBits: 1 },
      text: 'HI',
      samplesPerBit: 4,
    });
    const decodedUart = decodeUartFromLogicSamples(uartTx.txSamples, { samplesPerBit: 4 });
    expect(decodedUart.map((d) => d.asciiValue).join('')).toBe('HI');
    expect(analyzeDigitalEdges(uartTx.txSamples).fallingEdges).toBeGreaterThanOrEqual(2);

    // 2. Algorithmic SPI Mode 0 and Mode 3 decode check
    for (const mode of [0, 1, 2, 3] as const) {
      const spi = generateSpiTransfer({ mode, clockKhz: 1000, mosiHex: '9F 01' });
      const dec = decodeSpiFromLogicSamples({
        sclk: spi.sclkSamples,
        mosi: spi.mosiSamples,
        miso: spi.misoSamples,
        cs: spi.csSamples,
        mode,
      });
      expect(dec.map((d) => d.hexValue)).toEqual(['0x9F', '0x01']);
    }

    // 3. Algorithmic I2C START / ADDR / DATA / STOP decode check
    const i2c = executeI2cTransaction({
      address7Bit: 0x48,
      operation: 'read',
      registerHex: '0x00',
      registeredPeripherals: [...I2C_CATALOG_PERIPHERALS],
    });
    const decI2c = decodeI2cFromLogicSamples(i2c.result.sdaSamples, i2c.result.sclSamples);
    expect(decI2c.some((d) => d.label === 'START')).toBe(true);
    expect(decI2c.some((d) => d.label.includes('ADDR 0x48 R (ACK)'))).toBe(true);
    expect(decI2c.some((d) => d.label === 'STOP')).toBe(true);

    // 4. LogicAnalyzerModule buffer cap <= 2048 + all 3 Logic Analyzer challenges
    const la = await engine.createSession({
      deviceId: 'flipper-zero',
      moduleId: 'electronics-logic-analyzer',
    });
    const laCh = getElectronicsChallenges('logic-analyzer');

    const hugeSamples = Array.from({ length: 3000 }, (_, i) => ((i % 2) as 0 | 1));
    await engine.triggerSessionAction(la.sessionId, 'ingest-frame', {
      channels: [{ id: 'CH0', name: 'BIG', color: '#10b981', samples: hugeSamples }],
      summary: 'Oversized capture test',
    });
    const cappedLen = (engine.getSession(la.sessionId).getSnapshot().moduleState.channels as Array<{ samples: number[] }>)[0].samples.length;
    expect(cappedLen).toBe(2048);

    await engine.triggerSessionAction(la.sessionId, 'capture-source', { source: 'uart' });
    expect(laCh[0].validate(engine.getSession(la.sessionId).getSnapshot().moduleState).passed).toBe(true);

    await engine.triggerSessionAction(la.sessionId, 'capture-source', { source: 'spi' });
    await engine.triggerSessionAction(la.sessionId, 'set-view', { cursorIndex: 6 });
    expect(laCh[1].validate(engine.getSession(la.sessionId).getSnapshot().moduleState).passed).toBe(true);

    await engine.triggerSessionAction(la.sessionId, 'capture-source', { source: 'i2c' });
    expect(laCh[2].validate(engine.getSession(la.sessionId).getSnapshot().moduleState).passed).toBe(true);
  });

  it('tracks Phase 6 Electronics curriculum progress, milestones, and breadcrumbs cleanly', () => {
    expect(ELECTRONICS_CHALLENGES).toHaveLength(21);
    const store = useProtocolProgressStore.getState();
    expect(store.getElectronicsOverallCompletionPercent()).toBe(0);

    store.markLessonCompleted('uart', 'uart-framing');
    store.markChallengeCompleted('uart', 'uart-ch-valid-frame');
    store.recordExperiment({
      labId: 'uart',
      deviceId: 'flipper-zero',
      seed: 1337,
      actionSummary: 'Transmitted UART FLIPPER',
      configSnapshot: { baudRate: 115200 },
    });

    const updated = useProtocolProgressStore.getState();
    expect(updated.getElectronicsLabCompletionPercent('uart')).toBeGreaterThan(0);
    expect(updated.getOverallCompletionPercent()).toBe(0); // Isolated from Phase 5 protocol count
    expect(localStorage.getItem(PROTOCOL_PROGRESS_STORAGE_KEY)).toBeTruthy();

    expect(getBreadcrumbsForPath('/electronics-lab/logic-analyzer')).toEqual([
      { label: 'FLIPPER LAB', href: '/dashboard' },
      { label: 'Electronics Lab', href: '/electronics-lab' },
      { label: 'Logic Analyzer' },
    ]);
  });
});
