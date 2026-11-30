import type {
  AcademyLesson,
  Course,
  LearningItemStatus,
  LearningPath,
  PathId,
} from '@/core/academy/types';

export const LEARNING_PATHS: readonly LearningPath[] = [
  {
    id: 'path-a-foundations',
    code: 'Path A',
    title: 'Hardware & Embedded Systems Foundations',
    subtitle: 'Understand MCU architecture, power/GPIO safety boundaries, storage hierarchy, and device capabilities.',
    difficulty: 'foundation',
    estimatedMinutes: 35,
    prerequisites: [],
    recommendedDevices: ['flipper-zero', 'flipper-one'],
    objectives: [
      'Trace how an embedded MCU routes signals between core, RAM, flash, and peripheral blocks.',
      'Compare microcontroller targets (Flipper Zero) against Linux SBC platforms (Flipper One).',
      'Inspect synthetic virtual storage and firmware capability boundaries safely.',
    ],
    completionCriteria: 'Complete all courses and lessons in Path A (with lesson knowledge checks passed).',
    courseIds: ['course-a1-architecture', 'course-a2-devices'],
    simulatorModules: ['devices', 'hardware-studio'],
  },
  {
    id: 'path-b-wireless',
    code: 'Path B',
    title: 'Wireless Communication Fundamentals',
    subtitle: 'Explore Sub-GHz ISM bands, ASK/OOK vs. 2-FSK modulation, SNR trade-offs, and rolling-code defense.',
    difficulty: 'foundation',
    estimatedMinutes: 40,
    prerequisites: ['path-a-foundations'],
    recommendedDevices: ['flipper-zero'],
    objectives: [
      'Relate carrier frequency, wavelength, bandwidth, and ISM band power discipline.',
      'Distinguish envelope amplitude keying (ASK/OOK) from frequency-shift keying (2-FSK).',
      'Analyze why static RF triggers fail against cryptographic rolling-code protection.',
    ],
    completionCriteria: 'Complete all courses and lessons in Path B after unlocking Path A.',
    courseIds: ['course-b1-rf-physics', 'course-b2-rf-security'],
    simulatorModules: ['protocol-subghz'],
  },
  {
    id: 'path-c-protocols',
    code: 'Path C',
    title: 'Identification & Communication Protocols',
    subtitle: 'Master 13.56 MHz NFC NDEF frames, 125 kHz LF RFID, Infrared optical bursts, 1-Wire ROMs, and BLE GATT.',
    difficulty: 'intermediate',
    estimatedMinutes: 55,
    prerequisites: ['path-a-foundations'],
    recommendedDevices: ['flipper-zero', 'flipper-one'],
    objectives: [
      'Decode ISO 14443A UID/ATQA/SAK headers and inspect structured NFC NDEF payloads.',
      'Contrast 125 kHz EM4100/HID waveforms against modern cryptographic smartcards.',
      'Interpret 38 kHz Infrared pulse spacing, 1-Wire CRC-8 ROMs, and BLE GATT CCCD subscriptions.',
    ],
    completionCriteria: 'Complete all courses and lessons in Path C.',
    courseIds: ['course-c1-contactless', 'course-c2-optical-ble'],
    simulatorModules: ['protocol-nfc', 'protocol-rfid', 'protocol-infrared', 'protocol-ibutton', 'protocol-ble'],
  },
  {
    id: 'path-d-electronics',
    code: 'Path D',
    title: 'Electronics & Embedded Interfaces',
    subtitle: 'Design current-limited DC circuits, drive GPIO I/O, debug UART/SPI/I2C buses, inspect USB enumeration, and decode logic traces.',
    difficulty: 'intermediate',
    estimatedMinutes: 65,
    prerequisites: ['path-a-foundations'],
    recommendedDevices: ['flipper-zero'],
    objectives: [
      'Calculate LED current-limiting resistance and avoid floating input/short-circuit hazards.',
      'Configure asynchronous UART framing and synchronous SPI Modes 0-3 (CPOL/CPHA).',
      'Troubleshoot I2C ACK/NACK handshakes, USB descriptor enumeration, and Logic Analyzer captures.',
    ],
    completionCriteria: 'Complete all courses and lessons in Path D.',
    courseIds: ['course-d1-circuits-gpio', 'course-d2-buses-usb'],
    simulatorModules: [
      'electronics-workbench',
      'electronics-gpio',
      'electronics-uart',
      'electronics-spi',
      'electronics-i2c',
      'electronics-usb',
      'electronics-logic-analyzer',
    ],
  },
  {
    id: 'path-e-linux',
    code: 'Path E',
    title: 'Linux & Computing Systems',
    subtitle: 'Operate the Flipper One Virtual OS shell, manage POSIX directories/permissions, inspect processes, and recover services.',
    difficulty: 'intermediate',
    estimatedMinutes: 45,
    prerequisites: ['path-a-foundations'],
    recommendedDevices: ['flipper-one'],
    objectives: [
      'Navigate the virtual POSIX filesystem (/etc, /var/log, /home/user, /mnt/flipper-vfs).',
      'Manage processes, diagnose runaway CPU consumers, and control system service units.',
      'Install and audit educational virtual packages within an isolated desktop runtime.',
    ],
    completionCriteria: 'Complete all courses and lessons in Path E.',
    courseIds: ['course-e1-shell-vfs', 'course-e2-proc-services'],
    simulatorModules: ['virtual-os-network'],
  },
  {
    id: 'path-f-networking-cyber',
    code: 'Path F',
    title: 'Networking & Cybersecurity Foundations',
    subtitle: 'Configure IPv4 CIDR interfaces, fix subnet/gateway mismatches, trace routes, resolve DNS, inspect packets, and enforce firewall rules.',
    difficulty: 'advanced',
    estimatedMinutes: 55,
    prerequisites: ['path-e-linux'],
    recommendedDevices: ['flipper-one'],
    objectives: [
      'Validate CIDR prefixes, subnet masks, and default gateway routing rules.',
      'Use synthetic ping, traceroute, DNS queries, and packet captures for fault isolation.',
      'Apply least-privilege firewall rules and defensive security posture across hosts.',
    ],
    completionCriteria: 'Complete Path E first, then complete all courses and lessons in Path F.',
    courseIds: ['course-f1-ip-routing', 'course-f2-defense-packets'],
    simulatorModules: ['virtual-os-network'],
  },
];

