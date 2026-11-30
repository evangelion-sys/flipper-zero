import type {
  FundamentalsSection,
  LabChallengeDefinition,
  ProtocolLabId,
} from '@/core/protocol-labs/types';

export const LAB_FUNDAMENTALS: Record<ProtocolLabId, FundamentalsSection[]> = {
  subghz: [
    {
      id: 'subghz-bands',
      title: 'Sub-GHz Spectrum, Wavelength & Bandwidth',
      summary:
        'Sub-GHz links operate below 1 GHz (commonly 315, 433.92, 868.35, and 915 MHz). Longer wavelengths penetrate obstacles better than 2.4 GHz signals while trading raw throughput for range and battery efficiency.',
      keyTerms: [
        { term: 'Frequency & Wavelength', definition: 'λ = c / f — 433.92 MHz has a ~0.69 m wavelength, while 915 MHz is ~0.33 m.' },
        { term: 'ASK / OOK', definition: 'Amplitude-Shift Keying turns carrier amplitude up/down (On-Off Keying represents 1 vs 0).' },
        { term: '2-FSK', definition: 'Frequency-Shift Keying alternates between two frequencies (+Δf / -Δf), improving noise resilience.' },
        { term: 'SNR & Noise Floor', definition: 'Receiver reliability depends on signal amplitude remaining clearly above ambient noise.' },
      ],
    },
    {
      id: 'subghz-packet',
      title: 'Frame Timing & Packet Structure',
      summary:
        'Most simple Sub-GHz telemetry bursts open with an alternating preamble so the receiver AGC and clock recover timing, followed by a sync word, node ID, data payload, and checksum.',
      keyTerms: [
        { term: 'Preamble', definition: 'Alternating 1010... edges allowing receiver bit synchronization.' },
        { term: 'Symbol Rate', definition: 'Bits/symbols transmitted per second (baud), determining pulse duration and occupied bandwidth.' },
      ],
    },
  ],
  nfc: [
    {
      id: 'nfc-roles',
      title: 'Near-Field Inductive Coupling & Roles',
      summary:
        'NFC operates at 13.56 MHz over centimeters using magnetic induction. An active Reader generates the carrier field that powers passive Tags and coordinates anti-collision.',
      keyTerms: [
        { term: 'Reader vs Tag', definition: 'Reader (PCD) drives the 13.56 MHz carrier; passive Tag (PICC) responds via load modulation.' },
        { term: 'ATQA & SAK', definition: 'ISO 14443-A handshake metadata declaring frame capabilities and protocol layer (e.g., SAK=0x20 for ISO-DEP).' },
        { term: 'Type 2 vs Type 4', definition: 'Type 2 exposes simple 4-byte pages; Type 4 uses APDU commands over ISO-DEP for larger structured storage.' },
      ],
    },
    {
      id: 'nfc-ndef',
      title: 'NDEF Memory Organization',
      summary:
        'NFC Data Exchange Format (NDEF) wraps standardized messages (Text "T", URI "U", Smart Poster) inside tag memory signaled by a Capability Container (Magic byte 0xE1 on Type 2).',
      keyTerms: [
        { term: 'Capability Container', definition: 'Header page declaring NDEF presence, version, and total user memory.' },
        { term: 'TNF & Type', definition: 'Type Name Format flags + record type header describing how readers parse the payload.' },
      ],
    },
  ],
  rfid: [
    {
      id: 'rfid-lf',
      title: '125 kHz Inductive Coupling & Continuous Broadcast',
      summary:
        'Unlike interactive 13.56 MHz NFC handshakes, basic 125 kHz LF RFID transponders begin repeatedly modulating their fixed bit frame as soon as the reader coil energizes them.',
      keyTerms: [
        { term: 'Inductive Coupling', definition: 'Low-frequency transformer-like magnetic energy transfer at 125 kHz.' },
        { term: 'Manchester Encoding', definition: 'Mid-bit voltage transition carries both clock and data (0 = high-to-low, 1 = low-to-high).' },
        { term: 'Biphase Encoding', definition: 'Differential encoding toggling at every bit boundary plus a mid-bit toggle for 1 bits.' },
      ],
    },
    {
      id: 'rfid-vs-nfc',
      title: 'LF RFID vs HF NFC Comparison',
      summary:
        '125 kHz RFID favors long coil tolerances and ultra-simple frames at ~2–4 kbps, whereas 13.56 MHz NFC supports anti-collision across multiple tags, structured memory, and cryptographic mutual auth.',
      keyTerms: [
        { term: 'Anti-Collision', definition: 'Supported natively in ISO 14443 NFC; absent on basic read-only 125 kHz tags.' },
        { term: 'Carrier Rate', definition: '125 kHz LF (~1.9–3.9 kbps) vs 13.56 MHz NFC (106–424 kbps).' },
      ],
    },
  ],
  infrared: [
    {
      id: 'ir-carrier',
      title: 'Modulated Optical Carriers (36–40 kHz)',
      summary:
        'Infrared transmitters blink an invisible 940 nm LED at 36–40 kHz during "marks" and stay dark during "spaces". Demodulator receivers reject sunlight and room lamps by filtering only for the carrier frequency.',
      keyTerms: [
        { term: 'Mark vs Space', definition: 'Mark = carrier pulses active; Space = LED off interval.' },
        { term: 'AGC Preamble', definition: 'Long initial mark+space (e.g., 9000 µs + 4500 µs in NEC) letting receiver gain settle.' },
      ],
    },
    {
      id: 'ir-encodings',
      title: 'Pulse-Distance, Manchester & Pulse-Width',
      summary:
        'Protocols encode binary 0 and 1 differently: NEC varies space length (Pulse-Distance), RC5 flips mark/space halves (Manchester), and SIRC varies mark duration (Pulse-Width).',
      keyTerms: [
        { term: 'Pulse-Distance (NEC)', definition: 'Fixed 562 µs mark; 562 µs space = 0, 1687 µs space = 1.' },
        { term: 'Pulse-Width (SIRC)', definition: 'Fixed 600 µs space; 600 µs mark = 0, 1200 µs mark = 1.' },
      ],
    },
  ],
  ibutton: [
    {
      id: 'ibutton-bus',
      title: '1-Wire Open-Drain Architecture & Reset/Presence',
      summary:
        '1-Wire uses a single data wire (plus ground) pulled HIGH by a resistor. Both Master and Slave communicate by pulling the line LOW in strict microsecond timing slots.',
      keyTerms: [
        { term: 'Reset Pulse', definition: 'Master pulls bus LOW for ~480 µs to synchronize every device on the bus.' },
        { term: 'Presence Pulse', definition: 'Attached slave pulls bus LOW for 60–240 µs after release to announce presence.' },
      ],
    },
    {
      id: 'ibutton-rom',
      title: '64-Bit ROM Structure & CRC-8 Integrity',
      summary:
        'Every 1-Wire chip carries a 64-bit ROM identifier: 1-byte Family Code (LSB), 6-byte Serial Number, and 1-byte Dallas CRC-8 checksum (MSB) verifying transmission integrity.',
      keyTerms: [
        { term: 'Family Code', definition: 'Byte 0 identifies device class (e.g., 0x01 serial ROM, 0x28 thermal probe).' },
        { term: 'CRC-8 (0x8C)', definition: '8-bit cyclic redundancy check computed over bytes 0..6.' },
      ],
    },
  ],
  ble: [
    {
      id: 'ble-adv',
      title: 'BLE Advertising & Connection States',
      summary:
        'BLE peripherals broadcast short advertising packets on channels 37/38/39 so scanners can discover names and advertised service UUIDs before initiating a low-power connection.',
      keyTerms: [
        { term: 'Advertising PDU', definition: 'Broadcast packet carrying local name, synthetic MAC, and primary service UUIDs.' },
        { term: 'Central vs Peripheral', definition: 'Central scans & initiates connections; Peripheral advertises & hosts GATT data.' },
      ],
    },
    {
      id: 'ble-gatt',
      title: 'GATT Hierarchy: Services, Characteristics & CCCD',
      summary:
        'Once connected, data is organized as Services containing Characteristics (with Read, Write, or Notify permissions) and Descriptors such as 0x2902 (CCCD) to enable live notifications.',
      keyTerms: [
        { term: 'Service & Characteristic', definition: 'Logical container UUID (e.g., 0x181A Environmental) holding typed attributes (e.g., 0x2A6E Temperature).' },
        { term: 'Notify / CCCD', definition: 'Server pushes asynchronous updates once the client subscribes via CCCD.' },
      ],
    },
  ],
};

