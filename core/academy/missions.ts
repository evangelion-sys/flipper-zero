import type {
  MissionDefinition,
  MissionDomain,
  MissionRuntimeContext,
  MissionTaskItem,
  MissionValidationResult,
} from '@/core/academy/types';
import type { ElectronicsWorkbenchState } from '@/core/simulation/modules/electronics/ElectronicsWorkbenchModule';
import type { GpioStudioState } from '@/core/simulation/modules/electronics/GpioStudioModule';
import type { UartLabState } from '@/core/simulation/modules/electronics/UartLabModule';
import type { SpiLabState } from '@/core/simulation/modules/electronics/SpiLabModule';
import type { I2cLabState } from '@/core/simulation/modules/electronics/I2cLabModule';
import type { LogicAnalyzerState } from '@/core/simulation/modules/electronics/LogicAnalyzerModule';
import type { SubGhzLabState } from '@/core/simulation/modules/protocols/SubGhzLabModule';
import type { NfcLabState } from '@/core/simulation/modules/protocols/NfcLabModule';
import type { RfidLabState } from '@/core/simulation/modules/protocols/RfidLabModule';
import type { InfraredLabState } from '@/core/simulation/modules/protocols/InfraredLabModule';
import type { BleLabState } from '@/core/simulation/modules/protocols/BleLabModule';

function evaluateMissionTasks(
  tasks: MissionTaskItem[],
  ctx: MissionRuntimeContext,
  successFeedback: string,
  failureHint: string,
): MissionValidationResult {
  const passedTaskIds = tasks.filter((t) => t.check(ctx)).map((t) => t.id);
  const totalTasks = tasks.length;
  const passed = totalTasks > 0 && passedTaskIds.length === totalTasks;
  const scorePercent = totalTasks === 0 ? 0 : Math.round((passedTaskIds.length / totalTasks) * 100);
  return {
    passed,
    scorePercent,
    passedTaskIds,
    totalTasks,
    feedback: passed
      ? successFeedback
      : `${passedTaskIds.length}/${totalTasks} verification checks passed. ${failureHint}`,
  };
}

function getSubGhzState(ctx: MissionRuntimeContext): SubGhzLabState | null {
  if (!ctx.session || ctx.session.moduleId !== 'protocol-subghz') return null;
  return (ctx.session.getSnapshot().moduleState as SubGhzLabState | undefined) ?? null;
}

function getNfcState(ctx: MissionRuntimeContext): NfcLabState | null {
  if (!ctx.session || ctx.session.moduleId !== 'protocol-nfc') return null;
  return (ctx.session.getSnapshot().moduleState as NfcLabState | undefined) ?? null;
}

function getRfidState(ctx: MissionRuntimeContext): RfidLabState | null {
  if (!ctx.session || ctx.session.moduleId !== 'protocol-rfid') return null;
  return (ctx.session.getSnapshot().moduleState as RfidLabState | undefined) ?? null;
}

function getIrState(ctx: MissionRuntimeContext): InfraredLabState | null {
  if (!ctx.session || ctx.session.moduleId !== 'protocol-infrared') return null;
  return (ctx.session.getSnapshot().moduleState as InfraredLabState | undefined) ?? null;
}

function getBleState(ctx: MissionRuntimeContext): BleLabState | null {
  if (!ctx.session || ctx.session.moduleId !== 'protocol-ble') return null;
  return (ctx.session.getSnapshot().moduleState as BleLabState | undefined) ?? null;
}

function getWorkbenchState(ctx: MissionRuntimeContext): ElectronicsWorkbenchState | null {
  if (!ctx.session || ctx.session.moduleId !== 'electronics-workbench') return null;
  return (ctx.session.getSnapshot().moduleState as ElectronicsWorkbenchState | undefined) ?? null;
}

function getGpioState(ctx: MissionRuntimeContext): GpioStudioState | null {
  if (!ctx.session || ctx.session.moduleId !== 'electronics-gpio') return null;
  return (ctx.session.getSnapshot().moduleState as GpioStudioState | undefined) ?? null;
}

function getUartState(ctx: MissionRuntimeContext): UartLabState | null {
  if (!ctx.session || ctx.session.moduleId !== 'electronics-uart') return null;
  return (ctx.session.getSnapshot().moduleState as UartLabState | undefined) ?? null;
}

function getSpiState(ctx: MissionRuntimeContext): SpiLabState | null {
  if (!ctx.session || ctx.session.moduleId !== 'electronics-spi') return null;
  return (ctx.session.getSnapshot().moduleState as SpiLabState | undefined) ?? null;
}

function getI2cState(ctx: MissionRuntimeContext): I2cLabState | null {
  if (!ctx.session || ctx.session.moduleId !== 'electronics-i2c') return null;
  return (ctx.session.getSnapshot().moduleState as I2cLabState | undefined) ?? null;
}

function getLogicState(ctx: MissionRuntimeContext): LogicAnalyzerState | null {
  if (!ctx.session || ctx.session.moduleId !== 'electronics-logic-analyzer') return null;
  return (ctx.session.getSnapshot().moduleState as LogicAnalyzerState | undefined) ?? null;
}