export const ACADEMY_COURSES: readonly Course[] = [
  {
    id: 'course-a1-architecture',
    pathId: 'path-a-foundations',
    order: 1,
    title: 'Course A1: Embedded Hardware & Buses',
    summary: 'Microcontroller organization, clock trees, internal flash/RAM vs. removable virtual storage.',
    difficulty: 'foundation',
    estimatedMinutes: 18,
    prerequisites: [],
    lessonIds: ['lesson-a1-mcu', 'lesson-a2-peripherals'],
    objectives: [
      'Identify MCU CPU core, SRAM, flash, and peripheral bus blocks.',
      'Trace safe voltage levels (3.3 V logic vs 5 V tolerant headers).',
    ],
  },
  {
    id: 'course-a2-devices',
    pathId: 'path-a-foundations',
    order: 2,
    title: 'Course A2: Portable Tooling vs. Linux SBC',
    summary: 'Capability modeling across Flipper Zero and Flipper One.',
    difficulty: 'foundation',
    estimatedMinutes: 17,
    prerequisites: ['course-a1-architecture'],
    lessonIds: ['lesson-a3-zero-vs-one'],
    objectives: [
      'Distinguish real-time microcontroller tasks from multi-process Linux workloads.',
    ],
  },
  {
    id: 'course-b1-rf-physics',
    pathId: 'path-b-wireless',
    order: 1,
    title: 'Course B1: RF Spectrum & Modulation',
    summary: 'Sub-GHz carrier synthesis, bandwidth, SNR, ASK/OOK, and 2-FSK.',
    difficulty: 'foundation',
    estimatedMinutes: 25,
    prerequisites: [],
    lessonIds: ['lesson-b1-rf-spectrum', 'lesson-b2-modulation'],
    objectives: [
      'Interpret waveform envelopes and FFT spectra for ISM carriers.',
    ],
  },
  {
    id: 'course-b2-rf-security',
    pathId: 'path-b-wireless',
    order: 2,
    title: 'Course B2: Rolling Codes & RF Defense',
    summary: 'Fixed-code replay weaknesses versus synchronized cryptographic counters.',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    prerequisites: ['course-b1-rf-physics'],
    lessonIds: ['lesson-b3-rf-security'],
    objectives: [
      'Explain why static RF identifiers must never protect physical assets.',
    ],
  },
  {
    id: 'course-c1-contactless',
    pathId: 'path-c-protocols',
    order: 1,
    title: 'Course C1: NFC & 125 kHz RFID',
    summary: 'High-frequency ISO 14443A NDEF payloads compared with LF 125 kHz inductive carriers.',
    difficulty: 'intermediate',
    estimatedMinutes: 28,
    prerequisites: [],
    lessonIds: ['lesson-c1-nfc-ndef', 'lesson-c2-rfid-125'],
    objectives: [
      'Inspect UID/SAK/NDEF structures and decode LF ASK/FSK bit timings.',
    ],
  },
  {
    id: 'course-c2-optical-ble',
    pathId: 'path-c-protocols',
    order: 2,
    title: 'Course C2: Infrared, 1-Wire & BLE GATT',
    summary: 'Optical carriers, open-drain 64-bit ROM buses, and BLE attribute subscriptions.',
    difficulty: 'intermediate',
    estimatedMinutes: 27,
    prerequisites: ['course-c1-contactless'],
    lessonIds: ['lesson-c3-ir-1wire', 'lesson-c4-ble-gatt'],
    objectives: [
      'Verify 1-Wire CRC-8 ROMs, compare NEC vs. RC-5 frames, and read/notify BLE GATT.',
    ],
  },
  {
    id: 'course-d1-circuits-gpio',
    pathId: 'path-d-electronics',
    order: 1,
    title: 'Course D1: DC Circuits & GPIO Control',
    summary: 'Series resistance, switches, and MCU pin direction configuration.',
    difficulty: 'foundation',
    estimatedMinutes: 25,
    prerequisites: [],
    lessonIds: ['lesson-d1-ohms-gpio', 'lesson-d2-gpio-io'],
    objectives: [
      'Build safe LED circuits and control digital inputs/outputs without pin conflicts.',
    ],
  },
  {
    id: 'course-d2-buses-usb',
    pathId: 'path-d-electronics',
    order: 2,
    title: 'Course D2: UART, SPI, I2C, USB & Logic Capture',
    summary: 'Asynchronous serial framing, clocked peripheral buses, USB enumeration, and decoding.',
    difficulty: 'intermediate',
    estimatedMinutes: 40,
    prerequisites: ['course-d1-circuits-gpio'],
    lessonIds: ['lesson-d3-uart', 'lesson-d4-spi-i2c', 'lesson-d5-usb-logic'],
    objectives: [
      'Diagnose framing errors, select SPI modes, resolve I2C NACKs, and inspect USB descriptors.',
    ],
  },
  {
    id: 'course-e1-shell-vfs',
    pathId: 'path-e-linux',
    order: 1,
    title: 'Course E1: Shell & Virtual Filesystem',
    summary: 'POSIX directories, path resolution, file inspection, and permissions.',
    difficulty: 'foundation',
    estimatedMinutes: 22,
    prerequisites: [],
    lessonIds: ['lesson-e1-linux-vfs'],
    objectives: ['Traverse and inspect virtual Linux configuration trees cleanly.'],
  },
  {
    id: 'course-e2-proc-services',
    pathId: 'path-e-linux',
    order: 2,
    title: 'Course E2: Processes, Telemetry & Services',
    summary: 'PID lifecycles, CPU utilization triage, and daemon recovery.',
    difficulty: 'intermediate',
    estimatedMinutes: 23,
    prerequisites: ['course-e1-shell-vfs'],
    lessonIds: ['lesson-e2-linux-proc-svc'],
    objectives: ['Isolate anomalous CPU spikes and restart dependent system daemons.'],
  },
  {
    id: 'course-f1-ip-routing',
    pathId: 'path-f-networking-cyber',
    order: 1,
    title: 'Course F1: IPv4 Subnets, Routing & DNS',
    summary: 'CIDR math, default gateways, ARP/ICMP reachability, and DNS records.',
    difficulty: 'intermediate',
    estimatedMinutes: 30,
    prerequisites: [],
    lessonIds: ['lesson-f1-ip-subnetting', 'lesson-f2-routing-dns'],
    objectives: ['Repair mismatched CIDR configs, missing default routes, and DNS failures.'],
  },
  {
    id: 'course-f2-defense-packets',
    pathId: 'path-f-networking-cyber',
    order: 2,
    title: 'Course F2: Packet Inspection & Firewall Policy',
    summary: 'Synthesizing Layer-3/4 probes and diagnosing stateful allow/deny rule chains.',
    difficulty: 'advanced',
    estimatedMinutes: 25,
    prerequisites: ['course-f1-ip-routing'],
    lessonIds: ['lesson-f3-packets-firewall'],
    objectives: ['Inspect dropped packets in Packet Analyzer and craft least-privilege rules.'],
  },
];