export const LAB_CHALLENGES: readonly LabChallengeDefinition[] = [
  // Sub-GHz (3)
  {
    id: 'subghz-ch-fsk-band',
    labId: 'subghz',
    title: 'Configure 868.35 MHz 2-FSK Modulation',
    difficulty: 'beginner',
    learningObjective: 'Distinguish twin-peak 2-FSK spectrum behavior at 868.35 MHz from single-peak OOK.',
    instructions: [
      'Select the 868.35 MHz simulated SRD preset.',
      'Switch modulation to 2-FSK (FSK_2).',
      'Click "Generate Signal" so the engine updates the waveform and twin-peak spectrum.',
    ],
    startingConfigSummary: 'Default 433.92 MHz ASK_OOK',
    expectedOutcome: 'Active simulation state shows frequencyMhz = 868.35 and modulation = FSK_2 with generated waveform points.',
    solutionExplanation:
      '2-FSK shifts carrier frequency between mark (+Δf) and space (-Δf), producing characteristic twin sideband peaks in the spectrum analyzer.',
    validate: (state) => {
      const freq = state.frequencyMhz;
      const mod = state.modulation;
      const gens = Number(state.generationCount ?? 0);
      if (freq === 868.35 && mod === 'FSK_2' && gens >= 1) {
        return { passed: true, feedback: 'Verified: 868.35 MHz 2-FSK twin-peak modulation synthesized cleanly.' };
      }
      return {
        passed: false,
        feedback: `Current state is ${freq} MHz / ${mod} (generations=${gens}). Set 868.35 MHz, FSK_2, and generate signal.`,
      };
    },
  },
  {
    id: 'subghz-ch-noise-resilience',
    labId: 'subghz',
    title: 'Stress-Test Noise Margin & Signal Comparison',
    difficulty: 'intermediate',
    learningObjective: 'Observe how synthetic noise degrades ASK/OOK envelope clarity and compare two signals.',
    instructions: [
      'Raise Synthetic Noise Level to at least 0.35 while keeping Amplitude at or above 0.70.',
      'Enable Signal Comparison against a secondary preset and click "Generate Signal".',
    ],
    startingConfigSummary: 'Low noise (0.05), comparison off',
    expectedOutcome: 'noiseLevel >= 0.35, amplitude >= 0.7, and compareSampleId selected.',
    solutionExplanation:
      'High noise narrows the receiver SNR margin; comparing OOK against 2-FSK highlights why frequency modulation tolerates amplitude noise better.',
    validate: (state) => {
      const noise = Number(state.noiseLevel ?? 0);
      const amp = Number(state.amplitude ?? 0);
      const cmp = state.compareSampleId;
      if (noise >= 0.35 && amp >= 0.7 && typeof cmp === 'string' && cmp.length > 0) {
        return { passed: true, feedback: 'Verified: High-noise stress test & side-by-side comparison active.' };
      }
      return {
        passed: false,
        feedback: 'Need noiseLevel >= 0.35, amplitude >= 0.70, and a secondary comparison signal selected.',
      };
    },
  },
  {
    id: 'subghz-ch-915-clean',
    labId: 'subghz',
    title: 'Calibrate High-Clarity 915 MHz Telemetry Burst',
    difficulty: 'advanced',
    learningObjective: 'Maximize signal-to-noise ratio in the 915 MHz ISM band using clean ASK/OOK settings.',
    instructions: [
      'Select 915.00 MHz frequency preset.',
      'Set Modulation to ASK_OOK, Amplitude >= 0.85, and Noise <= 0.10.',
      'Generate the synthetic signal and inspect the packet field breakdown.',
    ],
    startingConfigSummary: 'Default 433.92 MHz preset',
    expectedOutcome: 'frequencyMhz = 915, modulation = ASK_OOK, amplitude >= 0.85, noiseLevel <= 0.10.',
    solutionExplanation:
      'Minimizing noise while keeping carrier amplitude high maximizes the envelope SNR for simple OOK telemetry decoding.',
    validate: (state) => {
      const freq = state.frequencyMhz;
      const mod = state.modulation;
      const amp = Number(state.amplitude ?? 0);
      const noise = Number(state.noiseLevel ?? 1);
      if (freq === 915 && mod === 'ASK_OOK' && amp >= 0.85 && noise <= 0.1) {
        return { passed: true, feedback: 'Verified: High-SNR 915 MHz ASK/OOK telemetry burst validated.' };
      }
      return {
        passed: false,
        feedback: 'Set 915 MHz, ASK_OOK, amplitude >= 0.85, and noise <= 0.10.',
      };
    },
  },

  // NFC (3)
  {
    id: 'nfc-ch-detect-type2',
    labId: 'nfc',
    title: 'Detect & Inspect Type 2 Virtual Tag',
    difficulty: 'beginner',
    learningObjective: 'Simulate 13.56 MHz polling, anti-collision, and Capability Container inspection.',
    instructions: [
      'Select "Fictional Library Book Label (Type 2 Concept)".',
      'Click "Simulate Tag Detection" to execute the virtual reader handshake.',
    ],
    startingConfigSummary: 'No tag detected yet',
    expectedOutcome: 'tagDetected = true for nfc-type2-library.',
    solutionExplanation:
      'The virtual reader activates its 13.56 MHz field, exchanges REQA/ATQA/SELECT, and verifies NDEF Magic 0xE1 in Page 03.',
    validate: (state) => {
      if (state.tagDetected === true && state.selectedTagId === 'nfc-type2-library') {
        return { passed: true, feedback: 'Verified: Type 2 virtual tag detected and memory map populated.' };
      }
      return { passed: false, feedback: 'Select nfc-type2-library and run "Simulate Tag Detection".' };
    },
  },
  {
    id: 'nfc-ch-build-ndef',
    labId: 'nfc',
    title: 'Synthesize Custom NDEF URI Record',
    difficulty: 'intermediate',
    learningObjective: 'Construct a valid Well-Known URI ("U") NDEF record inside the simulator.',
    instructions: [
      'Choose NDEF Record Type "U" (URI).',
      'Enter an educational URI payload (at least 10 characters, e.g., https://lab.edu/nfc).',
      'Click "Write Synthetic NDEF Record".',
    ],
    startingConfigSummary: 'Default Text record',
    expectedOutcome: 'lastNdefRecord.recordType === "U" and payload length >= 10.',
    solutionExplanation:
      'NDEF Well-Known records encode TNF=0x01 and Type="U" (0x55) so compliant readers launch or parse URI metadata safely.',
    validate: (state) => {
      const rec = state.lastNdefRecord as { recordType?: string; textPayload?: string } | null;
      if (rec && rec.recordType === 'U' && (rec.textPayload?.length ?? 0) >= 10) {
        return { passed: true, feedback: `Verified: NDEF URI record synthesized (${rec.textPayload}).` };
      }
      return { passed: false, feedback: 'Synthesize an NDEF URI ("U") record with at least 10 characters.' };
    },
  },
  {
    id: 'nfc-ch-compare-type4',
    labId: 'nfc',
    title: 'Compare Type 2 vs Type 4 ISO-DEP Tags',
    difficulty: 'advanced',
    learningObjective: 'Identify SAK=0x20 ISO-DEP framing differences by comparing Type 2 and Type 4 tags.',
    instructions: [
      'Detect the Type 4 Conference Poster tag (nfc-type4-conference).',
      'Enable comparison against a Type 2 tag profile.',
    ],
    startingConfigSummary: 'Single tag inspection',
    expectedOutcome: 'selectedTagId = nfc-type4-conference, tagDetected = true, compareTagId set to a Type 2 tag.',
    solutionExplanation:
      'Type 4 tags advertise SAK=0x20 for ISO-DEP APDU framing and support larger structured NDEF files than 4-byte-paged Type 2 tags.',
    validate: (state) => {
      if (
        state.selectedTagId === 'nfc-type4-conference' &&
        state.tagDetected === true &&
        typeof state.compareTagId === 'string' &&
        state.compareTagId.includes('type2')
      ) {
        return { passed: true, feedback: 'Verified: Type 4 ISO-DEP tag detected and compared against Type 2.' };
      }
      return { passed: false, feedback: 'Detect nfc-type4-conference and set comparison tag to a Type 2 profile.' };
    },
  },

  // 125 kHz RFID (3)
  {
    id: 'rfid-ch-em4100',
    labId: 'rfid',
    title: 'Energize & Decode Manchester LF Tag',
    difficulty: 'beginner',
    learningObjective: 'Simulate 125 kHz inductive coupling and inspect Manchester bit-cell transitions.',
    instructions: [
      'Select "Synthetic EM4100-Style Lab Tag".',
      'Click "Simulate Reader Scan" to energize the virtual coil and decode the fictional ID.',
    ],
    startingConfigSummary: 'Idle 125 kHz coil',
    expectedOutcome: 'tagDetected = true on rfid-em4100-demo.',
    solutionExplanation:
      'Passive 125 kHz tags harvest magnetic energy from the reader coil and continuously modulate their ID using Manchester transitions.',
    validate: (state) => {
      if (state.tagDetected === true && state.selectedTagId === 'rfid-em4100-demo') {
        return { passed: true, feedback: 'Verified: Synthetic EM4100-style Manchester tag scanned cleanly.' };
      }
      return { passed: false, feedback: 'Select rfid-em4100-demo and click "Simulate Reader Scan".' };
    },
  },
  {
    id: 'rfid-ch-biphase-compare',
    labId: 'rfid',
    title: 'Compare Manchester vs Biphase Encoding',
    difficulty: 'intermediate',
    learningObjective: 'Contrast mid-cell vs differential boundary transitions across LF formats.',
    instructions: [
      'Select "Synthetic Biphase Telemetry Tag" (rfid-biphase-demo).',
      'Enable comparison against "rfid-em4100-demo" and run "Simulate Reader Scan".',
    ],
    startingConfigSummary: 'Single Manchester tag',
    expectedOutcome: 'selectedTagId = rfid-biphase-demo, compareTagId = rfid-em4100-demo, tagDetected = true.',
    solutionExplanation:
      'Biphase flips at every bit boundary and adds a mid-cell transition only on logic 1, whereas Manchester encodes 0/1 strictly via mid-cell polarity.',
    validate: (state) => {
      if (
        state.selectedTagId === 'rfid-biphase-demo' &&
        state.compareTagId === 'rfid-em4100-demo' &&
        state.tagDetected === true
      ) {
        return { passed: true, feedback: 'Verified: Manchester vs Biphase encoding comparison validated.' };
      }
      return { passed: false, feedback: 'Scan rfid-biphase-demo with compareTagId set to rfid-em4100-demo.' };
    },
  },
  {
    id: 'rfid-ch-rate-inspection',
    labId: 'rfid',
    title: 'Inspect High-Rate Biphase Asset Format',
    difficulty: 'advanced',
    learningObjective: 'Analyze timing step compression on a 3906 bps Biphase conceptual transponder.',
    instructions: [
      'Select "Fictional Animal/Asset Tag" (rfid-asset-pet-demo).',
      'Run "Simulate Reader Scan" and inspect the resulting timeline.',
    ],
    startingConfigSummary: 'Default EM4100 tag',
    expectedOutcome: 'selectedTagId = rfid-asset-pet-demo and scanCount >= 1.',
    solutionExplanation:
      'Higher LF data rates shorten bit-cell duration (~256 µs per bit vs ~512 µs at 1953 bps), requiring faster envelope sampling.',
    validate: (state) => {
      if (state.selectedTagId === 'rfid-asset-pet-demo' && state.tagDetected === true) {
        return { passed: true, feedback: 'Verified: 3906 bps Biphase transponder timing validated.' };
      }
      return { passed: false, feedback: 'Select rfid-asset-pet-demo and run "Simulate Reader Scan".' };
    },
  },

  // Infrared (3)
  {
    id: 'ir-ch-nec-decode',
    labId: 'infrared',
    title: 'Synthesize & Decode 38 kHz NEC-Style Frame',
    difficulty: 'beginner',
    learningObjective: 'Verify 9000 µs AGC lead pulse + pulse-distance decoding at 38 kHz.',
    instructions: [
      'Choose protocol "NEC_EDU" with Carrier Frequency = 38 kHz.',
      'Click "Generate & Decode Frame" and click any pulse segment in the timeline.',
    ],
    startingConfigSummary: 'Default NEC profile',
    expectedOutcome: 'protocolId = NEC_EDU, carrierKhz = 38, framesGenerated >= 1, and selectedPulseIndex !== null.',
    solutionExplanation:
      'NEC receivers lock onto the 38 kHz carrier during the 9 ms AGC mark and measure space durations (562 µs vs 1687 µs) to decode address and command bits.',
    validate: (state) => {
      if (
        state.protocolId === 'NEC_EDU' &&
        state.carrierKhz === 38 &&
        Number(state.framesGenerated ?? 0) >= 1 &&
        state.selectedPulseIndex !== null
      ) {
        return { passed: true, feedback: 'Verified: 38 kHz NEC frame decoded and pulse timing inspected.' };
      }
      return {
        passed: false,
        feedback: 'Generate an NEC_EDU frame at 38 kHz and select a pulse segment in the timeline.',
      };
    },
  },
  {
    id: 'ir-ch-sirc-pw',
    labId: 'infrared',
    title: 'Compare Pulse-Width (SIRC 40 kHz) Encoding',
    difficulty: 'intermediate',
    learningObjective: 'Observe pulse-width mark modulation at 40 kHz vs NEC pulse-distance.',
    instructions: [
      'Select protocol "SIRC_EDU" and adjust Carrier Frequency to 40 kHz.',
      'Enable waveform comparison against "NEC_EDU" and click "Generate & Decode Frame".',
    ],
    startingConfigSummary: 'NEC_EDU single waveform',
    expectedOutcome: 'protocolId = SIRC_EDU, carrierKhz = 40, compareProtocolId = NEC_EDU.',
    solutionExplanation:
      'SIRC varies mark width (600 µs vs 1200 µs) over fixed 600 µs spaces on a 40 kHz optical carrier.',
    validate: (state) => {
      if (
        state.protocolId === 'SIRC_EDU' &&
        state.carrierKhz === 40 &&
        state.compareProtocolId === 'NEC_EDU' &&
        Number(state.framesGenerated ?? 0) >= 1
      ) {
        return { passed: true, feedback: 'Verified: 40 kHz SIRC pulse-width frame compared with NEC.' };
      }
      return {
        passed: false,
        feedback: 'Select SIRC_EDU, set carrier to 40 kHz, compare against NEC_EDU, and generate frame.',
      };
    },
  },
  {
    id: 'ir-ch-rc5-custom',
    labId: 'infrared',
    title: 'Construct Custom RC5 Bi-Phase Command',
    difficulty: 'advanced',
    learningObjective: 'Encode a custom address/command pair using 36 kHz Manchester bi-phase timing.',
    instructions: [
      'Switch protocol to "RC5_EDU" and set Carrier Frequency to 36 kHz.',
      'Set Address to "0x12" and Command to "0x34", then click "Generate & Decode Frame".',
    ],
    startingConfigSummary: 'Default command fixture',
    expectedOutcome: 'protocolId = RC5_EDU, carrierKhz = 36, addressHex = 0x12, commandHex = 0x34.',
    solutionExplanation:
      'RC5 maintains constant bit period (1778 µs) by placing every bit transition at the midpoint of the 889 µs half-cells.',
    validate: (state) => {
      if (
        state.protocolId === 'RC5_EDU' &&
        state.carrierKhz === 36 &&
        String(state.addressHex ?? '').toUpperCase() === '0X12' &&
        String(state.commandHex ?? '').toUpperCase() === '0X34' &&
        Number(state.framesGenerated ?? 0) >= 1
      ) {
        return { passed: true, feedback: 'Verified: Custom 36 kHz RC5 bi-phase command 0x12/0x34 decoded.' };
      }
      return {
        passed: false,
        feedback: 'Configure RC5_EDU, 36 kHz carrier, address 0x12, command 0x34, and generate frame.',
      };
    },
  },

  // iButton / 1-Wire (3)
  {
    id: 'ibutton-ch-presence',
    labId: 'ibutton',
    title: 'Initialize Bus & Detect Slave Presence Pulse',
    difficulty: 'beginner',
    learningObjective: 'Observe open-drain Reset (~480 µs LOW) followed by a virtual slave Presence pulse.',
    instructions: [
      'Select "DS1990A-Style Conceptual ROM Key" and attach it to the virtual bus.',
      'Click "Run Reset & Presence Probe".',
    ],
    startingConfigSummary: 'Bus idle / detached',
    expectedOutcome: 'busInitialized = true, deviceAttached = true, presenceDetected = true.',
    solutionExplanation:
      'After the Master releases the line HIGH at 480 µs, the attached virtual 1-Wire device pulls the line LOW during the presence window.',
    validate: (state) => {
      if (state.busInitialized === true && state.deviceAttached === true && state.presenceDetected === true) {
        return { passed: true, feedback: 'Verified: 1-Wire Reset & Presence handshake observed cleanly.' };
      }
      return {
        passed: false,
        feedback: 'Attach a virtual 1-Wire device and click "Run Reset & Presence Probe".',
      };
    },
  },
  {
    id: 'ibutton-ch-open-bus',
    labId: 'ibutton',
    title: 'Diagnose Empty Open-Drain Bus (No Presence)',
    difficulty: 'intermediate',
    learningObjective: 'Confirm why an empty 1-Wire bus stays pulled HIGH after the reset pulse.',
    instructions: [
      'Detach the virtual 1-Wire device from the bus.',
      'Click "Run Reset & Presence Probe" and observe the flat HIGH presence slot.',
    ],
    startingConfigSummary: 'Device attached',
    expectedOutcome: 'busInitialized = true, deviceAttached = false, presenceDetected = false, probeCount >= 1.',
    solutionExplanation:
      'Without an attached slave to pull the open-drain line LOW, the pull-up resistor holds the bus HIGH, signaling no device presence.',
    validate: (state) => {
      if (
        state.busInitialized === true &&
        state.deviceAttached === false &&
        state.presenceDetected === false &&
        Number(state.probeCount ?? 0) >= 1
      ) {
        return { passed: true, feedback: 'Verified: Empty-bus pull-up behavior confirmed (Presence = false).' };
      }
      return {
        passed: false,
        feedback: 'Detach the virtual device and run "Run Reset & Presence Probe".',
      };
    },
  },
  {
    id: 'ibutton-ch-thermal-rom',
    labId: 'ibutton',
    title: 'Verify Thermal Probe Family Code 0x28 & CRC-8',
    difficulty: 'advanced',
    learningObjective: 'Compare device family codes and validate the 8-bit Dallas CRC over a 64-bit ROM.',
    instructions: [
      'Select "DS18B20-Style Thermal Sensor Probe" (ow-thermal-probe) and attach it.',
      'Set comparison device to "ow-serial-demo" and run "Run Reset & Presence Probe".',
    ],
    startingConfigSummary: 'DS1990A demo selected',
    expectedOutcome: 'selectedDeviceId = ow-thermal-probe, compareDeviceId = ow-serial-demo, crcValid = true.',
    solutionExplanation:
      'Byte 0 of the 64-bit ROM encodes device family (0x28 thermal vs 0x01 serial key), and byte 7 carries the CRC-8 remainder over bytes 0–6.',
    validate: (state) => {
      if (
        state.selectedDeviceId === 'ow-thermal-probe' &&
        state.compareDeviceId === 'ow-serial-demo' &&
        state.presenceDetected === true &&
        state.crcValid === true
      ) {
        return { passed: true, feedback: 'Verified: Family 0x28 ROM CRC-8 validated and compared with 0x01.' };
      }
      return {
        passed: false,
        feedback: 'Attach ow-thermal-probe, set comparison to ow-serial-demo, and run Reset & Presence Probe.',
      };
    },
  },

  // BLE (3)
  {
    id: 'ble-ch-discover-connect',
    labId: 'ble',
    title: 'Scan Synthetic Advertising & Connect to LabEnvSensor-01',
    difficulty: 'beginner',
    learningObjective: 'Discover synthetic advertising bursts and establish a virtual GATT connection.',
    instructions: [
      'Click "Scan Virtual Advertising" to populate synthetic BLE peripherals.',
      'Select "LabEnvSensor-01" (ble-env-sensor) and click "Connect Virtual Peripheral".',
    ],
    startingConfigSummary: 'Disconnected, idle scanner',
    expectedOutcome: 'discoveredIds includes ble-env-sensor and connectionState === "connected".',
    solutionExplanation:
      'BLE discovery passively listens for advertising PDUs (0x181A, 0x180F) before the Central opens a point-to-point GATT link.',
    validate: (state) => {
      if (state.selectedPeripheralId === 'ble-env-sensor' && state.connectionState === 'connected') {
        return { passed: true, feedback: 'Verified: Virtual GATT connection established with LabEnvSensor-01.' };
      }
      return {
        passed: false,
        feedback: 'Scan virtual peripherals, select LabEnvSensor-01, and click "Connect Virtual Peripheral".',
      };
    },
  },
  {
    id: 'ble-ch-read-write',
    labId: 'ble',
    title: 'Read & Write Allowed GATT Characteristic',
    difficulty: 'intermediate',
    learningObjective: 'Perform GATT characteristic read and schema-validated write operations.',
    instructions: [
      'While connected to LabEnvSensor-01, read characteristic 0x2A6E or 0x2A6F.',
      'Write "FAST_POLL" to Sampling Mode Control (0x2A6F).',
    ],
    startingConfigSummary: '0x2A6F = NORMAL',
    expectedOutcome: 'characteristicValues["0x2A6F"] === "FAST_POLL" and readCount >= 1.',
    solutionExplanation:
      'GATT characteristics enforce property flags (read vs write) and allowed domain schemas to keep peripheral state valid.',
    validate: (state) => {
      const values = (state.characteristicValues as Record<string, string> | undefined) ?? {};
      if (values['0x2A6F'] === 'FAST_POLL' && Number(state.readCount ?? 0) >= 1) {
        return { passed: true, feedback: 'Verified: Characteristic read & 0x2A6F write ("FAST_POLL") succeeded.' };
      }
      return {
        passed: false,
        feedback: 'Connect to LabEnvSensor-01, read a characteristic, and write "FAST_POLL" to 0x2A6F.',
      };
    },
  },
  {
    id: 'ble-ch-notifications',
    labId: 'ble',
    title: 'Enable CCCD Notifications & Capture Telemetry Updates',
    difficulty: 'advanced',
    learningObjective: 'Subscribe to notify-enabled GATT characteristics and observe streamed updates.',
    instructions: [
      'Connect to a peripheral with a notify characteristic (e.g., 0x2A6E or 0x2A37).',
      'Enable Notifications (CCCD 0x2902) and emit or wait for at least 2 notifications.',
    ],
    startingConfigSummary: 'Notifications disabled',
    expectedOutcome: 'notificationsEnabled = true and notificationCount >= 2.',
    solutionExplanation:
      'Writing 0x0001 conceptually to the CCCD descriptor allows the GATT server to push asynchronous telemetry notifications.',
    validate: (state) => {
      if (state.notificationsEnabled === true && Number(state.notificationCount ?? 0) >= 2) {
        return {
          passed: true,
          feedback: `Verified: CCCD notifications active (${state.notificationCount} updates received).`,
        };
      }
      return {
        passed: false,
        feedback: 'Enable notifications while connected and capture at least 2 notification events.',
      };
    },
  },
];

export function getFundamentalsForLab(labId: ProtocolLabId): FundamentalsSection[] {
  return LAB_FUNDAMENTALS[labId] ?? [];
}

export function getChallengesForLab(labId: ProtocolLabId): LabChallengeDefinition[] {
  return LAB_CHALLENGES.filter((c) => c.labId === labId);
}
