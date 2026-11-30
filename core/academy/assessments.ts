import type {
  AssessmentDefinition,
  AssessmentEvaluationResult,
  AssessmentQuestion,
  AssessmentResponseMap,
  PathId,
  QuestionEvaluationDetail,
} from '@/core/academy/types';

export const ACADEMY_ASSESSMENTS: readonly AssessmentDefinition[] = [
  {
    id: 'assess-path-a',
    pathId: 'path-a-foundations',
    title: 'Assessment A: Hardware & Embedded Systems Foundations',
    description: 'Verify understanding of MCU bus architecture, pin multiplexing, voltage envelopes, and platform roles.',
    estimatedMinutes: 8,
    passingScorePercent: 70,
    questions: [
      {
        id: 'qa-1',
        type: 'multiple-choice',
        prompt: 'Which mechanism allows an ARM Cortex MCU core to control GPIO pin voltage and SPI peripheral shifts?',
        points: 20,
        options: [
          { id: 'a', label: 'Memory-mapped registers exposed over internal AHB/APB buses' },
          { id: 'b', label: 'Direct execution of browser JavaScript timers inside Flash' },
          { id: 'c', label: 'Analog mains voltage relays across each header pin' },
        ],
        correctOptionId: 'a',
        explanation: 'MCU peripherals sit at fixed addresses on internal on-chip buses so load/store writes configure hardware directly.',
      },
      {
        id: 'qa-2',
        type: 'true-false',
        prompt: 'True or False: Volatile SRAM preserves firmware binaries and saved recordings cleanly after total power loss without flash memory.',
        points: 15,
        correctValue: false,
        explanation: 'SRAM loses its contents when power drops; non-volatile Flash or external storage retains firmware and persisted captures.',
      },
      {
        id: 'qa-3',
        type: 'multiple-select',
        prompt: 'Select ALL accurate statements comparing Flipper Zero and Flipper One capabilities:',
        points: 25,
        options: [
          { id: 'a', label: 'Flipper Zero excels at deterministic real-time Sub-GHz, IR, and 1-Wire timing.' },
          { id: 'b', label: 'Flipper One models a Linux SBC supporting multi-process daemons and virtual networking.' },
          { id: 'c', label: 'Both platforms bypass hardware safety envelopes inside real physical circuits.' },
        ],
        correctOptionIds: ['a', 'b'],
        explanation: 'Both devices serve complementary educational tiers while remaining isolated inside virtual capability envelopes.',
      },
      {
        id: 'qa-4',
        type: 'short-answer',
        prompt: 'In two to eight words, what nominal digital logic rail voltage do Flipper Zero GPIO pins operate at?',
        points: 20,
        expectedKeywordsAnyOf: ['3.3', '3.3v', '3v3'],
        sampleExpectedAnswer: '3.3 V logic rail',
        gradingMethodLabel: 'Deterministic keyword verification (3.3 V)',
        explanation: 'Flipper Zero STM32WB55 GPIO digital logic operates natively at a 3.3 V rail.',
      },
    ],
  },
  {
    id: 'assess-path-b',
    pathId: 'path-b-wireless',
    title: 'Assessment B: Wireless Communication Fundamentals',
    description: 'Assess Sub-GHz ISM bands, ASK/OOK vs 2-FSK modulation, SNR, and rolling-code replay protection.',
    estimatedMinutes: 8,
    passingScorePercent: 70,
    questions: [
      {
        id: 'qb-1',
        type: 'matching',
        prompt: 'Match each RF concept to its accurate technical behavior:',
        points: 30,
        pairs: [
          { id: 'p1', left: 'ASK / OOK', right: 'Turns carrier amplitude on and off for 1 and 0 symbols' },
          { id: 'p2', left: '2-FSK', right: 'Shifts carrier frequency around center f0 while keeping constant envelope' },
          { id: 'p3', left: 'Rolling Code', right: 'Binds each frame to an encrypted monotonically advancing counter' },
        ],
        explanation: 'ASK modulates amplitude, 2-FSK modulates frequency deviation, and rolling codes prevent replay.',
      },
      {
        id: 'qb-2',
        type: 'scenario',
        prompt: 'Scenario: You switch a Sub-GHz capture from 433.92 MHz ASK to 2-FSK. How does the spectrum analyzer display change?',
        points: 25,
        options: [
          { id: 'a', label: 'A single center amplitude peak splits into two symmetric mark/space frequency deviation peaks.' },
          { id: 'b', label: 'All RF spectral energy shifts down to 0 Hz DC.' },
          { id: 'c', label: 'Carrier modulation becomes optical 38 kHz bursts.' },
        ],
        correctOptionId: 'a',
        explanation: '2-FSK concentrates energy at f0 - f_dev and f0 + f_dev.',
      },
      {
        id: 'qb-3',
        type: 'true-false',
        prompt: 'True or False: Raising ambient RF noise lowers Signal-to-Noise Ratio (SNR) and increases bit error risk.',
        points: 20,
        correctValue: true,
        explanation: 'SNR = signal power - noise floor power (in dB); higher noise reduces usable SNR margin.',
      },
    ],
  },
  {
    id: 'assess-path-c',
    pathId: 'path-c-protocols',
    title: 'Assessment C: Identification & Communication Protocols',
    description: 'Cover NFC NDEF framing, 125 kHz RFID, Infrared carriers, 1-Wire CRC-8 ROMs, and BLE GATT.',
    estimatedMinutes: 10,
    passingScorePercent: 70,
    questions: [
      {
        id: 'qc-1',
        type: 'ordering',
        prompt: 'Order the ISO 14443A NFC tag activation and NDEF read steps sequentially:',
        points: 30,
        steps: [
          { id: 's1', label: 'Reader emits 13.56 MHz field and REQA/WUPA wake frame' },
          { id: 's2', label: 'Tag answers with ATQA and anti-collision UID' },
          { id: 's3', label: 'Reader selects tag and verifies SAK capability byte' },
          { id: 's4', label: 'Reader parses TLV NDEF records from user memory pages' },
        ],
        correctOrderIds: ['s1', 's2', 's3', 's4'],
        explanation: 'Field activation precedes ATQA/UID anti-collision, SAK selection, and high-level NDEF parsing.',
      },
      {
        id: 'qc-2',
        type: 'multiple-choice',
        prompt: 'Which BLE descriptor must a central write before receiving server-initiated Characteristic notifications?',
        points: 20,
        options: [
          { id: 'a', label: 'CCCD (0x2902)' },
          { id: 'b', label: 'UART Stop Bit' },
          { id: 'c', label: 'EM4100 Parity Nibbles' },
        ],
        correctOptionId: 'a',
        explanation: 'Writing notifications-enable to the CCCD instructs the BLE peripheral to push GATT Notify packets.',
      },
      {
        id: 'qc-3',
        type: 'short-answer',
        prompt: 'Which 8-bit error-detection byte validates the 64-bit ROM inside a 1-Wire / iButton key?',
        points: 20,
        expectedKeywordsAnyOf: ['crc-8', 'crc8', 'crc'],
        sampleExpectedAnswer: 'CRC-8',
        gradingMethodLabel: 'Deterministic keyword verification (CRC-8)',
        explanation: 'The final byte (MSB) of the 64-bit 1-Wire ROM holds a CRC-8 checksum over the family code and 48-bit serial.',
      },
    ],
  },
  {
    id: 'assess-path-d',
    pathId: 'path-d-electronics',
    title: 'Assessment D: Electronics & Embedded Interfaces',
    description: 'Test Ohm’s Law protection, GPIO directions, UART framing, SPI modes, I2C ACK/NACK, and USB enumeration.',
    estimatedMinutes: 10,
    passingScorePercent: 70,
    questions: [
      {
        id: 'qd-1',
        type: 'multiple-select',
        prompt: 'Select ALL protocols that carry an explicit synchronous clock line driven by the controller/master:',
        points: 25,
        options: [
          { id: 'uart', label: 'UART (TX/RX)' },
          { id: 'spi', label: 'SPI (SCLK/MOSI/MISO/CS)' },
          { id: 'i2c', label: 'I²C (SDA/SCL)' },
        ],
        correctOptionIds: ['spi', 'i2c'],
        explanation: 'SPI uses SCLK and I2C uses SCL; UART is asynchronous and relies on agreed baud timing.',
      },
      {
        id: 'qd-2',
        type: 'ordering',
        prompt: 'Order the USB 2.0 host enumeration sequence from plug-in to ready:',
        points: 30,
        steps: [
          { id: 'u1', label: 'DETACHED / ATTACHED pull-up detection' },
          { id: 'u2', label: 'RESET bus signaling and GET_DEVICE_DESC' },
          { id: 'u3', label: 'SET_ADDRESS assigning unique 7-bit address' },
          { id: 'u4', label: 'GET_CONFIG_DESC and CONFIGURED operational state' },
        ],
        correctOrderIds: ['u1', 'u2', 'u3', 'u4'],
        explanation: 'USB hosts reset attached peripherals, query descriptors at address 0, issue SET_ADDRESS, and select a configuration.',
      },
      {
        id: 'qd-3',
        type: 'scenario',
        prompt: 'Scenario: Your I²C write frame returns NACK right after the 7-bit address byte. What is the most direct diagnosis?',
        points: 25,
        options: [
          { id: 'a', label: 'No peripheral with that 7-bit address acknowledged the bus (wrong address or unattached/missing pull-up).' },
          { id: 'b', label: 'UART TX parity is set to Odd instead of Even.' },
          { id: 'c', label: 'The Sub-GHz antenna requires 868 MHz tuning.' },
        ],
        correctOptionId: 'a',
        explanation: 'An address-phase NACK means SDA remained pulled HIGH during the 9th clock cycle because no matching slave pulled it LOW.',
      },
    ],
  },
  {
    id: 'assess-path-e',
    pathId: 'path-e-linux',
    title: 'Assessment E: Linux & Computing Systems',
    description: 'Validate knowledge of POSIX paths, permissions, process telemetry, and system service management.',
    estimatedMinutes: 8,
    passingScorePercent: 70,
    questions: [
      {
        id: 'qe-1',
        type: 'matching',
        prompt: 'Match each Linux filesystem path to its primary role:',
        points: 30,
        pairs: [
          { id: 'l1', left: '/etc', right: 'Host system configuration files (e.g., hostname)' },
          { id: 'l2', left: '/var/log', right: 'Daemon and kernel diagnostic log files' },
          { id: 'l3', left: '/home/user', right: 'Unprivileged user workspace files and notes' },
        ],
        explanation: 'POSIX directories separate system config (/etc), mutable logs (/var/log), and user workspaces (/home/user).',
      },
      {
        id: 'qe-2',
        type: 'true-false',
        prompt: 'True or False: PID 1 (init/systemd-sim) is protected against arbitrary termination because it anchors the OS process hierarchy.',
        points: 20,
        correctValue: true,
        explanation: 'PID 1 manages service lifecycles and process reaping; kernels forbid ordinary termination signals on PID 1.',
      },
      {
        id: 'qe-3',
        type: 'short-answer',
        prompt: 'Name the command in our Virtual Shell that lists active running processes and their PIDs.',
        points: 20,
        expectedKeywordsAnyOf: ['ps', 'top'],
        sampleExpectedAnswer: 'ps',
        gradingMethodLabel: 'Deterministic keyword verification (`ps` or `top`)',
        explanation: '`ps` displays current snapshot PIDs, owners, CPU %, and memory usage.',
      },
    ],
  },
  {
    id: 'assess-path-f',
    pathId: 'path-f-networking-cyber',
    title: 'Assessment F: Networking & Cybersecurity Foundations',
    description: 'Evaluate CIDR subnet diagnostics, routing/DNS fault isolation, packet triage, and defensive firewall hygiene.',
    estimatedMinutes: 10,
    passingScorePercent: 70,
    questions: [
      {
        id: 'qf-1',
        type: 'scenario',
        prompt: 'Scenario: Host eth0 is set to 10.99.0.10/24 while the lab router is 10.10.0.1/24 and File Server is 10.10.0.20/24. Why does ping 10.10.0.20 fail?',
        points: 25,
        options: [
          { id: 'a', label: 'Subnet mismatch: 10.99.0.0/24 does not match the on-link 10.10.0.0/24 network or gateway.' },
          { id: 'b', label: 'DNS A records are missing for IPv4 numeric literals.' },
          { id: 'c', label: 'Ethernet interfaces cannot ping /24 addresses.' },
        ],
        correctOptionId: 'a',
        explanation: 'Direct IP communication ignores DNS; mismatched subnet/gateway addresses break local ARP and return routing.',
      },
      {
        id: 'qf-2',
        type: 'multiple-select',
        prompt: 'Select ALL valid steps when diagnosing why `ping fileserver.lab.local` fails while `ping 10.10.0.20` succeeds:',
        points: 25,
        options: [
          { id: 'a', label: 'Verify `dns-resolver` service status is active.' },
          { id: 'b', label: 'Verify the `A` record exists for `fileserver.lab.local` on the DNS server.' },
          { id: 'c', label: 'Disable all firewall allow rules and unplug the switch.' },
        ],
        correctOptionIds: ['a', 'b'],
        explanation: 'Working raw IP reachability isolates name resolution to the DNS daemon and zone records.',
      },
      {
        id: 'qf-3',
        type: 'true-false',
        prompt: 'True or False: Following least privilege in firewall rules means permitting only explicitly required protocols and subnets.',
        points: 20,
        correctValue: true,
        explanation: 'Least-privilege packet filtering limits blast radius by rejecting unnecessary inbound services.',
      },
    ],
  },
];