export const ACADEMY_LESSONS: readonly AcademyLesson[] = [
  {
    id: 'lesson-a1-mcu',
    courseId: 'course-a1-architecture',
    pathId: 'path-a-foundations',
    title: 'Microcontroller Cores, Memory & Peripheral Buses',
    difficulty: 'foundation',
    estimatedMinutes: 9,
    prerequisites: [],
    concept:
      'An embedded microcontroller integrates compute, volatile SRAM, non-volatile Flash, and hardware peripherals inside a single package.',
    technicalExplanation:
      'In devices like Flipper Zero, the CPU accesses memory and hardware registers over memory-mapped buses (AHB/APB). Writing to a peripheral register toggles physical timers, SPI shift registers, or GPIO output latches without requiring an external desktop chipset.',
    visualDiagram: {
      kind: 'mcu-bus-architecture',
      caption: 'Simplified dual-core MCU architecture linking Cortex CPU, SRAM/Flash, and peripheral GPIO/RF buses.',
      highlights: ['Cortex-M Core', 'AHB/APB Bus Matrix', '3.3V GPIO & SPI/I2C', 'Sub-GHz / BLE Co-Processor'],
    },
    guidedExperiment: {
      title: 'Inspect Flipper Zero Hardware Architecture',
      instructions: [
        'Open the 3D Hardware Studio or Flipper Zero Device Profile.',
        'Inspect the STM32WB55 mainboard, Sub-GHz CC1101 transceiver, and 18-pin GPIO header.',
      ],
      linkedRoute: '/devices/zero',
      linkedLabLabel: 'Open Flipper Zero Profile',
    },
    knowledgeCheck: {
      prompt: 'Why does writing to a specific memory address change a hardware GPIO pin level?',
      options: [
        { id: 'a', label: 'MCU peripherals use memory-mapped registers connected to the internal bus matrix.' },
        { id: 'b', label: 'The CPU compiles HTML strings inside internal SRAM.' },
        { id: 'c', label: 'GPIO voltages are permanently wired to 12 V mains power.' },
      ],
      correctOptionId: 'a',
      explanation: 'Microcontrollers expose control and status bits as memory-mapped I/O registers across internal AHB/APB buses.',
    },
    summary: 'CPU cores interact with flash, SRAM, and external pins through deterministic memory-mapped bus transactions.',
    nextStep: 'Continue to Lesson A2 to examine voltage rails and device safety envelopes.',
    keyTerminology: [
      { term: 'Memory-Mapped I/O', definition: 'Hardware registers assigned fixed addresses in the processor address space.' },
      { term: 'SRAM vs. Flash', definition: 'Volatile runtime working memory vs. persistent firmware storage.' },
    ],
  },
  {
    id: 'lesson-a2-peripherals',
    courseId: 'course-a1-architecture',
    pathId: 'path-a-foundations',
    title: 'Voltage Domains, Pin Multiplexing & Storage Safety',
    difficulty: 'foundation',
    estimatedMinutes: 9,
    prerequisites: ['lesson-a1-mcu'],
    concept: 'Physical pins operate within strict electrical limits and share multiplexed silicon functions.',
    technicalExplanation:
      'Portable instruments typically run logic at 3.3 V while drawing power from regulated battery rails. Pin multiplexing assigns a physical header pin either to simple GPIO or to an internal UART/SPI/I2C peripheral, while virtual/SD storage persists logs safely outside internal flash.',
    visualDiagram: {
      kind: 'mcu-bus-architecture',
      caption: 'Pin mux routing and 3.3 V regulated domain boundaries.',
      highlights: ['3.3V Logic Rail', 'ESD Clamping', 'Pin Mux Selector', 'Virtual VFS / SD'],
    },
    guidedExperiment: {
      title: 'Check Pin Capabilities on Virtual Device',
      instructions: [
        'Inspect the GPIO pinout table on Flipper Zero.',
        'Note which pins serve as both GPIO and SPI/UART/I2C lines.',
      ],
      linkedRoute: '/electronics-lab/gpio',
      linkedLabLabel: 'Open GPIO Studio',
      labBridge: { kind: 'electronics', labId: 'gpio' },
    },
    knowledgeCheck: {
      prompt: 'What protects an MCU input pin from exceeding safe logic limits?',
      options: [
        { id: 'a', label: 'Operating within rated 3.3 V tolerances and using series current-limiting resistance.' },
        { id: 'b', label: 'Setting the GPIO pin to output LOW while shorting it to 5 V VCC.' },
        { id: 'c', label: 'Increasing the CPU clock speed to 1 GHz.' },
      ],
      correctOptionId: 'a',
      explanation: 'Respecting rated rail voltages and limiting fault current prevents damage to silicon I/O drivers.',
    },
    summary: 'Alternating pin functions lets compact devices support multiple buses while bounded rails protect silicon.',
    nextStep: 'Proceed to Course A2 to compare Flipper Zero and Flipper One.',
    keyTerminology: [
      { term: 'Alternate Function', definition: 'Assigning an internal peripheral signal (e.g., UART TX) to a multi-purpose pin.' },
      { term: 'High-Z (Floating)', definition: 'Disconnected high-impedance pin state with no driven HIGH or LOW voltage.' },
    ],
  },
  {
    id: 'lesson-a3-zero-vs-one',
    courseId: 'course-a2-devices',
    pathId: 'path-a-foundations',
    title: 'Flipper Zero (MCU) vs. Flipper One (Linux SBC)',
    difficulty: 'foundation',
    estimatedMinutes: 17,
    prerequisites: ['lesson-a2-peripherals'],
    concept: 'Microcontrollers excel at deterministic real-time RF/GPIO timing; Linux SBCs excel at multitasking and networking.',
    technicalExplanation:
      'Flipper Zero runs bare-metal/RTOS firmware on an STM32 MCU for deterministic microsecond timing in Sub-GHz, IR, and 1-Wire buses. Flipper One is modeled as a Linux single-board computing target with virtual processes, POSIX filesystems, Wi-Fi dual-radio interfaces, and IPv4/IPv6 network routing.',
    visualDiagram: {
      kind: 'mcu-bus-architecture',
      caption: 'Capability comparison across deterministic MCU hardware vs. multi-process POSIX computing.',
      highlights: ['RTOS / Bare-Metal Timing', 'POSIX Process Scheduler', 'Sub-GHz / RFID Frontends', 'Ethernet / Wi-Fi Stack'],
    },
    guidedExperiment: {
      title: 'Compare Both Virtual Device Profiles',
      instructions: [
        'Navigate to Virtual Devices and compare Flipper Zero and Flipper One.',
        'Observe which capabilities belong strictly to Flipper Zero vs. Flipper One.',
      ],
      linkedRoute: '/devices',
      linkedLabLabel: 'Open Virtual Devices',
    },
    knowledgeCheck: {
      prompt: 'Which workload is best suited for an RTOS/MCU device rather than a general-purpose Linux scheduler?',
      options: [
        { id: 'a', label: 'Deterministic microsecond pulse generation such as 1-Wire reset timing or IR carriers.' },
        { id: 'b', label: 'Running multi-user POSIX filesystems and TCP/IP firewall tables.' },
        { id: 'c', label: 'Hosting concurrent desktop window managers.' },
      ],
      correctOptionId: 'a',
      explanation: 'Dedicated MCUs guarantee tight deterministic interrupt timing without OS preemption jitter.',
    },
    summary: 'Real hardware platforms pair right-sized compute tiers to timing or systems tasks.',
    nextStep: 'Unlock Path B (Wireless) and Path C/D/E!',
    keyTerminology: [
      { term: 'Deterministic Timing', definition: 'Guaranteed upper latency bound essential for bit-banging and RF pulses.' },
      { term: 'Capability Registry', definition: 'Structured manifest declaring which hardware modules a device profile actually supports.' },
    ],
  },
  {
    id: 'lesson-b1-rf-spectrum',
    courseId: 'course-b1-rf-physics',
    pathId: 'path-b-wireless',
    title: 'Sub-GHz ISM Bands, Carriers & Wavelength',
    difficulty: 'foundation',
    estimatedMinutes: 12,
    prerequisites: ['lesson-a3-zero-vs-one'],
    concept: 'Lower Sub-GHz frequencies travel farther through obstacles than 2.4 GHz signals at lower bandwidth.',
    technicalExplanation:
      'Common regional ISM frequencies (315 MHz, 433.92 MHz, 868.35 MHz, 915 MHz) reflect distinct antenna wavelengths (lambda = c / f) and regulatory duty cycles. In our Sub-GHz Signal Laboratory, frequency changes reshape the synthetic RF spectrum center peak.',
    visualDiagram: {
      kind: 'subghz-ask-fsk',
      caption: 'Carrier frequency allocation across regional ISM bands.',
      highlights: ['315 / 433.92 MHz', '868.35 / 915 MHz', 'Antenna Resonance', 'Noise Floor & SNR'],
    },
    guidedExperiment: {
      title: 'Synthesize 433.92 MHz vs. 868.35 MHz Carriers',
      instructions: [
        'Open the Sub-GHz Signal Laboratory.',
        'Generate a waveform at 433.92 MHz, then reconfigure to 868.35 MHz and compare spectrum center peaks.',
      ],
      linkedRoute: '/protocol-lab/subghz',
      linkedLabLabel: 'Launch Sub-GHz Lab',
      labBridge: { kind: 'protocol', labId: 'subghz' },
    },
    knowledgeCheck: {
      prompt: 'How does doubling carrier frequency affect free-space wavelength (lambda = c / f)?',
      options: [
        { id: 'a', label: 'Wavelength is cut in half because wavelength and frequency are inversely proportional.' },
        { id: 'b', label: 'Wavelength doubles alongside carrier frequency.' },
        { id: 'c', label: 'Wavelength stays identical regardless of frequency.' },
      ],
      correctOptionId: 'a',
      explanation: 'Since c = f * lambda, higher frequencies always correspond to shorter physical wavelengths and antennas.',
    },
    summary: 'Sub-GHz band selection balances propagation range, regional compliance, and antenna geometry.',
    nextStep: 'Continue to Lesson B2 to study ASK/OOK vs. 2-FSK modulation.',
    keyTerminology: [
      { term: 'Carrier Frequency', definition: 'Base sinusoidal radio wave frequency onto which data symbols are modulated.' },
      { term: 'SNR', definition: 'Logarithmic ratio (dB) of signal amplitude over background RF noise.' },
    ],
  },
  {
    id: 'lesson-b2-modulation',
    courseId: 'course-b1-rf-physics',
    pathId: 'path-b-wireless',
    title: 'Amplitude (ASK/OOK) vs. Frequency-Shift (2-FSK) Keying',
    difficulty: 'intermediate',
    estimatedMinutes: 13,
    prerequisites: ['lesson-b1-rf-spectrum'],
    concept: 'ASK/OOK modulates carrier amplitude; 2-FSK modulates instantaneous frequency.',
    technicalExplanation:
      'In ASK/OOK, a binary 1 transmits carrier energy while binary 0 drops power to zero. In 2-FSK, carrier power remains constant while frequency toggles by +/- f_dev around f0, producing symmetric twin lobes in the FFT power spectrum.',
    visualDiagram: {
      kind: 'subghz-ask-fsk',
      caption: 'Time-domain amplitude bursts (ASK/OOK) compared against dual-tone frequency deviation (2-FSK).',
      highlights: ['ASK/OOK Envelope', '2-FSK Constant Envelope', 'Single Peak vs. Twin Deviation Peaks'],
    },
    guidedExperiment: {
      title: 'Compare ASK/OOK and 2-FSK Waveforms',
      instructions: [
        'In Sub-GHz Signal Lab, turn noise up slightly and toggle between ASK_OOK and FSK_2.',
        'Enable waveform comparison to contrast time-domain envelope changes and spectrum peaks.',
      ],
      linkedRoute: '/protocol-lab/subghz',
      linkedLabLabel: 'Launch Sub-GHz Lab',
      labBridge: { kind: 'protocol', labId: 'subghz' },
    },
    knowledgeCheck: {
      prompt: 'Which visual characteristic distinguishes a 2-FSK signal from an ASK/OOK signal?',
      options: [
        { id: 'a', label: 'Constant amplitude envelope with two shifted mark/space frequency tones.' },
        { id: 'b', label: 'Zero carrier energy during both 1 and 0 bits.' },
        { id: 'c', label: 'Direct DC current without an RF carrier.' },
      ],
      correctOptionId: 'a',
      explanation: '2-FSK encodes symbols by shifting frequency rather than gating carrier amplitude on and off.',
    },
    summary: 'Inspecting both time waveforms and frequency spectra rapidly identifies modulation schemes.',
    nextStep: 'Move to Course B2 to examine defensive rolling-code security.',
    keyTerminology: [
      { term: 'OOK', definition: 'On-Off Keying: binary ASK variant switching carrier amplitude fully on or off.' },
      { term: 'Frequency Deviation', definition: 'Peak frequency shift (+/- Hz) separating FSK mark and space tones from center f0.' },
    ],
  },
  {
    id: 'lesson-b3-rf-security',
    courseId: 'course-b2-rf-security',
    pathId: 'path-b-wireless',
    title: 'Static Codes vs. Synchronized Rolling-Code Cryptography',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    prerequisites: ['lesson-b2-modulation'],
    concept: 'Static wireless identifiers are vulnerable to replay; rolling codes bind each transmission to an incrementing counter.',
    technicalExplanation:
      'Legacy wireless keyfobs that transmit a fixed bit pattern remain vulnerable because any receiver observing the burst sees the exact same token next time. Rolling-code protocols encrypt an incrementing synchronization counter alongside a secret key so previously seen frames are immediately rejected.',
    visualDiagram: {
      kind: 'subghz-ask-fsk',
      caption: 'Rolling counter window tracking prevents previously captured frames from re-authenticating.',
      highlights: ['Fixed Token (Replay Risk)', 'Encrypted Sync Counter', 'Receiver Replay Window'],
    },
    guidedExperiment: {
      title: 'Inspect Static vs. Rolling-Code Sample Profiles',
      instructions: [
        'Load both the static Weather Sensor sample and compare frame summaries in Sub-GHz Lab.',
        'Observe why educational static frames carry no freshness nonce.',
      ],
      linkedRoute: '/protocol-lab/subghz',
      linkedLabLabel: 'Launch Sub-GHz Lab',
      labBridge: { kind: 'protocol', labId: 'subghz' },
    },
    knowledgeCheck: {
      prompt: 'How does a rolling-code receiver defend against replaying a captured button press?',
      options: [
        { id: 'a', label: 'It tracks the last verified counter and rejects any frame whose encrypted counter is not newer.' },
        { id: 'b', label: 'It broadcasts its secret AES key in plaintext before every frame.' },
        { id: 'c', label: 'It lowers transmit power to zero.' },
      ],
      correctOptionId: 'a',
      explanation: 'Monotonically advancing counters inside an authenticated/encrypted payload invalidate past frames.',
    },
    summary: 'Wireless authentication requires freshness counters and cryptography, not obscurity.',
    nextStep: 'Path B complete! Explore Path C or test yourself in the Path B Assessment.',
    keyTerminology: [
      { term: 'Freshness Counter', definition: 'Monotonically increasing sequence number verified by the receiver.' },
      { term: 'Replay Mitigation', definition: 'Ensuring captured signals cannot be accepted a second time.' },
    ],
  },
  {
    id: 'lesson-c1-nfc-ndef',
    courseId: 'course-c1-contactless',
    pathId: 'path-c-protocols',
    title: 'ISO 14443A NFC Framing & NDEF Record Memory',
    difficulty: 'intermediate',
    estimatedMinutes: 14,
    prerequisites: ['lesson-a3-zero-vs-one'],
    concept: 'High-frequency 13.56 MHz NFC exchanges structured anti-collision UIDs and typed NDEF records.',
    technicalExplanation:
      'During field activation, a reader issues REQA/WUPA, receives ATQA, runs anti-collision to obtain the tag UID, and reads SAK to identify tag capabilities. User data is structured into Type-Length-Value (TLV) NDEF records such as URI (U) or UTF-8 Text (T).',
    visualDiagram: {
      kind: 'nfc-ndef-frames',
      caption: '13.56 MHz reader activation sequence leading to NDEF TLV user pages.',
      highlights: ['13.56 MHz Carrier', 'ATQA / UID / SAK', 'NDEF Header (TNF + Type)', 'Memory Pages'],
    },
    guidedExperiment: {
      title: 'Detect an NFC Tag & Encode a Synthetic NDEF Record',
      instructions: [
        'Open the NFC Laboratory and detect a synthetic tag.',
        'Write a synthetic NDEF URI or Text record and observe updated memory pages.',
      ],
      linkedRoute: '/protocol-lab/nfc',
      linkedLabLabel: 'Launch NFC Lab',
      labBridge: { kind: 'protocol', labId: 'nfc' },
    },
    knowledgeCheck: {
      prompt: 'Which field in ISO 14443A tells the reader whether a tag supports higher-layer ISO-DEP or basic memory pages?',
      options: [
        { id: 'a', label: 'SAK (Select Acknowledge)' },
        { id: 'b', label: 'UART Stop Bit' },
        { id: 'c', label: 'IPv4 Netmask' },
      ],
      correctOptionId: 'a',
      explanation: 'SAK identifies protocol capabilities after UID anti-collision completes.',
    },
    summary: 'NFC pairs anti-collision framing at 13.56 MHz with interoperable NDEF data records.',
    nextStep: 'Continue to Lesson C2 to compare 125 kHz LF RFID.',
    keyTerminology: [
      { term: 'ATQA / SAK', definition: 'ISO 14443 Type A capability and selection response bytes.' },
      { term: 'NDEF URI Record', definition: 'Compact record prefixing well-known schemes such as https://.' },
    ],
  },
  {
    id: 'lesson-c2-rfid-125',
    courseId: 'course-c1-contactless',
    pathId: 'path-c-protocols',
    title: '125 kHz LF RFID Modulation & Legacy Limitations',
    difficulty: 'intermediate',
    estimatedMinutes: 14,
    prerequisites: ['lesson-c1-nfc-ndef'],
    concept: '125 kHz RFID relies on simpler ASK/FSK/PSK load modulation and commonly exposes static unauthenticated IDs.',
    technicalExplanation:
      'Operating at 125 kHz yields much lower bitrates than 13.56 MHz NFC and typically omits mutual cryptographic authentication in legacy EM4100/H10301 cards. Any compatible LF reader within inductive range receives the exact facility and card bitstring.',
    visualDiagram: {
      kind: 'nfc-ndef-frames',
      caption: '125 kHz EM4100 Manchester vs. FSK/PSK LF carrier load modulation.',
      highlights: ['125 kHz Coil Coupling', 'Manchester / FSK2a', '64-Bit EM4100 Frame', 'No Cryptographic Challenge'],
    },
    guidedExperiment: {
      title: 'Compare 125 kHz Virtual Tag Waveforms',
      instructions: [
        'Open the 125 kHz RFID Laboratory.',
        'Scan an EM4100 tag while comparing against HID H10301 FSK framing.',
      ],
      linkedRoute: '/protocol-lab/rfid',
      linkedLabLabel: 'Launch RFID Lab',
      labBridge: { kind: 'protocol', labId: 'rfid' },
    },
    knowledgeCheck: {
      prompt: 'Why are legacy 125 kHz proximity badges unsuitable for high-security access control?',
      options: [
        { id: 'a', label: 'They broadcast static identifiers over inductive coupling with no cryptographic challenge-response.' },
        { id: 'b', label: 'They require 10 Gbps Ethernet fiber links.' },
        { id: 'c', label: 'They automatically rotate AES-256 keys on every microsecond.' },
      ],
      correctOptionId: 'a',
      explanation: 'Static ID emission allows trivial identifier duplication without cryptographic verification.',
    },
    summary: 'Moving from legacy LF badges to cryptographic HF smartcards eliminates static UID cloning.',
    nextStep: 'Proceed to Course C2 for Infrared, 1-Wire, and BLE GATT.',
    keyTerminology: [
      { term: 'Load Modulation', definition: 'Passive tag modulation shifting reader coil current amplitude.' },
      { term: 'Static Identifier', definition: 'Fixed binary ID transmitted identically on every read.' },
    ],
  },
  {
    id: 'lesson-c3-ir-1wire',
    courseId: 'course-c2-optical-ble',
    pathId: 'path-c-protocols',
    title: 'Infrared Pulse Framing & 1-Wire Open-Drain Buses',
    difficulty: 'intermediate',
    estimatedMinutes: 14,
    prerequisites: ['lesson-c2-rfid-125'],
    concept: 'Consumer IR encodes bits via modulated optical bursts; 1-Wire communicates bidirectionally over a single pulled-up line.',
    technicalExplanation:
      'IR remotes burst 38 kHz pulses using NEC pulse-distance or RC-5 Manchester encoding. Meanwhile, Dallas/Maxim 1-Wire (used in iButtons and DS18B20 sensors) initiates every transaction with a 480 us Reset pulse followed by a slave Presence pulse and a CRC-8 validated 64-bit ROM.',
    visualDiagram: {
      kind: 'spi-cpol-cpha',
      caption: 'Optical 38 kHz pulse envelopes alongside open-drain 1-Wire Reset/Presence timing.',
      highlights: ['NEC Header (9ms+4.5ms)', 'RC-5 Bi-Phase', '1-Wire 4.7k Pull-up', '64-bit ROM + CRC-8'],
    },
    guidedExperiment: {
      title: 'Synthesize NEC vs. RC-5 & Probe a 1-Wire ROM',
      instructions: [
        'Test NEC_EDU vs RC5_EDU in the Infrared Lab.',
        'Probe an attached virtual iButton in the iButton Lab to verify CRC-8 validity.',
      ],
      linkedRoute: '/protocol-lab/ibutton',
      linkedLabLabel: 'Launch iButton Lab',
      labBridge: { kind: 'protocol', labId: 'ibutton' },
    },
    knowledgeCheck: {
      prompt: 'What confirms that a 1-Wire slave device is physically attached during a bus reset?',
      options: [
        { id: 'a', label: 'The slave pulls the line LOW during the Presence Pulse window after the master releases reset.' },
        { id: 'b', label: 'The master switches to 2.4 GHz Bluetooth advertising.' },
        { id: 'c', label: 'A 100-Ohm short is placed directly across VCC and GND.' },
      ],
      correctOptionId: 'a',
      explanation: '1-Wire presence detection relies on the slave briefly pulling the pulled-up data bus LOW.',
    },
    summary: 'Timing tolerances and CRC-8 validation ensure single-wire optical and contact buses remain deterministic.',
    nextStep: 'Advance to Lesson C4 on Bluetooth Low Energy GATT.',
    keyTerminology: [
      { term: 'Presence Pulse', definition: 'Low pulse returned by 1-Wire slaves ~15-60 us after master releases reset.' },
      { term: 'CRC-8', definition: '8-bit cyclic redundancy check validating integrity of the 56-bit 1-Wire family+serial ROM.' },
    ],
  },
  {
    id: 'lesson-c4-ble-gatt',
    courseId: 'course-c2-optical-ble',
    pathId: 'path-c-protocols',
    title: 'Bluetooth Low Energy Advertising & GATT Subscriptions',
    difficulty: 'intermediate',
    estimatedMinutes: 13,
    prerequisites: ['lesson-c3-ir-1wire'],
    concept: 'BLE splits low-duty broadcasting (GAP) from structured connected data exchanges (GATT).',
    technicalExplanation:
      'Unconnected peripherals advertise on channels 37, 38, and 39. Once connected, centrals discover Services and Characteristics by UUID, perform Read/Write operations, and toggle CCCD descriptors to receive asynchronous telemetry notifications.',
    visualDiagram: {
      kind: 'subghz-ask-fsk',
      caption: 'BLE GAP Advertising PDUs transitioning into GATT Service/Characteristic reads and Notify events.',
      highlights: ['Channels 37 / 38 / 39', 'GATT Profile Tree', 'Read / Write / Notify', 'CCCD Subscription'],
    },
    guidedExperiment: {
      title: 'Connect & Subscribe to Virtual BLE Notifications',
      instructions: [
        'Open the BLE Lab, scan advertising PDUs, connect to a peripheral, and toggle CCCD notifications ON.',
      ],
      linkedRoute: '/protocol-lab/ble',
      linkedLabLabel: 'Launch BLE Lab',
      labBridge: { kind: 'protocol', labId: 'ble' },
    },
    knowledgeCheck: {
      prompt: 'Which descriptor enables server-initiated telemetry notifications on a BLE Characteristic?',
      options: [
        { id: 'a', label: 'Client Characteristic Configuration Descriptor (CCCD)' },
        { id: 'b', label: 'SPI Chip Select Polarity Register' },
        { id: 'c', label: 'ATQA Anti-Collision Mask' },
      ],
      correctOptionId: 'a',
      explanation: 'Writing to the CCCD enables Notifications or Indications for supported characteristics.',
    },
    summary: 'GATT structures embedded IoT telemetry around discoverable UUIDs and power-efficient notifications.',
    nextStep: 'Path C complete! Proceed to Path D or validate with Path C missions.',
    keyTerminology: [
      { term: 'GAP', definition: 'Generic Access Profile governing BLE advertising and connection setup.' },
      { term: 'Notification', definition: 'Asynchronous server push triggered when a subscribed characteristic updates.' },
    ],
  },
  {
    id: 'lesson-d1-ohms-gpio',
    courseId: 'course-d1-circuits-gpio',
    pathId: 'path-d-electronics',
    title: 'DC Circuits, Series Resistors & Safe LED Loops',
    difficulty: 'foundation',
    estimatedMinutes: 12,
    prerequisites: ['lesson-a3-zero-vs-one'],
    concept: 'Every DC loop needs potential difference, a closed return path, and controlled resistance.',
    technicalExplanation:
      'Connecting an LED directly across 3.3 V without series resistance causes over-current faults. Adding a 220 Ohm resistor caps current safely near (3.3 - 2.0) / 220 ≈ 5.9 mA while keeping brightness crisp.',
    visualDiagram: {
      kind: 'mcu-bus-architecture',
      caption: 'Closed DC loop from 3.3 V source through resistor, switch, LED anode/cathode, to GND.',
      highlights: ['3.3V Source', '220 Ohm Resistor', 'Switch / Button', 'LED Polarity (Anode -> Cathode)'],
    },
    guidedExperiment: {
      title: 'Energize & Inspect a Current-Limited LED Loop',
      instructions: [
        'Open the Electronics Workbench and load Starter 3 (Switch-Controlled LED).',
        'Toggle the switch closed and verify current mA and zero fault warnings.',
      ],
      linkedRoute: '/electronics-lab/workbench',
      linkedLabLabel: 'Open Electronics Workbench',
      labBridge: { kind: 'electronics', labId: 'workbench' },
    },
    knowledgeCheck: {
      prompt: 'What happens in a correctly wired LED circuit if the series resistor is removed?',
      options: [
        { id: 'a', label: 'Excessive over-current flows through the diode, triggering an over-current fault.' },
        { id: 'b', label: 'Circuit current drops to zero.' },
        { id: 'c', label: 'The LED automatically emits 38 kHz infrared pulses.' },
      ],
      correctOptionId: 'a',
      explanation: 'Diodes have negligible series resistance past Vf, so an external limiting resistor is mandatory.',
    },
    summary: 'Ohm’s Law governs safe branch current across indicators and MCU pins.',
    nextStep: 'Continue to Lesson D2 to control VirtualGPIO inputs and outputs.',
    keyTerminology: [
      { term: 'Series Current', definition: 'Identical current flowing sequentially through series-connected components.' },
      { term: 'Reversed Polarity', definition: 'Connecting LED cathode to HIGH and anode to LOW blocks forward conduction.' },
    ],
  },
  {
    id: 'lesson-d2-gpio-io',
    courseId: 'course-d1-circuits-gpio',
    pathId: 'path-d-electronics',
    title: 'Digital GPIO Directions: Input Sensing vs. Output Drive',
    difficulty: 'foundation',
    estimatedMinutes: 13,
    prerequisites: ['lesson-d1-ohms-gpio'],
    concept: 'Pins configured as OUTPUT drive loads HIGH/LOW; pins configured as INPUT sample external voltages safely.',
    technicalExplanation:
      'Attempting to write an output level directly onto an input pin raises a direction conflict. Correct firmware sets output pins (e.g., PA7 driving a virtual LED) before writing HIGH/LOW, while keeping button pins (e.g., PB3) in input mode.',
    visualDiagram: {
      kind: 'mcu-bus-architecture',
      caption: 'Output push-pull stage vs. high-impedance input Schmitt trigger buffer.',
      highlights: ['Push-Pull Output', 'Input Buffer', 'Direction Register', 'Logic Transition'],
    },
    guidedExperiment: {
      title: 'Configure Output PA7 & Sample Input PB3',
      instructions: [
        'Open GPIO Studio, attach the virtual LED to PA7, switch PA7 to Output, and drive it HIGH.',
        'Switch PB3 to Input and trigger an external button transition.',
      ],
      linkedRoute: '/electronics-lab/gpio',
      linkedLabLabel: 'Open GPIO Studio',
      labBridge: { kind: 'electronics', labId: 'gpio' },
    },
    knowledgeCheck: {
      prompt: 'Why must a pin connected to an external push-button normally be configured as an INPUT rather than OUTPUT?',
      options: [
        { id: 'a', label: 'Driving an OUTPUT against an external voltage rail can cause a short-circuit bus contention fault.' },
        { id: 'b', label: 'Input pins consume 10 A of continuous current.' },
        { id: 'c', label: 'Output mode disables VCC on the PCB.' },
      ],
      correctOptionId: 'a',
      explanation: 'Output drivers actively force voltage; external switches should only feed high-impedance inputs.',
    },
    summary: 'Matching pin direction to attached loads prevents contention and yields clean logic edges.',
    nextStep: 'Proceed to Course D2 for UART, SPI, I2C, and USB.',
    keyTerminology: [
      { term: 'Contention', definition: 'Two active drivers attempting to force opposite logic levels on the same wire.' },
      { term: 'Pull-Up / Pull-Down', definition: 'Weak resistor biasing an unconnected input to a known idle logic level.' },
    ],
  },
  {
    id: 'lesson-d3-uart',
    courseId: 'course-d2-buses-usb',
    pathId: 'path-d-electronics',
    title: 'Asynchronous UART Framing, Baud Matching & Parity',
    difficulty: 'intermediate',
    estimatedMinutes: 13,
    prerequisites: ['lesson-d2-gpio-io'],
    concept: 'UART transmits bytes least-significant-bit first wrapped in a LOW Start bit and HIGH Stop bit.',
    technicalExplanation:
      'Because UART sends no shared clock wire, both TX and RX must share the same baud rate (e.g., 115200 bps), data width (8 bits), parity (N/E/O), and stop bits (1/2). Mismatched baud rates sample mid-bit transitions at wrong intervals, causing framing errors.',
    visualDiagram: {
      kind: 'spi-cpol-cpha',
      caption: '8N1 UART frame timeline showing Idle HIGH, Start LOW, D0..D7 LSB-first, and Stop HIGH.',
      highlights: ['Idle HIGH', 'Start Bit (0)', 'LSB-First Data Bits', 'Stop Bit (1) & Framing Check'],
    },
    guidedExperiment: {
      title: 'Trigger & Resolve a UART Baud Mismatch',
      instructions: [
        'Open UART Lab and intentionally set TX=115200 and RX=9600 to observe framing errors.',
        'Re-align RX to 115200 bps and verify clean ASCII decoding.',
      ],
      linkedRoute: '/electronics-lab/uart',
      linkedLabLabel: 'Launch UART Lab',
      labBridge: { kind: 'electronics', labId: 'uart' },
    },
    knowledgeCheck: {
      prompt: 'What causes a UART framing error?',
      options: [
        { id: 'a', label: 'The receiver expects a HIGH stop bit at the end of a frame, but reads LOW due to mismatched baud or timing.' },
        { id: 'b', label: 'I2C address 0x00 is reserved.' },
        { id: 'c', label: 'Two SPI devices share SCLK.' },
      ],
      correctOptionId: 'a',
      explanation: 'A framing error occurs whenever the stop bit boundary does not sample at logic HIGH.',
    },
    summary: 'Clockless serial requires synchronized baud, word length, parity, and stop intervals.',
    nextStep: 'Continue to Lesson D4 for clocked SPI and I2C buses.',
    keyTerminology: [
      { term: 'Baud Rate', definition: 'Symbol rate in transitions per second (e.g., 9600 or 115200 bps).' },
      { term: '8N1', definition: '8 data bits, No parity, 1 stop bit — the standard embedded UART console framing.' },
    ],
  },
  {
    id: 'lesson-d4-spi-i2c',
    courseId: 'course-d2-buses-usb',
    pathId: 'path-d-electronics',
    title: 'Clocked Synchronous Buses: SPI Modes 0-3 & I2C ACK/NACK',
    difficulty: 'intermediate',
    estimatedMinutes: 14,
    prerequisites: ['lesson-d3-uart'],
    concept: 'SPI trades extra CS pins for high full-duplex speed; I2C trades speed for 2-wire addressing.',
    technicalExplanation:
      'SPI shifts bytes simultaneously out on MOSI and in on MISO across Modes 0-3 defined by clock polarity (CPOL) and edge phase (CPHA). I2C uses just SDA and SCL with open-drain pull-ups, starting each frame with a 7-bit address + R/W bit acknowledged (ACK) by a matching slave.',
    visualDiagram: {
      kind: 'spi-cpol-cpha',
      caption: 'SPI CPOL/CPHA sampling edges alongside I2C START, 7-bit Address, R/W, and 9th-clock ACK.',
      highlights: ['SPI Mode 0..3', 'MOSI / MISO Duplex', 'I2C START / STOP', '7-Bit Addr + ACK/NACK'],
    },
    guidedExperiment: {
      title: 'Switch SPI Modes & Scan the Virtual I2C Bus',
      instructions: [
        'Run an SPI Mode 3 transfer in SPI Lab and inspect clock polarity.',
        'Scan the I2C bus in I2C Lab and observe NACK vs ACK behavior across attached addresses.',
      ],
      linkedRoute: '/electronics-lab/i2c',
      linkedLabLabel: 'Launch I2C Lab',
      labBridge: { kind: 'electronics', labId: 'i2c' },
    },
    knowledgeCheck: {
      prompt: 'When an I2C master sends an address with no matching slave connected, what occurs on the 9th clock cycle?',
      options: [
        { id: 'a', label: 'SDA stays pulled HIGH (NACK) because no slave pulls it LOW.' },
        { id: 'b', label: 'The slave switches to 115200 baud UART.' },
        { id: 'c', label: 'Chip Select drops automatically.' },
      ],
      correctOptionId: 'a',
      explanation: 'On open-drain I2C, unacknowledged addresses leave SDA at passive pull-up HIGH (NACK).',
    },
    summary: 'SPI and I2C underpin displays, flash chips, and sensors across nearly every embedded board.',
    nextStep: 'Continue to Lesson D5 to explore USB enumeration and Logic Analysis.',
    keyTerminology: [
      { term: 'Full Duplex', definition: 'Simultaneous bidirectional transmission over dedicated MOSI and MISO lines.' },
      { term: '7-Bit Addressing', definition: 'I2C address space reserving 0x08..0x77 for peripheral slaves.' },
    ],
  },
  {
    id: 'lesson-d5-usb-logic',
    courseId: 'course-d2-buses-usb',
    pathId: 'path-d-electronics',
    title: 'USB Enumeration Descriptors & Multi-Channel Logic Decoding',
    difficulty: 'intermediate',
    estimatedMinutes: 13,
    prerequisites: ['lesson-d4-spi-i2c'],
    concept: 'USB relies on structured host enumeration; Logic Analyzers reconstruct protocol meaning from digital traces.',
    technicalExplanation:
      'Every USB device transitions DETACHED -> ATTACHED -> RESET -> GET_DEVICE_DESC -> SET_ADDRESS -> GET_CONFIG_DESC -> CONFIGURED before normal endpoint transfers occur. Similarly, capturing UART/SPI/I2C waveforms inside the shared Logic Analyzer turns timing edges into decoded protocol bytes.',
    visualDiagram: {
      kind: 'spi-cpol-cpha',
      caption: 'USB state transitions paired with multi-channel edge decoding.',
      highlights: ['EP0 Control Enumeration', 'VID/PID & Class Descriptors', 'Edge Triggers', 'Protocol Decoder'],
    },
    guidedExperiment: {
      title: 'Step USB Enumeration & Decode a Bus Trace',
      instructions: [
        'Open USB Lab and step through enumeration to CONFIGURED.',
        'Open Logic Analyzer, capture a trace from SPI or I2C, and activate its matching protocol decoder.',
      ],
      linkedRoute: '/electronics-lab/logic-analyzer',
      linkedLabLabel: 'Launch Logic Analyzer',
      labBridge: { kind: 'electronics', labId: 'logic-analyzer' },
    },
    knowledgeCheck: {
      prompt: 'During USB enumeration, which stage assigns the device its unique 7-bit bus address?',
      options: [
        { id: 'a', label: 'SET_ADDRESS' },
        { id: 'b', label: 'IDLE_WAIT' },
        { id: 'c', label: 'NDEF_WRITE' },
      ],
      correctOptionId: 'a',
      explanation: 'After reset and reading the initial Device Descriptor at address 0, the host issues SET_ADDRESS.',
    },
    summary: 'Protocol visibility across USB and digital logic buses accelerates embedded debugging.',
    nextStep: 'Path D complete! Unlock or explore Path E (Linux Systems).',
    keyTerminology: [
      { term: 'VID / PID', definition: '16-bit Vendor and Product IDs identifying USB devices to OS drivers.' },
      { term: 'Protocol Decoder', definition: 'Software state machine converting sampled 0/1 edges into structured bytes/frames.' },
    ],
  },
  {
    id: 'lesson-e1-linux-vfs',
    courseId: 'course-e1-shell-vfs',
    pathId: 'path-e-linux',
    title: 'Linux Filesystem Hierarchy, Shell Navigation & Permissions',
    difficulty: 'foundation',
    estimatedMinutes: 22,
    prerequisites: ['lesson-a3-zero-vs-one'],
    concept: 'POSIX operating systems organize system configs, binaries, logs, and user files under one unified root tree (/).',
    technicalExplanation:
      'Understanding /etc (configuration files such as /etc/hostname), /var/log (system logs), /home/user (workspace), and /mnt/flipper-vfs (shared device storage) allows engineers to audit environments quickly using commands like pwd, ls, cd, mkdir, cat, grep, and chmod.',
    visualDiagram: {
      kind: 'linux-process-tree',
      caption: 'Virtual POSIX root tree connecting system directories and mounted Flipper storage.',
      highlights: ['/etc/hostname', '/var/log/', '/home/user/', '/mnt/flipper-vfs'],
    },
    guidedExperiment: {
      title: 'Explore the Virtual POSIX Filesystem via Terminal',
      instructions: [
        'Open Network Lab -> Virtual Terminal on Flipper One Virtual OS.',
        'Inspect /etc/hostname, create a directory inside /home/user, and list permissions.',
      ],
      linkedRoute: '/network-lab',
      linkedLabLabel: 'Launch Virtual OS',
      labBridge: { kind: 'virtual-os' },
    },
    knowledgeCheck: {
      prompt: 'Which standard Linux directory stores system-wide host configuration files such as hostname?',
      options: [
        { id: 'a', label: '/etc' },
        { id: 'b', label: '/tmp/audio' },
        { id: 'c', label: '/dev/zero-only' },
      ],
      correctOptionId: 'a',
      explanation: '/etc holds host-specific static configuration files across Unix/Linux systems.',
    },
    summary: 'Clean POSIX path literacy unlocks reproducible troubleshooting and automation.',
    nextStep: 'Continue to Lesson E2 to inspect processes and daemons.',
    keyTerminology: [
      { term: 'CWD', definition: 'Current Working Directory resolved for relative shell paths.' },
      { term: 'Mount Point', definition: 'Directory path such as /mnt/flipper-vfs exposing an external storage volume.' },
    ],
  },
  {
    id: 'lesson-e2-linux-proc-svc',
    courseId: 'course-e2-proc-services',
    pathId: 'path-e-linux',
    title: 'Process Trees, CPU Diagnostics & Service Recovery',
    difficulty: 'intermediate',
    estimatedMinutes: 23,
    prerequisites: ['lesson-e1-linux-vfs'],
    concept: 'Processes consume CPU/memory per PID; system services manage background infrastructure reliably.',
    technicalExplanation:
      'Every executed app or daemon runs as a process descending from PID 1 (systemd-sim). When a buggy process saturates CPU or a required service like dns-resolver or syslog stops, administrators inspect ps/top telemetry, terminate runaway non-protected PIDs, and restart failed service units.',
    visualDiagram: {
      kind: 'linux-process-tree',
      caption: 'PID 1 init hierarchy supervising net-engine, WM, user apps, and service daemons.',
      highlights: ['PID 1 (Protected)', 'User Space PIDs', 'CPU % & RAM Telemetry', 'Service Start / Restart'],
    },
    guidedExperiment: {
      title: 'Inspect Processes & Service Status in Virtual OS',
      instructions: [
        'Open Process Manager and Service Manager inside Flipper One Virtual OS.',
        'Check active daemons (networking, dns-resolver, firewall, syslog).',
      ],
      linkedRoute: '/network-lab',
      linkedLabLabel: 'Launch Virtual OS',
      labBridge: { kind: 'virtual-os' },
    },
    knowledgeCheck: {
      prompt: 'Why should protected PID 1 / core init processes never be terminated arbitrarily?',
      options: [
        { id: 'a', label: 'PID 1 anchors system initialization, service supervision, and orphan process reaping.' },
        { id: 'b', label: 'PID 1 stores all CSS stylesheets.' },
        { id: 'c', label: 'Stopping PID 1 raises Wi-Fi transmit range.' },
      ],
      correctOptionId: 'a',
      explanation: 'Init/PID 1 is foundational to OS process supervision; terminating it halts system operation.',
    },
    summary: 'Separating healthy protected core daemons from runaway user tasks is core Linux sysadmin hygiene.',
    nextStep: 'Path E complete! Path F (Networking & Cybersecurity Foundations) is now unlocked.',
    keyTerminology: [
      { term: 'Daemon / Service', definition: 'Background server process managed by start/stop/restart lifecycle controls.' },
      { term: 'Protected System Process', definition: 'Core OS process guarded against accidental user kill signals.' },
    ],
  },
  {
    id: 'lesson-f1-ip-subnetting',
    courseId: 'course-f1-ip-routing',
    pathId: 'path-f-networking-cyber',
    title: 'IPv4 Addressing, CIDR Masks & Subnet Mismatches',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    prerequisites: ['lesson-e2-linux-proc-svc'],
    concept: 'Two hosts communicate directly over Layer 2 only when both belong to the same masked IP subnet.',
    technicalExplanation:
      'Applying a /24 mask (255.255.255.0) to 10.10.0.10 yields network 10.10.0.0. If a host is misconfigured as 10.99.0.10/24 on a 10.10.0.0/24 switch, local ARP/ICMP reachability fails until the interface IP and gateway align with the LAN prefix.',
    visualDiagram: {
      kind: 'tcpip-subnet-routing',
      caption: 'IPv4 network bits vs. host bits determining local switch delivery vs. router forwarding.',
      highlights: ['Network Prefix (/24)', 'Host Identifier', 'On-Link Switch Delivery', 'Gateway Mismatch'],
    },
    guidedExperiment: {
      title: 'Inspect Subnet Math in Virtual Network Studio',
      instructions: [
        'Open Network Lab -> Network Studio and inspect eth0 on Flipper One.',
        'Compare campus-lan against the fault-subnet scenario.',
      ],
      linkedRoute: '/network-lab',
      linkedLabLabel: 'Launch Network Studio',
      labBridge: { kind: 'virtual-os' },
    },
    knowledgeCheck: {
      prompt: 'If Host A is 10.10.0.10/24 and Server B is 10.20.0.20/24, how must Host A reach Server B?',
      options: [
        { id: 'a', label: 'Through a router/default gateway forwarding packets between 10.10.0.0/24 and 10.20.0.0/24.' },
        { id: 'b', label: 'Directly via Layer-2 switch flooding without a router.' },
        { id: 'c', label: 'By setting the subnet mask to /32.' },
      ],
      correctOptionId: 'a',
      explanation: 'Traffic across distinct IP subnets requires a Layer-3 router / gateway route.',
    },
    summary: 'CIDR prefix alignment is the foundation of reliable IP connectivity.',
    nextStep: 'Continue to Lesson F2 for routing tables and DNS.',
    keyTerminology: [
      { term: 'Default Gateway', definition: 'On-link router IP used when no more specific route matches a destination.' },
      { term: 'ARP', definition: 'Address Resolution Protocol resolving on-link IPv4 addresses to Ethernet MACs.' },
    ],
  },
  {
    id: 'lesson-f2-routing-dns',
    courseId: 'course-f1-ip-routing',
    pathId: 'path-f-networking-cyber',
    title: 'Routing Tables, Traceroute & DNS Name Resolution',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    prerequisites: ['lesson-f1-ip-subnetting'],
    concept: 'Routing moves packets hop-by-hop across subnets; DNS maps service names onto reachable IPs.',
    technicalExplanation:
      'When ping fails to a remote subnet like 10.20.0.1, checking the routing table exposes missing default or static routes. When IP ping succeeds but hostname ping fails, troubleshooting shifts to DNS resolver reachability and A/AAAA records.',
    visualDiagram: {
      kind: 'tcpip-subnet-routing',
      caption: 'Multi-hop path tracing (TTL hops) paired with UDP/53 DNS record lookup.',
      highlights: ['0.0.0.0/0 Default Route', 'Hop-by-Hop TTL Decrement', 'DNS A / AAAA Query'],
    },
    guidedExperiment: {
      title: 'Run Traceroute & DNS Queries in Network Studio',
      instructions: [
        'Inspect routes on node-flipper-one and run DNS lookups for fileserver.lab.local.',
      ],
      linkedRoute: '/network-lab',
      linkedLabLabel: 'Launch Network Studio',
      labBridge: { kind: 'virtual-os' },
    },
    knowledgeCheck: {
      prompt: 'If ping 10.10.0.20 succeeds cleanly, yet ping fileserver.lab.local fails with "could not resolve", what is faulty?',
      options: [
        { id: 'a', label: 'DNS name resolution (stopped dns-resolver daemon or missing DNS A record).' },
        { id: 'b', label: 'The physical Ethernet cable between switch and server.' },
        { id: 'c', label: 'Sub-GHz frequency deviation.' },
      ],
      correctOptionId: 'a',
      explanation: 'Working raw IP reachability rules out Layer-2/3 cable breakage and isolates name resolution.',
    },
    summary: 'Isolating IP routing from DNS resolution cuts network triage time in half.',
    nextStep: 'Continue to Lesson F3 for packet inspection and firewall rules.',
    keyTerminology: [
      { term: 'A Record', definition: 'DNS resource record mapping a hostname to an IPv4 address.' },
      { term: 'Traceroute', definition: 'Path discovery displaying each Layer-3 router hop along a destination route.' },
    ],
  },
  {
    id: 'lesson-f3-packets-firewall',
    courseId: 'course-f2-defense-packets',
    pathId: 'path-f-networking-cyber',
    title: 'Packet Inspection & Defensive Firewall Rule Auditing',
    difficulty: 'advanced',
    estimatedMinutes: 25,
    prerequisites: ['lesson-f2-routing-dns'],
    concept: 'Packet captures reveal exactly where traffic is forwarded or dropped by firewall policies.',
    technicalExplanation:
      'When an inbound deny rule matches source CIDR and protocol (e.g., ICMP deny on a file server), packets reach the destination interface and are explicitly dropped with firewall policy feedback. Auditing packet logs alongside node firewall tables identifies misconfigured blocks while maintaining least-privilege boundaries.',
    visualDiagram: {
      kind: 'tcpip-subnet-routing',
      caption: 'Inbound firewall evaluation deciding ALLOW vs. DENY before local socket delivery.',
      highlights: ['Layer-3/4 Tuple Match', 'Rule Evaluation Order', 'Packet Status: delivered vs. dropped'],
    },
    guidedExperiment: {
      title: 'Inspect Dropped vs. Delivered Packets',
      instructions: [
        'Send a probe in Network Studio and inspect source, destination, protocol, and status in Packet Analyzer.',
      ],
      linkedRoute: '/network-lab',
      linkedLabLabel: 'Launch Packet Analyzer',
      labBridge: { kind: 'virtual-os' },
    },
    knowledgeCheck: {
      prompt: 'Which defensive principle applies when configuring firewall rules on a critical file server?',
      options: [
        { id: 'a', label: 'Least privilege: explicitly allow required protocols/subnets and deny unexpected inbound traffic.' },
        { id: 'b', label: 'Permit all protocols from 0.0.0.0/0 blindly so no errors appear.' },
        { id: 'c', label: 'Disable syslog so drops are never recorded.' },
      ],
      correctOptionId: 'a',
      explanation: 'Default-deny combined with specific narrow allow rules minimizes attack surface while supporting diagnostics.',
    },
    summary: 'Inspecting packets alongside firewall rules completes the full stack from RF/pins to defended networks.',
    nextStep: 'All 6 Learning Paths mapped — tackle Scenarios, Missions, and Final Assessments!',
    keyTerminology: [
      { term: 'Packet Tuple', definition: 'Source IP, destination IP, protocol, and port/direction evaluated by filters.' },
      { term: 'Dropped vs. Routed', definition: 'Distinguishing intentional firewall policy rejection from missing network routes.' },
    ],
  },
];