export const ACADEMY_MISSIONS: readonly MissionDefinition[] = [
  // =========================================================================
  // DOMAIN 1: WIRELESS & PROTOCOL MISSIONS (6)
  // =========================================================================
  {
    id: 'mission-subghz-waveform',
    domain: 'wireless-protocol',
    title: 'Sub-GHz Waveform & Carrier Synthesis',
    difficulty: 'foundation',
    estimatedMinutes: 6,
    summary: 'Configure the virtual CC1101 radio to the 868.35 MHz ISM band using ASK/OOK and synthesize a captured signal.',
    briefing:
      'An educational telemetry beacon operates around 868.35 MHz with ASK/OOK envelope keying. Reconfigure the Sub-GHz lab from its default frequency and generate at least one synthetic waveform.',
    targetKind: 'simulation-module',
    moduleId: 'protocol-subghz',
    deviceId: 'flipper-zero',
    labType: 'subghz',
    learningObjectives: [
      'Tune virtual Sub-GHz carrier parameters across regional ISM bands.',
      'Synthesize an ASK/OOK modulated waveform and inspect spectrum center peak.',
    ],
    prerequisites: [],
    hints: [
      'Target carrier frequency is 868.35 MHz (within 868.0–868.6 MHz).',
      'Ensure Modulation is set to ASK / OOK and click Generate Signal after updating frequency.',
    ],
    rubric: [
      { criterion: 'Carrier tuned to 868 MHz ISM window', weightPercent: 40 },
      { criterion: 'ASK/OOK modulation active', weightPercent: 30 },
      { criterion: 'Synthetic frame generated', weightPercent: 30 },
    ],
    solutionExplanation:
      'Configuring frequencyMhz=868.35 and modulation=ASK_OOK before triggering signal synthesis shifts the carrier envelope into the European 868 MHz ISM band while displaying discrete high/low carrier amplitude bursts.',
    initializeWorkspace: async ({ session }) => {
      if (!session) return;
      await session.reset();
      await session.triggerAction('configure', {
        frequencyMhz: 433.92,
        modulation: 'FSK_2',
        noiseLevel: 0.1,
      });
    },
    tasks: [
      {
        id: 'freq-868',
        title: 'Tune carrier to 868.0–868.6 MHz band',
        detail: 'Adjust carrier frequency away from 433.92 MHz into the 868 MHz ISM band.',
        check: (ctx) => {
          const st = getSubGhzState(ctx);
          return Boolean(st && st.frequencyMhz >= 868.0 && st.frequencyMhz <= 868.6);
        },
      },
      {
        id: 'mod-ask',
        title: 'Select ASK/OOK modulation',
        detail: 'Switch modulation mode to ASK_OOK.',
        check: (ctx) => getSubGhzState(ctx)?.modulation === 'ASK_OOK',
      },
      {
        id: 'gen-frame',
        title: 'Synthesize Sub-GHz waveform',
        detail: 'Generate a synthetic waveform capture on the configured parameters.',
        check: (ctx) => (getSubGhzState(ctx)?.generationCount ?? 0) >= 1,
      },
    ],
    validate: (ctx) =>
      evaluateMissionTasks(
        ACADEMY_MISSIONS[0].tasks,
        ctx,
        '868 MHz ASK/OOK carrier synthesized cleanly in the Sub-GHz module.',
        'Check frequency (868.35 MHz), ASK/OOK mode, and click Generate Signal.',
      ),
  },
  {
    id: 'mission-modulation-compare',
    domain: 'wireless-protocol',
    title: 'ASK/OOK vs. 2-FSK Modulation Comparison',
    difficulty: 'intermediate',
    estimatedMinutes: 7,
    summary: 'Switch to 2-FSK frequency deviation, enable dual-waveform comparison, and observe twin spectral peaks.',
    briefing:
      'To distinguish frequency keying from amplitude keying, activate 2-FSK mode and attach a comparison trace so both envelopes appear together.',
    targetKind: 'simulation-module',
    moduleId: 'protocol-subghz',
    deviceId: 'flipper-zero',
    labType: 'subghz',
    learningObjectives: ['Contrast single-tone ASK spectra against twin-tone 2-FSK spectra.'],
    prerequisites: ['mission-subghz-waveform'],
    hints: [
      'Choose FSK_2 modulation and select any non-empty comparison signal sample.',
      'Trigger Generate Signal after activating comparison.',
    ],
    rubric: [
      { criterion: '2-FSK modulation enabled', weightPercent: 40 },
      { criterion: 'Comparison trace populated', weightPercent: 40 },
      { criterion: 'Waveform synthesized', weightPercent: 20 },
    ],
    solutionExplanation:
      'Setting modulation to FSK_2 while populating a comparison sample lets the spectrum analyzer display dual mark/space frequency deviation lobes next to the reference OOK waveform.',
    initializeWorkspace: async ({ session }) => {
      if (!session) return;
      await session.reset();
      await session.triggerAction('configure', {
        frequencyMhz: 433.92,
        modulation: 'ASK_OOK',
        compareSampleId: null,
      });
    },
    tasks: [
      {
        id: 'mod-fsk',
        title: 'Enable FSK_2 modulation',
        detail: 'Switch Sub-GHz modulation from ASK_OOK to FSK_2.',
        check: (ctx) => getSubGhzState(ctx)?.modulation === 'FSK_2',
      },
      {
        id: 'compare-set',
        title: 'Attach comparison waveform',
        detail: 'Select a comparison preset so two signals can be inspected side-by-side.',
        check: (ctx) => Boolean(getSubGhzState(ctx)?.compareSampleId),
      },
      {
        id: 'gen-count',
        title: 'Generate updated waveform',
        detail: 'Run signal synthesis with FSK_2 and comparison enabled.',
        check: (ctx) => (getSubGhzState(ctx)?.generationCount ?? 0) >= 1,
      },
    ],
    validate: (ctx) =>
      evaluateMissionTasks(
        ACADEMY_MISSIONS[1].tasks,
        ctx,
        '2-FSK modulation and side-by-side comparison waveform verified.',
        'Enable FSK_2, choose a comparison sample, and generate the signal.',
      ),
  },
  {
    id: 'mission-nfc-memory',
    domain: 'wireless-protocol',
    title: 'NFC Tag Activation & NDEF Memory Inspection',
    difficulty: 'foundation',
    estimatedMinutes: 7,
    summary: 'Activate a 13.56 MHz synthetic NFC tag, inspect UID/ATQA/SAK, and write an NDEF Text or URI record.',
    briefing:
      'Perform anti-collision field detection on an isolated virtual NTAG target and encode a structured NDEF payload into its user memory pages.',
    targetKind: 'simulation-module',
    moduleId: 'protocol-nfc',
    deviceId: 'flipper-zero',
    labType: 'nfc',
    learningObjectives: ['Understand NFC Type-A detection and TLV NDEF payload encoding.'],
    prerequisites: [],
    hints: [
      'Click Detect Tag (13.56 MHz) first.',
      'Enter non-empty NDEF text or URL and run Write Synthetic NDEF Record.',
    ],
    rubric: [
      { criterion: 'Tag activated & UID read', weightPercent: 40 },
      { criterion: 'NDEF record encoded', weightPercent: 60 },
    ],
    solutionExplanation:
      'Detecting the synthetic card performs REQA -> ATQA -> UID -> SAK activation, unlocking NDEF payload encoding across user memory pages.',
    initializeWorkspace: async ({ session }) => {
      if (!session) return;
      await session.reset();
    },
    tasks: [
      {
        id: 'nfc-detect',
        title: 'Activate 13.56 MHz tag field',
        detail: 'Detect the selected virtual NFC tag.',
        check: (ctx) => getNfcState(ctx)?.tagDetected === true,
      },
      {
        id: 'nfc-ndef',
        title: 'Encode synthetic NDEF record',
        detail: 'Write a Text (T) or URI (U) NDEF payload to tag memory.',
        check: (ctx) => Boolean(getNfcState(ctx)?.lastNdefRecord?.textPayload?.trim()),
      },
    ],
    validate: (ctx) =>
      evaluateMissionTasks(
        ACADEMY_MISSIONS[2].tasks,
        ctx,
        'NFC tag activated and synthetic NDEF payload written to memory pages.',
        'Run Detect Tag first, then write an NDEF record.',
      ),
  },
  {
    id: 'mission-rfid-compare',
    domain: 'wireless-protocol',
    title: '125 kHz LF RFID Framing Comparison',
    difficulty: 'foundation',
    estimatedMinutes: 6,
    summary: 'Scan a synthetic 125 kHz RFID credential while comparing two different LF encoding formats.',
    briefing:
      'Low-frequency access cards differ in modulation (Manchester ASK vs. FSK2a). Select a comparison tag and scan the primary tag.',
    targetKind: 'simulation-module',
    moduleId: 'protocol-rfid',
    deviceId: 'flipper-zero',
    labType: 'rfid',
    learningObjectives: ['Distinguish 125 kHz Manchester ASK and FSK framing patterns.'],
    prerequisites: [],
    hints: ['Select a comparison tag ID and click Scan 125 kHz Tag.'],
    rubric: [
      { criterion: 'Primary tag scanned', weightPercent: 50 },
      { criterion: 'Comparison tag selected', weightPercent: 50 },
    ],
    solutionExplanation:
      'Selecting a comparison tag lets you visually overlay EM4100 ASK cycles beside HID FSK carrier shifts during a scan.',
    initializeWorkspace: async ({ session }) => {
      if (!session) return;
      await session.reset();
    },
    tasks: [
      {
        id: 'rfid-scan',
        title: 'Scan virtual 125 kHz RFID tag',
        detail: 'Run a coil excitation scan on the primary tag.',
        check: (ctx) => (getRfidState(ctx)?.scanCount ?? 0) >= 1 && getRfidState(ctx)?.tagDetected === true,
      },
      {
        id: 'rfid-cmp',
        title: 'Enable tag format comparison',
        detail: 'Select a second synthetic LF tag for modulation comparison.',
        check: (ctx) => {
          const st = getRfidState(ctx);
          return Boolean(st?.compareTagId && st.compareTagId !== st.selectedTagId);
        },
      },
    ],
    validate: (ctx) =>
      evaluateMissionTasks(
        ACADEMY_MISSIONS[3].tasks,
        ctx,
        '125 kHz LF scan and dual-format modulation comparison verified.',
        'Ensure a distinct comparison tag is chosen and Scan Tag has been executed.',
      ),
  },
  {
    id: 'mission-ir-decode',
    domain: 'wireless-protocol',
    title: 'Infrared RC-5 Synthesis & Protocol Comparison',
    difficulty: 'intermediate',
    estimatedMinutes: 6,
    summary: 'Reconfigure the Infrared lab to RC5_EDU at 36 kHz, enable comparison against NEC_EDU, and generate a frame.',
    briefing:
      'Different consumer electronics vendors transmit distinct IR optical timings. Synthesize a 36 kHz Manchester RC-5 frame and compare it against NEC.',
    targetKind: 'simulation-module',
    moduleId: 'protocol-infrared',
    deviceId: 'flipper-zero',
    labType: 'infrared',
    learningObjectives: ['Contrast NEC pulse-distance headers against Philips RC-5 bi-phase bursts.'],
    prerequisites: [],
    hints: ['Switch protocol to RC5_EDU, carrier to 36 kHz, select NEC_EDU for comparison, and synthesize.'],
    rubric: [
      { criterion: 'RC5_EDU protocol active', weightPercent: 40 },
      { criterion: 'Comparison enabled', weightPercent: 30 },
      { criterion: 'Frame synthesized', weightPercent: 30 },
    ],
    solutionExplanation:
      'RC-5 uses a 36 kHz optical carrier and mid-bit Manchester transitions unlike NEC’s 38 kHz 9 ms AGC preamble.',
    initializeWorkspace: async ({ session }) => {
      if (!session) return;
      await session.reset();
    },
    tasks: [
      {
        id: 'ir-rc5',
        title: 'Set protocol to RC5_EDU',
        detail: 'Switch IR framing protocol to Philips RC-5 educational mode.',
        check: (ctx) => getIrState(ctx)?.protocolId === 'RC5_EDU',
      },
      {
        id: 'ir-cmp',
        title: 'Attach protocol comparison',
        detail: 'Select a comparison protocol such as NEC_EDU.',
        check: (ctx) => Boolean(getIrState(ctx)?.compareProtocolId),
      },
      {
        id: 'ir-gen',
        title: 'Generate IR optical frame',
        detail: 'Synthesize at least one optical pulse train.',
        check: (ctx) => (getIrState(ctx)?.framesGenerated ?? 0) >= 1,
      },
    ],
    validate: (ctx) =>
      evaluateMissionTasks(
        ACADEMY_MISSIONS[4].tasks,
        ctx,
        'RC-5 Manchester frame synthesized with side-by-side optical comparison.',
        'Choose RC5_EDU, select a comparison protocol, and click Synthesize IR Frame.',
      ),
  },
  {
    id: 'mission-ble-gatt',
    domain: 'wireless-protocol',
    title: 'BLE Scanning, GATT Connection & CCCD Notifications',
    difficulty: 'intermediate',
    estimatedMinutes: 7,
    summary: 'Scan virtual BLE peripherals, establish a GATT link, and subscribe to live notifications.',
    briefing:
      'Connect to an advertising virtual BLE sensor peripheral and enable its Client Characteristic Configuration Descriptor (CCCD) to stream telemetry.',
    targetKind: 'simulation-module',
    moduleId: 'protocol-ble',
    deviceId: 'flipper-zero',
    labType: 'ble',
    learningObjectives: ['Operate GAP discovery, GATT links, and CCCD subscriptions.'],
    prerequisites: [],
    hints: ['Run Scan, click Connect, then enable Notifications (CCCD).'],
    rubric: [
      { criterion: 'Virtual GATT link connected', weightPercent: 40 },
      { criterion: 'CCCD notifications enabled', weightPercent: 30 },
      { criterion: 'Notification packet received', weightPercent: 30 },
    ],
    solutionExplanation:
      'Connecting transitions from passive channel 37/38/39 discovery into ATT/GATT state; enabling CCCD triggers simulated sensor telemetry updates.',
    initializeWorkspace: async ({ session }) => {
      if (!session) return;
      await session.reset();
    },
    tasks: [
      {
        id: 'ble-conn',
        title: 'Connect to virtual BLE peripheral',
        detail: 'Establish an active virtual GATT connection.',
        check: (ctx) => getBleState(ctx)?.connectionState === 'connected',
      },
      {
        id: 'ble-cccd',
        title: 'Enable CCCD notifications',
        detail: 'Subscribe to characteristic telemetry pushes.',
        check: (ctx) => getBleState(ctx)?.notificationsEnabled === true,
      },
      {
        id: 'ble-notif',
        title: 'Receive at least 1 notification',
        detail: 'Observe an incoming synthetic notification frame.',
        check: (ctx) => (getBleState(ctx)?.notificationCount ?? 0) >= 1,
      },
    ],
    validate: (ctx) =>
      evaluateMissionTasks(
        ACADEMY_MISSIONS[5].tasks,
        ctx,
        'BLE GATT link connected and live CCCD telemetry notifications received.',
        'Connect to a virtual BLE peripheral and toggle Notifications ON.',
      ),
  },

  // =========================================================================
  // DOMAIN 2: ELECTRONICS MISSIONS (7)
  // =========================================================================
  {
    id: 'mission-circuit-led-switch',
    domain: 'electronics',
    title: 'Switch-Controlled Current-Limited LED Circuit',
    difficulty: 'foundation',
    estimatedMinutes: 7,
    summary: 'Configure a switch-controlled resistor + LED circuit on Electronics Workbench and energize it safely.',
    briefing:
      'Load or assemble a circuit containing a DC supply, SPST switch, current-limiting resistor, and LED, then close the switch so the LED illuminates without circuit faults.',
    targetKind: 'simulation-module',
    moduleId: 'electronics-workbench',
    deviceId: 'flipper-zero',
    labType: 'workbench',
    learningObjectives: ['Verify series loop closure and safe LED branch current limits.'],
    prerequisites: [],
    hints: [
      'Load Starter 3 (Switch-Controlled Circuit) or place a switch in series.',
      'Click the Toggle Switch control so the switch state becomes CLOSED.',
    ],
    rubric: [
      { criterion: 'Switch component present', weightPercent: 30 },
      { criterion: 'Zero electrical warnings/shorts', weightPercent: 35 },
      { criterion: 'LED illuminated safely', weightPercent: 35 },
    ],
    solutionExplanation:
      'Closing the SPST switch completes the series path through the resistor to ground, raising LED current safely above 1 mA with zero over-current warnings.',
    initializeWorkspace: async ({ session }) => {
      if (!session) return;
      await session.reset();
      await session.triggerAction('load-starter', { presetId: 'switch-circuit' });
    },
    tasks: [
      {
        id: 'wb-switch',
        title: 'Include a switch component in circuit',
        detail: 'Ensure at least one switch or push-button controls the branch.',
        check: (ctx) =>
          Boolean(
            getWorkbenchState(ctx)?.components.some(
              (c) => c.type === 'switch' || c.type === 'push-button',
            ),
          ),
      },
      {
        id: 'wb-valid',
        title: 'Circuit passes fault checks',
        detail: 'No short circuit, missing resistor, or reversed polarity faults.',
        check: (ctx) => getWorkbenchState(ctx)?.evaluation.valid === true,
      },
      {
        id: 'wb-lit',
        title: 'Energize LED (>= 1 lit)',
        detail: 'Close the switch so the LED lights cleanly.',
        check: (ctx) => (getWorkbenchState(ctx)?.evaluation.ledLitCount ?? 0) >= 1,
      },
    ],
    validate: (ctx) =>
      evaluateMissionTasks(
        ACADEMY_MISSIONS[6].tasks,
        ctx,
        'Switch-controlled LED circuit energized safely with zero electrical faults.',
        'Ensure the SPST switch is closed and no short/missing-resistor warning is active.',
      ),
  },
  {
    id: 'mission-gpio-input',
    domain: 'electronics',
    title: 'GPIO Digital Input & External Button Sampling',
    difficulty: 'foundation',
    estimatedMinutes: 6,
    summary: 'Configure VirtualGPIO pin PB3 as an INPUT and simulate an external HIGH button press.',
    briefing:
      'Hardware inputs must be placed in high-impedance input mode before reading external switches. Configure PB3 as input and drive an external HIGH transition.',
    targetKind: 'simulation-module',
    moduleId: 'electronics-gpio',
    deviceId: 'flipper-zero',
    labType: 'gpio',
    learningObjectives: ['Configure input pin direction safely and sample external logic transitions.'],
    prerequisites: [],
    hints: ['Select pin PB3, set Direction to INPUT, then click Simulate External Button HIGH.'],
    rubric: [
      { criterion: 'PB3 set to INPUT mode', weightPercent: 40 },
      { criterion: 'External input simulated', weightPercent: 30 },
      { criterion: 'PB3 sampled HIGH', weightPercent: 30 },
    ],
    solutionExplanation:
      'Setting PB3 to input prevents output driver contention when the external momentary switch connects the line to 3.3 V HIGH.',
    initializeWorkspace: async ({ session }) => {
      if (!session) return;
      await session.reset();
      await session.triggerAction('select-pin', { pinId: 'PB3' });
      await session.triggerAction('set-mode', { pinId: 'PB3', mode: 'output' });
    },
    tasks: [
      {
        id: 'gpio-in-mode',
        title: 'Set PB3 mode to INPUT',
        detail: 'Switch PB3 direction from output to input.',
        check: (ctx) => ctx.session?.getPeripherals().gpio.readPin('PB3').mode === 'input',
      },
      {
        id: 'gpio-in-sim',
        title: 'Trigger external button sample',
        detail: 'Simulate an external input transition.',
        check: (ctx) => (getGpioState(ctx)?.externalInputsSimulated ?? 0) >= 1,
      },
      {
        id: 'gpio-in-high',
        title: 'Verify PB3 level reads HIGH',
        detail: 'Ensure the sampled external button level on PB3 is HIGH.',
        check: (ctx) => ctx.session?.getPeripherals().gpio.readPin('PB3').level === 'HIGH',
      },
    ],
    validate: (ctx) =>
      evaluateMissionTasks(
        ACADEMY_MISSIONS[7].tasks,
        ctx,
        'PB3 configured as INPUT and external HIGH button transition sampled cleanly.',
        'Make sure PB3 is set to INPUT and external button state is triggered HIGH.',
      ),
  },
  {
    id: 'mission-gpio-output',
    domain: 'electronics',
    title: 'GPIO Digital Output & Virtual LED Drive',
    difficulty: 'foundation',
    estimatedMinutes: 6,
    summary: 'Attach the Studio Virtual LED to pin PA7, set PA7 to OUTPUT, and drive it HIGH.',
    briefing:
      'Firmware status LEDs are controlled by digital output pins. Configure PA7 as an output driver, attach the virtual indicator LED, and drive PA7 HIGH.',
    targetKind: 'simulation-module',
    moduleId: 'electronics-gpio',
    deviceId: 'flipper-zero',
    labType: 'gpio',
    learningObjectives: ['Attach virtual loads and control output pin drive levels cleanly.'],
    prerequisites: [],
    hints: ['Select PA7, attach Virtual LED to PA7, set PA7 mode to OUTPUT, then write HIGH.'],
    rubric: [
      { criterion: 'Virtual LED attached to PA7', weightPercent: 30 },
      { criterion: 'PA7 mode set to OUTPUT', weightPercent: 35 },
      { criterion: 'PA7 driven HIGH', weightPercent: 35 },
    ],
    solutionExplanation:
      'Configuring PA7 as an OUTPUT engages the push-pull output driver so writing HIGH illuminates the attached LED.',
    initializeWorkspace: async ({ session }) => {
      if (!session) return;
      await session.reset();
    },
    tasks: [
      {
        id: 'gpio-led',
        title: 'Attach Virtual LED to PA7',
        detail: 'Bind the studio LED indicator to PA7.',
        check: (ctx) => getGpioState(ctx)?.ledPinId === 'PA7',
      },
      {
        id: 'gpio-out-mode',
        title: 'Configure PA7 as OUTPUT',
        detail: 'Set PA7 direction to OUTPUT.',
        check: (ctx) => ctx.session?.getPeripherals().gpio.readPin('PA7').mode === 'output',
      },
      {
        id: 'gpio-out-high',
        title: 'Drive PA7 logic HIGH',
        detail: 'Write logic HIGH so the attached LED illuminates.',
        check: (ctx) => ctx.session?.getPeripherals().gpio.readPin('PA7').level === 'HIGH',
      },
    ],
    validate: (ctx) =>
      evaluateMissionTasks(
        ACADEMY_MISSIONS[8].tasks,
        ctx,
        'PA7 configured as OUTPUT, LED attached, and output illuminated HIGH.',
        'Attach the Virtual LED to PA7, set mode to OUTPUT, and write HIGH.',
      ),
  },
  {
    id: 'mission-uart-mismatch',
    domain: 'electronics',
    title: 'UART Baud Rate Mismatch & Framing Recovery',
    difficulty: 'intermediate',
    estimatedMinutes: 7,
    summary: 'Diagnose a broken UART link where RX samples at 9600 bps while TX transmits at 115200 bps, then restore clean decoding.',
    briefing:
      'Your serial console displays corrupted bytes and framing errors. Align RX framing parameters with TX and transmit a clean frame.',
    targetKind: 'simulation-module',
    moduleId: 'electronics-uart',
    deviceId: 'flipper-zero',
    labType: 'uart',
    learningObjectives: ['Identify UART baud/parity mismatches and eliminate framing errors.'],
    prerequisites: [],
    hints: ['Set RX Baud Rate to match TX (115200 bps) with 8N1 framing, then click Transmit Frame.'],
    rubric: [
      { criterion: 'TX/RX baud mismatch eliminated', weightPercent: 40 },
      { criterion: 'Zero framing & parity errors', weightPercent: 40 },
      { criterion: 'Verified transmission executed', weightPercent: 20 },
    ],
    solutionExplanation:
      'Aligning RX to 115200 8N1 restores bit-slot synchronization so the stop bit samples HIGH cleanly.',
    initializeWorkspace: async ({ session }) => {
      if (!session) return;
      await session.reset();
      await session.triggerAction('configure', {
        txBaudRate: 115200,
        rxBaudRate: 9600,
        messageText: 'SYNC',
      });
    },
    tasks: [
      {
        id: 'uart-baud',
        title: 'Eliminate TX/RX baud mismatch',
        detail: 'Match RX baud rate to TX baud rate.',
        check: (ctx) => getUartState(ctx)?.baudMismatch === false,
      },
      {
        id: 'uart-err',
        title: 'Achieve 0 framing & parity errors',
        detail: 'Ensure decoded bytes pass start/stop/parity checks.',
        check: (ctx) => {
          const st = getUartState(ctx);
          return Boolean(st && st.framingErrorCount === 0 && st.parityErrorCount === 0);
        },
      },
      {
        id: 'uart-tx',
        title: 'Transmit clean UART frame',
        detail: 'Execute at least one transmission after fixing config.',
        check: (ctx) => (getUartState(ctx)?.transmitCount ?? 0) >= 1,
      },
    ],
    validate: (ctx) =>
      evaluateMissionTasks(
        ACADEMY_MISSIONS[9].tasks,
        ctx,
        'UART TX/RX framing synchronized with zero framing or parity errors.',
        'Set RX baud rate equal to TX (115200) and click Transmit.',
      ),
  },
  {
    id: 'mission-spi-transaction',
    domain: 'electronics',
    title: 'SPI Mode 3 Full-Duplex JEDEC ID Transaction',
    difficulty: 'intermediate',
    estimatedMinutes: 7,
    summary: 'Configure the SPI bus for Mode 3 (CPOL=1, CPHA=1) and transmit MOSI command 0x9F.',
    briefing:
      'A synthetic SPI flash chip expects idle-HIGH clock polarity and trailing-edge sampling (Mode 3). Reconfigure the bus and execute a 0x9F read-ID transfer.',
    targetKind: 'simulation-module',
    moduleId: 'electronics-spi',
    deviceId: 'flipper-zero',
    labType: 'spi',
    learningObjectives: ['Distinguish SPI CPOL/CPHA modes and run full-duplex MOSI/MISO transfers.'],
    prerequisites: [],
    hints: ['Select SPI Mode 3, confirm MOSI bytes include 9F, and click Execute SPI Transfer.'],
    rubric: [
      { criterion: 'SPI Mode 3 (CPOL=1, CPHA=1)', weightPercent: 40 },
      { criterion: 'MOSI payload contains 0x9F', weightPercent: 30 },
      { criterion: 'Transfer executed', weightPercent: 30 },
    ],
    solutionExplanation:
      'Mode 3 holds SCLK HIGH at rest (CPOL=1) and latches bits on rising edges (CPHA=1).',
    initializeWorkspace: async ({ session }) => {
      if (!session) return;
      await session.reset();
      await session.triggerAction('configure', {
        mode: 0,
        mosiHexInput: '00 00',
      });
    },
    tasks: [
      {
        id: 'spi-mode3',
        title: 'Set SPI bus to Mode 3',
        detail: 'Configure CPOL=1, CPHA=1.',
        check: (ctx) => getSpiState(ctx)?.mode === 3,
      },
      {
        id: 'spi-9f',
        title: 'Include 0x9F opcode in MOSI payload',
        detail: 'Set MOSI bytes to include 9F.',
        check: (ctx) => Boolean(getSpiState(ctx)?.mosiBytes.includes(0x9f)),
      },
      {
        id: 'spi-tx',
        title: 'Execute full-duplex SPI transfer',
        detail: 'Run at least one SPI bus transaction.',
        check: (ctx) => (getSpiState(ctx)?.transferCount ?? 0) >= 1,
      },
    ],
    validate: (ctx) =>
      evaluateMissionTasks(
        ACADEMY_MISSIONS[10].tasks,
        ctx,
        'SPI Mode 3 transaction executed cleanly with opcode 0x9F.',
        'Switch to Mode 3, include 9F in MOSI bytes, and execute transfer.',
      ),
  },
  {
    id: 'mission-i2c-nack',
    domain: 'electronics',
    title: 'I²C Bus Discovery & NACK Troubleshooting',
    difficulty: 'intermediate',
    estimatedMinutes: 7,
    summary: 'Recover from an unacknowledged NACK at address 0x55 by scanning the bus and reading an attached sensor with ACK.',
    briefing:
      'Firmware currently polls unattached address 0x55 and receives NACK. Scan the virtual I²C bus, select a live slave (such as 0x48 or 0x76), and execute an ACKed transaction.',
    targetKind: 'simulation-module',
    moduleId: 'electronics-i2c',
    deviceId: 'flipper-zero',
    labType: 'i2c',
    learningObjectives: ['Diagnose I²C NACK responses via address scanning.'],
    prerequisites: [],
    hints: ['Run Scan I²C Bus, select an address found on the bus (e.g. 0x48), and execute a Read/Write.'],
    rubric: [
      { criterion: 'Bus scan performed', weightPercent: 30 },
      { criterion: 'Valid target ACK received', weightPercent: 70 },
    ],
    solutionExplanation:
      'Scanning discovers attached slaves (e.g. 0x48 TMP102, 0x76 BME280) so subsequent transactions receive a LOW 9th-clock ACK instead of passive pull-up NACK.',
    initializeWorkspace: async ({ session }) => {
      if (!session) return;
      await session.reset();
      await session.triggerAction('select-target', { address7Bit: 0x55 });
      await session.triggerAction('execute', { address7Bit: 0x55, operation: 'read' });
    },
    tasks: [
      {
        id: 'i2c-scan',
        title: 'Scan virtual I²C bus',
        detail: 'Enumerate all responding 7-bit addresses.',
        check: (ctx) => getI2cState(ctx)?.scanPerformed === true,
      },
      {
        id: 'i2c-ack',
        title: 'Complete an ACKed I²C transaction',
        detail: 'Target an attached slave and verify acknowledged=true.',
        check: (ctx) => {
          const st = getI2cState(ctx);
          return Boolean(st && st.transactionCount >= 1 && st.lastResult?.acknowledged === true);
        },
      },
    ],
    validate: (ctx) =>
      evaluateMissionTasks(
        ACADEMY_MISSIONS[11].tasks,
        ctx,
        'I²C bus scanned and target peripheral responded with clean ACK.',
        'Scan the bus, pick an attached slave (like 0x48 or 0x76), and execute a transaction.',
      ),
  },
  {
    id: 'mission-logic-trace',
    domain: 'electronics',
    title: 'Multi-Channel Logic Trace Capture & Protocol Decode',
    difficulty: 'intermediate',
    estimatedMinutes: 7,
    summary: 'Capture a digital waveform trace in the shared Logic Analyzer and run a matching protocol decoder.',
    briefing:
      'Capture a multi-channel sample buffer from SPI or I²C inside the shared Logic Analyzer and engage the matching decoder so decoded protocol frames appear.',
    targetKind: 'simulation-module',
    moduleId: 'electronics-logic-analyzer',
    deviceId: 'flipper-zero',
    labType: 'logic-analyzer',
    learningObjectives: ['Inspect raw edge waveforms and decode UART/SPI/I2C frames.'],
    prerequisites: [],
    hints: ['Capture an SPI or I2C source trace and enable its matching protocol decoder.'],
    rubric: [
      { criterion: 'Digital sample buffer populated', weightPercent: 40 },
      { criterion: 'Protocol decoder enabled & items decoded', weightPercent: 60 },
    ],
    solutionExplanation:
      'Matching the software decoder state machine (SPI/I2C/UART) to the captured channels reconstructs bytes, addresses, and framing events.',
    initializeWorkspace: async ({ session }) => {
      if (!session) return;
      await session.reset();
      await session.triggerAction('clear-capture');
    },
    tasks: [
      {
        id: 'la-samples',
        title: 'Capture digital trace samples',
        detail: 'Populate channel sample buffer with captured bus transitions.',
        check: (ctx) => (getLogicState(ctx)?.channels[0]?.samples.length ?? 0) > 0,
      },
      {
        id: 'la-decoder',
        title: 'Decode protocol frames',
        detail: 'Activate a protocol decoder producing >= 1 decoded item.',
        check: (ctx) => {
          const st = getLogicState(ctx);
          return Boolean(st && st.activeDecoder !== 'none' && st.decodedItems.length >= 1);
        },
      },
    ],
    validate: (ctx) =>
      evaluateMissionTasks(
        ACADEMY_MISSIONS[12].tasks,
        ctx,
        'Digital waveform captured and protocol frames decoded cleanly.',
        'Capture a preset bus source (UART/SPI/I2C) and enable the matching decoder.',
      ),
  },

  // =========================================================================
  // DOMAIN 3: LINUX / VIRTUAL OS MISSIONS (5)
  // =========================================================================
  {
    id: 'mission-linux-vfs',
    domain: 'linux',
    title: 'Navigate Virtual Filesystem & Inspect Host Config',
    difficulty: 'foundation',
    estimatedMinutes: 6,
    summary: 'Use the Flipper One Virtual Terminal to navigate into /etc and read /etc/hostname.',
    briefing:
      'Audit the Flipper One Virtual OS host identity by running shell commands to traverse `/etc` and inspect `/etc/hostname`.',
    targetKind: 'virtual-os',
    deviceId: 'flipper-one',
    labType: 'virtual-os-desktop',
    learningObjectives: ['Navigate POSIX directories and read configuration files safely.'],
    prerequisites: [],
    hints: ['Try `cd /etc`, `ls`, and `cat /etc/hostname` in Virtual Terminal.'],
    rubric: [
      { criterion: 'Terminal commands executed', weightPercent: 40 },
      { criterion: '/etc/hostname inspected or /etc entered', weightPercent: 60 },
    ],
    solutionExplanation:
      'Linux stores static host identifiers inside `/etc/hostname`; `cd /etc && cat /etc/hostname` inspects it cleanly without editing system state.',
    initializeWorkspace: ({ kernel }) => {
      kernel.resetAll();
      kernel.setCwd('/home/user');
      kernel.openApp('terminal');
    },
    tasks: [
      {
        id: 'lin-cd-etc',
        title: 'Inspect /etc directory',
        detail: 'Change into `/etc` or list `/etc` via terminal commands.',
        check: ({ kernel }) => {
          const cmds = kernel.getExecutedCommands().join('\n').toLowerCase();
          return kernel.getCwd() === '/etc' || cmds.includes('/etc');
        },
      },
      {
        id: 'lin-cat-host',
        title: 'Read /etc/hostname',
        detail: 'Execute `cat /etc/hostname` or `cat hostname` inside `/etc`.',
        check: ({ kernel }) => {
          const cmds = kernel.getExecutedCommands().map((c) => c.trim().toLowerCase());
          return cmds.some((c) => c.includes('cat') && c.includes('hostname'));
        },
      },
    ],
    validate: (ctx) =>
      evaluateMissionTasks(
        ACADEMY_MISSIONS[13].tasks,
        ctx,
        'Virtual POSIX navigation and /etc/hostname audit confirmed.',
        'Use Virtual Terminal to inspect `/etc` and run `cat /etc/hostname`.',
      ),
  },
  {
    id: 'mission-linux-dirs',
    domain: 'linux',
    title: 'Create & Organize Directories in User Workspace',
    difficulty: 'foundation',
    estimatedMinutes: 7,
    summary: 'Create `/home/user/lab_notes` and save a non-empty diagnostics note at `/home/user/lab_notes/audit.txt`.',
    briefing:
      'Organize field notes inside the isolated user home tree by creating directory `/home/user/lab_notes` and writing `/home/user/lab_notes/audit.txt`.',
    targetKind: 'virtual-os',
    deviceId: 'flipper-one',
    labType: 'virtual-os-desktop',
    learningObjectives: ['Create POSIX directories and persist text artifacts inside the VFS.'],
    prerequisites: [],
    hints: ['Run `mkdir /home/user/lab_notes` and write `/home/user/lab_notes/audit.txt` via terminal or File Manager.'],
    rubric: [
      { criterion: '/home/user/lab_notes directory exists', weightPercent: 50 },
      { criterion: '/home/user/lab_notes/audit.txt non-empty', weightPercent: 50 },
    ],
    solutionExplanation:
      'Creating dedicated subtrees keeps operator notes organized away from root system directories.',
    initializeWorkspace: ({ kernel }) => {
      kernel.resetAll();
      kernel.setCwd('/home/user');
      kernel.openApp('terminal');
    },
    tasks: [
      {
        id: 'lin-mkdir',
        title: 'Create /home/user/lab_notes directory',
        detail: 'Ensure the target folder exists in Virtual VFS.',
        check: ({ kernel }) => kernel.fs.getEntry('/home/user/lab_notes')?.kind === 'dir',
      },
      {
        id: 'lin-write-txt',
        title: 'Write /home/user/lab_notes/audit.txt',
        detail: 'Save a non-empty diagnostic note file inside lab_notes.',
        check: ({ kernel }) => {
          const res = kernel.fs.readFile('/home/user/lab_notes/audit.txt', 'user');
          return Boolean(res.ok && res.data && res.data.trim().length > 0);
        },
      },
    ],
    validate: (ctx) =>
      evaluateMissionTasks(
        ACADEMY_MISSIONS[14].tasks,
        ctx,
        'Directory /home/user/lab_notes and audit.txt created and verified in VFS.',
        'Create `/home/user/lab_notes` and write `/home/user/lab_notes/audit.txt`.',
      ),
  },
  {
    id: 'mission-linux-processes',
    domain: 'linux',
    title: 'Inspect Processes & Window Lifecycle in Virtual OS',
    difficulty: 'foundation',
    estimatedMinutes: 6,
    summary: 'Launch an additional Virtual OS application window and inspect active process PIDs using `ps`.',
    briefing:
      'Verify how desktop apps register user-space PIDs inside the kernel process table. Open `monitor` (System Monitor) or `processes`, then run `ps` in Terminal.',
    targetKind: 'virtual-os',
    deviceId: 'flipper-one',
    labType: 'virtual-os-desktop',
    learningObjectives: ['Correlate desktop applications with active kernel PIDs.'],
    prerequisites: [],
    hints: ['Open System Monitor or Process Manager, then run `ps` inside Terminal.'],
    rubric: [
      { criterion: 'Secondary app PID spawned', weightPercent: 50 },
      { criterion: 'Process listing inspected', weightPercent: 50 },
    ],
    solutionExplanation:
      'Opening Virtual OS apps launches tracked user PIDs parented under the window manager daemon.',
    initializeWorkspace: ({ kernel }) => {
      kernel.resetAll();
      kernel.openApp('terminal');
    },
    tasks: [
      {
        id: 'lin-spawn-app',
        title: 'Run >= 4 active processes (open an app)',
        detail: 'Launch another Virtual OS app such as System Monitor or File Manager.',
        check: ({ kernel }) => kernel.processes.listProcesses().length >= 4,
      },
      {
        id: 'lin-ps',
        title: 'Run `ps` in Virtual Terminal',
        detail: 'Inspect active PIDs via command line.',
        check: ({ kernel }) =>
          kernel.getExecutedCommands().some((c) => c.trim().toLowerCase().startsWith('ps')),
      },
    ],
    validate: (ctx) =>
      evaluateMissionTasks(
        ACADEMY_MISSIONS[15].tasks,
        ctx,
        'Process creation and `ps` inspection verified against kernel state.',
        'Open another Virtual OS window and run `ps` in Terminal.',
      ),
  },
  {
    id: 'mission-linux-high-cpu',
    domain: 'linux',
    title: 'Investigate High CPU Consumption & Terminate Runaway Task',
    difficulty: 'intermediate',
    estimatedMinutes: 8,
    summary: 'Identify the synthetic runaway process saturating CPU telemetry (`stress-sim`) and terminate it safely without touching protected system daemons.',
    briefing:
      'System telemetry reports elevated CPU usage. Inspect active processes, locate the runaway user-space job `stress-sim`, and stop its PID cleanly.',
    targetKind: 'virtual-os',
    deviceId: 'flipper-one',
    labType: 'virtual-os-desktop',
    learningObjectives: ['Isolate anomalous CPU consumers and safely stop non-protected PIDs.'],
    prerequisites: ['mission-linux-processes'],
    hints: ['Check `ps` or Process Manager for `stress-sim` (>50% CPU) and stop it using `kill <pid>` or Stop Process.'],
    rubric: [
      { criterion: 'Runaway stress-sim terminated', weightPercent: 70 },
      { criterion: 'Protected core daemons intact', weightPercent: 30 },
    ],
    solutionExplanation:
      'Terminating non-protected runaway user PIDs restores healthy CPU headroom while leaving PID 1 (`systemd-sim`) and `net-engine` undisturbed.',
    initializeWorkspace: ({ kernel }) => {
      kernel.resetAll();
      kernel.openApp('terminal');
      kernel.processes.startProcess({
        name: 'stress-sim',
        command: '/usr/local/bin/stress-sim --loop-edu',
        user: 'user',
        cpuPercent: 78.4,
        memoryMb: 128,
      });
      kernel.sampleTelemetry();
    },
    tasks: [
      {
        id: 'lin-kill-stress',
        title: 'Terminate runaway `stress-sim` process',
        detail: 'Remove `stress-sim` from the active process table.',
        check: ({ kernel }) => !kernel.processes.listProcesses().some((p) => p.name === 'stress-sim'),
      },
      {
        id: 'lin-keep-init',
        title: 'Keep core protected daemons running',
        detail: 'Verify `systemd-sim` (PID 1) remains active.',
        check: ({ kernel }) => kernel.processes.listProcesses().some((p) => p.pid === 1),
      },
    ],
    validate: (ctx) =>
      evaluateMissionTasks(
        ACADEMY_MISSIONS[16].tasks,
        ctx,
        'Runaway CPU process `stress-sim` terminated cleanly; system stability restored.',
        'Find the `stress-sim` PID with `ps` or Process Manager and terminate it.',
      ),
  },
  {
    id: 'mission-linux-service-failure',
    domain: 'linux',
    title: 'Diagnose & Recover Failed System Services',
    difficulty: 'intermediate',
    estimatedMinutes: 7,
    summary: 'Diagnose stopped `syslog` and `dns-resolver` services in Flipper One Virtual OS and restore both to active.',
    briefing:
      'Both audit logging (`syslog`) and name resolution (`dns-resolver`) have halted. Use `service status` or Service Manager controls to bring both services back online.',
    targetKind: 'virtual-os',
    deviceId: 'flipper-one',
    labType: 'virtual-os-desktop',
    learningObjectives: ['Audit service states and restore crashed infrastructure daemons.'],
    prerequisites: [],
    hints: ['Check `service syslog start` and `service dns-resolver start` in Terminal or use Service Manager buttons.'],
    rubric: [
      { criterion: 'syslog service active', weightPercent: 50 },
      { criterion: 'dns-resolver service active', weightPercent: 50 },
    ],
    solutionExplanation:
      'Restarting failed daemons restores local audit trails and DNS lookup handling across the network stack.',
    initializeWorkspace: ({ kernel }) => {
      kernel.resetAll();
      kernel.openApp('terminal');
      kernel.services.controlService('syslog', 'stop');
      kernel.services.controlService('dns-resolver', 'stop');
    },
    tasks: [
      {
        id: 'svc-syslog',
        title: 'Restore `syslog` service to active',
        detail: 'Start `syslog` daemon.',
        check: ({ kernel }) => kernel.services.isServiceActive('syslog'),
      },
      {
        id: 'svc-dns',
        title: 'Restore `dns-resolver` service to active',
        detail: 'Start `dns-resolver` daemon.',
        check: ({ kernel }) => kernel.services.isServiceActive('dns-resolver'),
      },
    ],
    validate: (ctx) =>
      evaluateMissionTasks(
        ACADEMY_MISSIONS[17].tasks,
        ctx,
        'Both `syslog` and `dns-resolver` services are active and healthy.',
        'Start both `syslog` and `dns-resolver` services.',
      ),
  },

  // =========================================================================
  // DOMAIN 4: NETWORKING MISSIONS (6)
  // =========================================================================
  {
    id: 'mission-net-configure-ip',
    domain: 'networking',
    title: 'Configure IPv4 Interface & Verify Gateway Ping',
    difficulty: 'foundation',
    estimatedMinutes: 7,
    summary: 'Bring `eth0` on `node-flipper-one` back UP with IP `10.10.0.10/24` and verify ICMP reachability to gateway `10.10.0.1`.',
    briefing:
      'Flipper One’s wired Ethernet interface `eth0` was left administratively DOWN with an unconfigured address. Assign `10.10.0.10/24`, gateway `10.10.0.1`, bring it UP, and ping `10.10.0.1`.',
    targetKind: 'virtual-os',
    deviceId: 'flipper-one',
    labType: 'virtual-os-network',
    learningObjectives: ['Bring up wired interfaces, assign CIDR IPv4 parameters, and verify Layer-3 gateway ping.'],
    prerequisites: [],
    hints: ['In Network Studio (node-flipper-one -> eth0), set IP 10.10.0.10/24, gateway 10.10.0.1, set UP, and Ping 10.10.0.1.'],
    rubric: [
      { criterion: 'eth0 interface UP on 10.10.0.0/24', weightPercent: 50 },
      { criterion: 'Delivered ICMP packet to 10.10.0.1', weightPercent: 50 },
    ],
    solutionExplanation:
      'An interface must be administratively UP with a host IP in the local LAN prefix before ARP and ICMP echo replies succeed.',
    initializeWorkspace: ({ kernel }) => {
      kernel.resetAll();
      kernel.loadTopology('campus-lan');
      kernel.network.configureInterface('node-flipper-one', 'eth0', {
        ipCidr: '192.168.1.99/24',
        gateway: '192.168.1.1',
        up: false,
      });
      kernel.network.clearPackets();
    },
    tasks: [
      {
        id: 'net-eth0-up',
        title: 'Bring eth0 UP in 10.10.0.0/24 subnet',
        detail: 'Set eth0 IP within 10.10.0.x/24 with gateway 10.10.0.1 and link UP.',
        check: ({ kernel }) => {
          const eth0 = kernel.network.getNode('node-flipper-one')?.interfaces.find((i) => i.name === 'eth0');
          return Boolean(
            eth0 &&
              eth0.up &&
              eth0.ipAddress.startsWith('10.10.0.') &&
              eth0.prefixLength === 24 &&
              eth0.gateway === '10.10.0.1',
          );
        },
      },
      {
        id: 'net-ping-gw',
        title: 'Verify ICMP ping to gateway 10.10.0.1',
        detail: 'Run ping to 10.10.0.1 and verify delivered packets.',
        check: ({ kernel }) =>
          kernel.network
            .listPackets()
            .some(
              (p) =>
                p.protocol === 'ICMP' &&
                p.dstIp === '10.10.0.1' &&
                p.deliveryStatus === 'delivered',
            ),
      },
    ],
    validate: (ctx) =>
      evaluateMissionTasks(
        ACADEMY_MISSIONS[18].tasks,
        ctx,
        'Interface eth0 brought UP on 10.10.0.0/24 and gateway ping delivered.',
        'Configure eth0 IP (10.10.0.10/24), gateway (10.10.0.1), set UP, and ping 10.10.0.1.',
      ),
  },
  {
    id: 'mission-net-subnet-mismatch',
    domain: 'networking',
    title: 'Fix IPv4 Subnet Mismatch Fault',
    difficulty: 'intermediate',
    estimatedMinutes: 8,
    summary: 'Repair the `fault-subnet` topology where Flipper One is stranded on 10.99.0.10/24 and restore ping reachability to File Server 10.10.0.20.',
    briefing:
      'Connectivity to `10.10.0.20` fails because Flipper One (`eth0`) sits on `10.99.0.10/24`. Re-address `eth0` onto `10.10.0.0/24` with gateway `10.10.0.1` and confirm File Server reachability.',
    targetKind: 'virtual-os',
    deviceId: 'flipper-one',
    labType: 'virtual-os-network',
    learningObjectives: ['Identify subnet prefix mismatches and restore on-link IPv4 communication.'],
    prerequisites: ['mission-net-configure-ip'],
    hints: ['Change node-flipper-one eth0 from 10.99.0.10/24 to 10.10.0.10/24 (gw 10.10.0.1) and ping 10.10.0.20.'],
    rubric: [
      { criterion: 'eth0 re-addressed to 10.10.0.0/24', weightPercent: 50 },
      { criterion: 'File Server 10.10.0.20 reachable via ICMP', weightPercent: 50 },
    ],
    solutionExplanation:
      'Moving eth0 into 10.10.0.10/24 aligns its masked network prefix with Switch, Router (10.10.0.1), and File Server (10.10.0.20).',
    initializeWorkspace: ({ kernel }) => {
      kernel.resetAll();
      kernel.loadTopology('fault-subnet');
      kernel.network.clearPackets();
    },
    tasks: [
      {
        id: 'net-fix-cidr',
        title: 'Align eth0 onto 10.10.0.0/24',
        detail: 'Assign a 10.10.0.x/24 address (not .1 or .20) and gateway 10.10.0.1.',
        check: ({ kernel }) => {
          const eth0 = kernel.network.getNode('node-flipper-one')?.interfaces.find((i) => i.name === 'eth0');
          return Boolean(
            eth0 &&
              eth0.up &&
              eth0.ipAddress.startsWith('10.10.0.') &&
              eth0.ipAddress !== '10.10.0.1' &&
              eth0.ipAddress !== '10.10.0.20' &&
              eth0.prefixLength === 24 &&
              eth0.gateway === '10.10.0.1',
          );
        },
      },
      {
        id: 'net-ping-srv',
        title: 'Verify ping delivery to 10.10.0.20',
        detail: 'Confirm ICMP delivery to File Server.',
        check: ({ kernel }) =>
          kernel.network
            .listPackets()
            .some(
              (p) =>
                p.protocol === 'ICMP' &&
                p.dstIp === '10.10.0.20' &&
                p.deliveryStatus === 'delivered',
            ),
      },
    ],
    validate: (ctx) =>
      evaluateMissionTasks(
        ACADEMY_MISSIONS[19].tasks,
        ctx,
        'Subnet mismatch resolved and File Server 10.10.0.20 is reachable.',
        'Fix eth0 IP to 10.10.0.10/24 with gateway 10.10.0.1, then ping 10.10.0.20.',
      ),
  },
  {
    id: 'mission-net-dns-issue',
    domain: 'networking',
    title: 'Resolve Missing DNS Zone Record & Lookup',
    difficulty: 'intermediate',
    estimatedMinutes: 7,
    summary: 'Add an `A` record for `sensor.lab.local -> 10.10.0.20` on the Virtual DNS server and resolve it cleanly.',
    briefing:
      'Engineers cannot resolve `sensor.lab.local`. Inspect `node-dns`, add an A record pointing `sensor.lab.local` to `10.10.0.20`, ensure `dns-resolver` is active, and verify lookup.',
    targetKind: 'virtual-os',
    deviceId: 'flipper-one',
    labType: 'virtual-os-network',
    learningObjectives: ['Manage DNS A records and test hostname resolution.'],
    prerequisites: [],
    hints: ['Select Virtual DNS (`node-dns`), add A record `sensor.lab.local` -> `10.10.0.20`, then query `sensor.lab.local`.'],
    rubric: [
      { criterion: 'DNS A record added on node-dns', weightPercent: 50 },
      { criterion: 'DNS query resolves to 10.10.0.20', weightPercent: 50 },
    ],
    solutionExplanation:
      'Authoritative DNS servers return matching A records when the resolver service forwards hostname queries.',
    initializeWorkspace: ({ kernel }) => {
      kernel.resetAll();
      kernel.loadTopology('campus-lan');
    },
    tasks: [
      {
        id: 'dns-record-present',
        title: 'Publish A record sensor.lab.local -> 10.10.0.20',
        detail: 'Register the missing DNS A record on node-dns.',
        check: ({ kernel }) => {
          const dns = kernel.network.getNode('node-dns');
          return Boolean(
            dns?.dnsRecords?.some(
              (r) =>
                r.hostname.toLowerCase() === 'sensor.lab.local' &&
                r.type === 'A' &&
                r.value === '10.10.0.20',
            ),
          );
        },
      },
      {
        id: 'dns-lookup-ok',
        title: 'Verify live DNS lookup succeeds',
        detail: 'Ensure `dns-resolver` is active and resolves sensor.lab.local to 10.10.0.20.',
        check: ({ kernel }) => {
          if (!kernel.services.isServiceActive('dns-resolver')) return false;
          const res = kernel.network.resolveDns('sensor.lab.local', 'A');
          return Boolean(res.ok && res.value === '10.10.0.20');
        },
      },
    ],
    validate: (ctx) =>
      evaluateMissionTasks(
        ACADEMY_MISSIONS[20].tasks,
        ctx,
        'DNS A record published and sensor.lab.local resolves cleanly to 10.10.0.20.',
        'Add an A record `sensor.lab.local` -> `10.10.0.20` on `node-dns` and ensure `dns-resolver` is running.',
      ),
  },
  {
    id: 'mission-net-routing-failure',
    domain: 'networking',
    title: 'Diagnose & Repair Missing Default Route',
    difficulty: 'intermediate',
    estimatedMinutes: 8,
    summary: 'Restore the deleted `0.0.0.0/0` default route via `10.10.0.1` on Flipper One and reach remote subnet `10.20.0.1`.',
    briefing:
      'Local subnet hosts respond, yet remote router interface `10.20.0.1` is unreachable because Flipper One lacks a route out of `10.10.0.0/24`. Add a default route (`0.0.0.0/0`) via `10.10.0.1` on `eth0` and test reachability to `10.20.0.1`.',
    targetKind: 'virtual-os',
    deviceId: 'flipper-one',
    labType: 'virtual-os-network',
    learningObjectives: ['Inspect routing tables and restore multi-hop Layer-3 forwarding.'],
    prerequisites: ['mission-net-subnet-mismatch'],
    hints: ['On node-flipper-one, add route destination `0.0.0.0/0` nextHop `10.10.0.1` on `eth0`, then ping or traceroute `10.20.0.1`.'],
    rubric: [
      { criterion: 'Default/remote route configured via 10.10.0.1', weightPercent: 50 },
      { criterion: 'Remote 10.20.0.1 probe delivered', weightPercent: 50 },
    ],
    solutionExplanation:
      'Without a matching static route or `0.0.0.0/0` default route via `10.10.0.1`, packets for `10.20.0.1` have no next-hop gateway.',
    initializeWorkspace: ({ kernel }) => {
      kernel.resetAll();
      kernel.loadTopology('campus-lan');
      const fo = kernel.network.getNode('node-flipper-one');
      if (fo) {
        for (const r of fo.routes) {
          kernel.network.removeRoute('node-flipper-one', r.id);
        }
      }
      kernel.network.clearPackets();
    },
    tasks: [
      {
        id: 'route-added',
        title: 'Add route to 10.20.0.0/24 or 0.0.0.0/0 via 10.10.0.1',
        detail: 'Restore next-hop forwarding via Lab Router 10.10.0.1.',
        check: ({ kernel }) => {
          const fo = kernel.network.getNode('node-flipper-one');
          return Boolean(
            fo?.routes.some(
              (r) =>
                (r.destinationCidr === '0.0.0.0/0' || r.destinationCidr.startsWith('10.20.0.')) &&
                r.nextHop === '10.10.0.1',
            ),
          );
        },
      },
      {
        id: 'route-delivered',
        title: 'Verify packet delivery to 10.20.0.1',
        detail: 'Run ping or traceroute to 10.20.0.1.',
        check: ({ kernel }) =>
          kernel.network
            .listPackets()
            .some(
              (p) => p.dstIp === '10.20.0.1' && p.deliveryStatus === 'delivered',
            ),
      },
    ],
    validate: (ctx) =>
      evaluateMissionTasks(
        ACADEMY_MISSIONS[21].tasks,
        ctx,
        'Layer-3 default route restored and cross-subnet packets reached 10.20.0.1.',
        'Add route `0.0.0.0/0` via `10.10.0.1` on `eth0` and ping `10.20.0.1`.',
      ),
  },
  {
    id: 'mission-net-packet-capture',
    domain: 'networking',
    title: 'Multi-Protocol Packet Capture & Header Inspection',
    difficulty: 'foundation',
    estimatedMinutes: 6,
    summary: 'Generate and inspect both ICMP and TCP synthetic packets inside the Virtual Packet Analyzer.',
    briefing:
      'Use Network Studio to send an ICMP ping to File Server (`10.10.0.20`) and a synthetic TCP probe from `node-flipper-one` to `node-server-files`, then inspect both captures.',
    targetKind: 'virtual-os',
    deviceId: 'flipper-one',
    labType: 'virtual-os-network',
    learningObjectives: ['Correlate Layer-3 ICMP and Layer-4 TCP synthetic headers in Packet Analyzer.'],
    prerequisites: [],
    hints: ['Ping `10.10.0.20` and send a `TCP` probe to File Server (`node-server-files`).'],
    rubric: [
      { criterion: 'Delivered ICMP packet captured', weightPercent: 50 },
      { criterion: 'Delivered TCP probe captured', weightPercent: 50 },
    ],
    solutionExplanation:
      'Comparing ICMP diagnostic echos alongside TCP session probes shows how Packet Analyzer captures protocol-specific tuples and TTLs.',
    initializeWorkspace: ({ kernel }) => {
      kernel.resetAll();
      kernel.loadTopology('campus-lan');
      kernel.network.clearPackets();
    },
    tasks: [
      {
        id: 'pkt-icmp',
        title: 'Capture delivered ICMP packet',
        detail: 'Ping a lab host such as 10.10.0.20.',
        check: ({ kernel }) =>
          kernel.network
            .listPackets()
            .some((p) => p.protocol === 'ICMP' && p.deliveryStatus === 'delivered'),
      },
      {
        id: 'pkt-tcp',
        title: 'Capture delivered TCP packet',
        detail: 'Send a synthetic TCP probe across the virtual topology.',
        check: ({ kernel }) =>
          kernel.network
            .listPackets()
            .some((p) => p.protocol === 'TCP' && p.deliveryStatus === 'delivered'),
      },
    ],
    validate: (ctx) =>
      evaluateMissionTasks(
        ACADEMY_MISSIONS[22].tasks,
        ctx,
        'Both ICMP and TCP synthetic packets captured cleanly in Packet Analyzer.',
        'Generate both an ICMP ping and a TCP probe across active nodes.',
      ),
  },
  {
    id: 'mission-net-firewall-rule',
    domain: 'networking',
    title: 'Audit & Fix Blocking Firewall Rule on File Server',
    difficulty: 'advanced',
    estimatedMinutes: 8,
    summary: 'Investigate dropped ICMP probes in `fault-firewall`, replace or disable the blocking deny rule on `node-server-files`, and restore connectivity.',
    briefing:
      'A misconfigured inbound firewall rule (`fw-fault-deny-icmp`) on File Server `node-server-files` drops diagnostic ICMP traffic. Audit the firewall rules, replace/disable the deny rule with an allow policy for `10.10.0.0/24`, and verify ping delivery to `10.10.0.20`.',
    targetKind: 'virtual-os',
    deviceId: 'flipper-one',
    labType: 'virtual-os-network',
    learningObjectives: ['Diagnose firewall-dropped packets and configure scoped allow rules.'],
    prerequisites: ['mission-net-packet-capture'],
    hints: [
      'Select File Server (`node-server-files`), disable or remove the inbound ICMP `deny` rule, ensure an `allow` ICMP rule covers 10.10.0.0/24, and ping `10.10.0.20`.',
    ],
    rubric: [
      { criterion: 'Blocking ICMP deny rule disabled or removed', weightPercent: 40 },
      { criterion: 'Ping to 10.10.0.20 delivered', weightPercent: 60 },
    ],
    solutionExplanation:
      'Removing or disabling the overly broad inbound ICMP deny rule and applying a scoped subnet allow rule restores monitoring reachability safely.',
    initializeWorkspace: ({ kernel }) => {
      kernel.resetAll();
      kernel.loadTopology('fault-firewall');
      kernel.network.clearPackets();
    },
    tasks: [
      {
        id: 'fw-unblocked',
        title: 'Remove or disable active ICMP deny rule on File Server',
        detail: 'Inspect `node-server-files` firewall rules and resolve the deny policy.',
        check: ({ kernel }) => {
          const srv = kernel.network.getNode('node-server-files');
          return Boolean(
            srv &&
              !srv.firewallRules.some(
                (r) => r.enabled && r.action === 'deny' && r.protocol === 'ICMP',
              ),
          );
        },
      },
      {
        id: 'fw-ping-ok',
        title: 'Verify ICMP ping to 10.10.0.20 succeeds',
        detail: 'Run ping to 10.10.0.20 after fixing the firewall policy.',
        check: ({ kernel }) =>
          kernel.network
            .listPackets()
            .some(
              (p) =>
                p.protocol === 'ICMP' &&
                p.dstIp === '10.10.0.20' &&
                p.deliveryStatus === 'delivered',
            ),
      },
    ],
    validate: (ctx) =>
      evaluateMissionTasks(
        ACADEMY_MISSIONS[23].tasks,
        ctx,
        'Blocking firewall rule resolved and ICMP connectivity to File Server verified.',
        'Disable or remove the active ICMP deny rule on File Server and ping `10.10.0.20`.',
      ),
  },
];

export const MISSION_DOMAIN_LABELS: Record<MissionDomain, string> = {
  'wireless-protocol': 'Wireless & Protocol',
  electronics: 'Electronics & Embedded Buses',
  linux: 'Linux & Virtual OS',
  networking: 'Networking & Cybersecurity',
};

export function getMissionById(id: string): MissionDefinition | undefined {
  return ACADEMY_MISSIONS.find((m) => m.id === id);
}