export function evaluateAssessmentQuestion(
  question: AssessmentQuestion,
  response: AssessmentResponseMap[string] | undefined,
): QuestionEvaluationDetail {
  let correct = false;

  if (question.type === 'multiple-choice' || question.type === 'scenario') {
    correct = typeof response === 'string' && response === question.correctOptionId;
  } else if (question.type === 'true-false') {
    correct = typeof response === 'boolean' && response === question.correctValue;
  } else if (question.type === 'multiple-select') {
    if (Array.isArray(response)) {
      const expected = [...question.correctOptionIds].sort();
      const actual = [...new Set(response)].sort();
      correct =
        expected.length === actual.length &&
        expected.every((val, i) => val === actual[i]);
    }
  } else if (question.type === 'matching') {
    if (response && typeof response === 'object' && !Array.isArray(response)) {
      const map = response as Record<string, string>;
      correct = question.pairs.every((pair) => map[pair.id] === pair.right);
    }
  } else if (question.type === 'ordering') {
    if (Array.isArray(response)) {
      correct =
        response.length === question.correctOrderIds.length &&
        question.correctOrderIds.every((id, i) => response[i] === id);
    }
  } else if (question.type === 'short-answer') {
    if (typeof response === 'string') {
      const normalized = response.trim().toLowerCase().replace(/\s+/g, ' ');
      if (normalized.length > 0) {
        const hasAny = question.expectedKeywordsAnyOf.some((kw) =>
          normalized.includes(kw.toLowerCase()),
        );
        const hasAll =
          !question.expectedKeywordsAllOf ||
          question.expectedKeywordsAllOf.every((kw) =>
            normalized.includes(kw.toLowerCase()),
          );
        correct = hasAny && hasAll;
      }
    }
  }

  return {
    questionId: question.id,
    correct,
    earnedPoints: correct ? question.points : 0,
    maxPoints: question.points,
    explanation: question.explanation,
  };
}

export function evaluateAssessment(
  assessment: AssessmentDefinition,
  responses: AssessmentResponseMap,
): AssessmentEvaluationResult {
  const details = assessment.questions.map((q) =>
    evaluateAssessmentQuestion(q, responses[q.id]),
  );
  const maxPoints = details.reduce((s, d) => s + d.maxPoints, 0);
  const earnedPoints = details.reduce((s, d) => s + d.earnedPoints, 0);
  const scorePercent = maxPoints === 0 ? 0 : Math.round((earnedPoints / maxPoints) * 100);

  return {
    assessmentId: assessment.id,
    scorePercent,
    passed: scorePercent >= assessment.passingScorePercent,
    earnedPoints,
    maxPoints,
    details,
  };
}

export function getAssessmentByPathId(pathId: PathId): AssessmentDefinition | undefined {
  return ACADEMY_ASSESSMENTS.find((a) => a.pathId === pathId);
}

export function getAssessmentById(id: string): AssessmentDefinition | undefined {
  return ACADEMY_ASSESSMENTS.find((a) => a.id === id);
}