export function getCourseById(courseId: string): Course | undefined {
  return ACADEMY_COURSES.find((c) => c.id === courseId);
}

export function getPathById(pathId: PathId): LearningPath | undefined {
  return LEARNING_PATHS.find((p) => p.id === pathId);
}

export function getLessonById(lessonId: string): AcademyLesson | undefined {
  return ACADEMY_LESSONS.find((l) => l.id === lessonId);
}

export function getLessonsForCourse(courseId: string): AcademyLesson[] {
  const course = getCourseById(courseId);
  if (!course) return [];
  return course.lessonIds
    .map((id) => getLessonById(id))
    .filter((l): l is AcademyLesson => Boolean(l));
}

export function getCoursesForPath(pathId: PathId): Course[] {
  return ACADEMY_COURSES.filter((c) => c.pathId === pathId).sort((a, b) => a.order - b.order);
}

export function getPathCompletionStats(pathId: PathId, completedLessonIds: ReadonlyArray<string>): {
  completed: number;
  total: number;
  percent: number;
} {
  const courses = getCoursesForPath(pathId);
  const allLessons = courses.flatMap((c) => c.lessonIds);
  const doneSet = new Set(completedLessonIds);
  const completed = allLessons.filter((id) => doneSet.has(id)).length;
  const total = allLessons.length;
  return {
    completed,
    total,
    percent: total === 0 ? 0 : Math.round((completed / total) * 100),
  };
}

export function isPathUnlocked(pathId: PathId, completedLessonIds: ReadonlyArray<string>): boolean {
  const path = getPathById(pathId);
  if (!path) return false;
  if (path.prerequisites.length === 0) return true;
  return path.prerequisites.every((reqPathId) => {
    const stats = getPathCompletionStats(reqPathId, completedLessonIds);
    return stats.total > 0 && stats.completed >= stats.total;
  });
}

export function getPathStatus(
  pathId: PathId,
  completedLessonIds: ReadonlyArray<string>,
  startedLessonIds: ReadonlyArray<string>,
): LearningItemStatus {
  if (!isPathUnlocked(pathId, completedLessonIds)) return 'locked';
  const stats = getPathCompletionStats(pathId, completedLessonIds);
  if (stats.total > 0 && stats.completed >= stats.total) return 'completed';
  const courses = getCoursesForPath(pathId);
  const lessonSet = new Set(courses.flatMap((c) => c.lessonIds));
  const startedSet = new Set([...startedLessonIds, ...completedLessonIds]);
  const hasAnyActivity = [...lessonSet].some((id) => startedSet.has(id));
  return hasAnyActivity ? 'in-progress' : 'not-started';
}

export function isCourseUnlocked(courseId: string, completedLessonIds: ReadonlyArray<string>): boolean {
  const course = getCourseById(courseId);
  if (!course) return false;
  if (!isPathUnlocked(course.pathId, completedLessonIds)) return false;
  if (course.prerequisites.length === 0) return true;
  const doneSet = new Set(completedLessonIds);
  return course.prerequisites.every((reqCourseId) => {
    const reqCourse = getCourseById(reqCourseId);
    if (!reqCourse) return true;
    return reqCourse.lessonIds.every((lid) => doneSet.has(lid));
  });
}

export function getCourseStatus(
  courseId: string,
  completedLessonIds: ReadonlyArray<string>,
  startedLessonIds: ReadonlyArray<string>,
): LearningItemStatus {
  const course = getCourseById(courseId);
  if (!course) return 'locked';
  if (!isCourseUnlocked(courseId, completedLessonIds)) return 'locked';
  const doneSet = new Set(completedLessonIds);
  const doneCount = course.lessonIds.filter((id) => doneSet.has(id)).length;
  if (doneCount >= course.lessonIds.length && course.lessonIds.length > 0) return 'completed';
  const startedSet = new Set([...startedLessonIds, ...completedLessonIds]);
  if (course.lessonIds.some((id) => startedSet.has(id))) return 'in-progress';
  return 'not-started';
}

export function isLessonUnlocked(lessonId: string, completedLessonIds: ReadonlyArray<string>): boolean {
  const lesson = getLessonById(lessonId);
  if (!lesson) return false;
  if (!isCourseUnlocked(lesson.courseId, completedLessonIds)) return false;
  if (lesson.prerequisites.length === 0) return true;
  const doneSet = new Set(completedLessonIds);
  return lesson.prerequisites.every((reqId) => doneSet.has(reqId));
}

export function getLessonStatus(
  lessonId: string,
  completedLessonIds: ReadonlyArray<string>,
  startedLessonIds: ReadonlyArray<string>,
): LearningItemStatus {
  if (completedLessonIds.includes(lessonId)) return 'completed';
  if (!isLessonUnlocked(lessonId, completedLessonIds)) return 'locked';
  if (startedLessonIds.includes(lessonId)) return 'in-progress';
  return 'available';
}

export function getMissingPrerequisitesForLesson(
  lessonId: string,
  completedLessonIds: ReadonlyArray<string>,
): string[] {
  const lesson = getLessonById(lessonId);
  if (!lesson) return [];
  const missing: string[] = [];
  const path = getPathById(lesson.pathId);
  if (path) {
    for (const reqPathId of path.prerequisites) {
      const stats = getPathCompletionStats(reqPathId, completedLessonIds);
      if (stats.completed < stats.total) {
        const reqPath = getPathById(reqPathId);
        if (reqPath) missing.push(`${reqPath.code}: ${reqPath.title}`);
      }
    }
  }
  const course = getCourseById(lesson.courseId);
  if (course) {
    for (const reqCourseId of course.prerequisites) {
      const reqCourse = getCourseById(reqCourseId);
      if (reqCourse && !reqCourse.lessonIds.every((id) => completedLessonIds.includes(id))) {
        missing.push(reqCourse.title);
      }
    }
  }
  for (const reqLessonId of lesson.prerequisites) {
    if (!completedLessonIds.includes(reqLessonId)) {
      const reqLesson = getLessonById(reqLessonId);
      if (reqLesson) missing.push(reqLesson.title);
    }
  }
  return Array.from(new Set(missing));
}
