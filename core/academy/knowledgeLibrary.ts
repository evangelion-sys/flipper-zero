import type { KnowledgeArticle, KnowledgeCategory } from '@/core/academy/types';

export const KNOWLEDGE_CATEGORIES: readonly KnowledgeCategory[] = [
  'Hardware',
  'Electronics',
  'Embedded Systems',
  'Radio Frequency',
  'NFC and RFID',
  'Infrared',
  'Bluetooth',
  'USB',
  'Linux',
  'Networking',
  'Protocol Analysis',
  'Cybersecurity Fundamentals',
];

export const KNOWLEDGE_ARTICLES: readonly KnowledgeArticle[] = [
  {
    id: 'kb-hardware-mcu-architecture',
    title: 'Dual-Core MCU Architecture & Peripheral Buses',
    category: 'Hardware',
    difficulty: 'foundation',
    estimatedMinutes: 6,
    summary:
      'How microcontrollers organize ARM Cortex cores, AHB/APB peripheral bridges, SRAM, flash memory, and GPIO pin multiplexing inside portable embedded hardware.',
    sections: [
      {
        heading: 'Core vs. Peripheral Domains',
        body: 'In embedded platforms such as Flipper Zero (STM32WB55 reference), an application core coordinates displays, storage, and user input while a dedicated radio co-processor manages timing-sensitive Sub-2.4 GHz or BLE link frames over shared IPC SRAM.',
      },
      {
        heading: 'Clock Trees & Pin Multiplexing',
        body: 'Every GPIO pin can serve as plain digital I/O or connect internally to an alternate function such as UART TX, SPI MOSI, or I2C SDA. Clock gating disables unused peripherals to reduce battery current.',
      },
    ],
    glossary: [
      { term: 'GPIO Multiplexing', definition: 'Internal silicon routing matrix assigning alternate peripheral signals to physical pins.' },
      { term: 'APB / AHB Bus', definition: 'On-chip AMBA buses connecting the CPU core to high-speed memory and lower-speed peripheral registers.' },
    ],
    relatedLessonIds: ['lesson-a1-mcu', 'lesson-a2-peripherals'],
    relatedLabRoutes: [
      { label: 'Flipper Zero Profile', href: '/devices/zero' },
      { label: 'GPIO Studio', href: '/electronics-lab/gpio' },
    ],
    references: [
      {
        title: 'STMicroelectronics STM32WB55RG Product Reference',
        url: 'https://www.st.com/en/microcontrollers-microprocessors/stm32wb55rg.html',
      },
    ],
  },
  {
    id: 'kb-electronics-current-limiting',
    title: 'Ohm’s Law, Current Limiting & Pull-Up Resistors',
    category: 'Electronics',
    difficulty: 'foundation',
    estimatedMinutes: 5,
    summary:
      'Practical DC rules for protecting LEDs and GPIO drivers using series resistors, plus why open-drain buses require pull-up resistors.',
    sections: [
      {
        heading: 'LED Forward Voltage and Series Resistance',
        body: 'An LED behaves as a nonlinear diode with a typical forward drop Vf (~2.0 V for red/amber, ~2.8 V for emerald/blue). Without a series resistor R = (Vs - Vf) / I, current rises rapidly above safe 20 mA MCU pin limits.',
      },
      {
        heading: 'Floating Inputs vs. Pull-Ups',
        body: 'An un-biased CMOS input acts like an antenna picking up ambient electric fields. Enabling an internal or external pull-up resistor defines a clean HIGH default until a switch or open-drain driver pulls the line LOW.',
      },
    ],
    glossary: [
      { term: 'Forward Voltage (Vf)', definition: 'Voltage drop across a conducting diode/LED at nominal forward current.' },
      { term: 'Open-Drain', definition: 'Output stage that only pulls a line LOW or leaves it high-impedance, relying on a pull-up for HIGH.' },
    ],
    relatedLessonIds: ['lesson-d1-ohms-gpio', 'lesson-d2-gpio-io'],
    relatedLabRoutes: [
      { label: 'Electronics Workbench', href: '/electronics-lab/workbench' },
      { label: 'GPIO Studio', href: '/electronics-lab/gpio' },
    ],
    references: [
      {
        title: 'Flipper Lab Electronics Workbench Reference',
        url: 'https://en.wikipedia.org/wiki/Ohm%27s_law',
      },
    ],
  },
  {
    id: 'kb-embedded-uart-spi-i2c',
    title: 'Embedded Serial Buses: UART vs. SPI vs. I2C',
    category: 'Embedded Systems',
    difficulty: 'intermediate',
    estimatedMinutes: 8,
    summary:
      'Architectural trade-offs across asynchronous UART links, full-duplex clocked SPI transfers, and addressed multi-slave I2C two-wire buses.',
    sections: [
      {
        heading: 'Asynchronous vs. Synchronous Timing',
        body: 'UART omits a shared clock wire and requires both endpoints to agree on baud rate, data bits, parity, and stop bits within ~2-3% tolerance. SPI and I2C transmit an explicit clock line (SCLK/SCL), making them immune to baud-rate drift.',
      },
      {
        heading: 'Addressing and Duplexing',
        body: 'SPI uses separate MOSI/MISO data lines plus per-device Chip Select (CS) pins for simultaneous bidirectional shifts. I2C multiplexes address and data onto a single open-drain SDA wire with explicit 9th-clock ACK/NACK feedback.',
      },
    ],
    glossary: [
      { term: 'CPOL / CPHA', definition: 'SPI clock idle polarity (0/1) and sampling edge phase (first or second transition).' },
      { term: 'ACK / NACK', definition: 'I2C 9th-bit handshake where pulling SDA LOW acknowledges byte reception.' },
    ],
    relatedLessonIds: ['lesson-d3-uart', 'lesson-d4-spi-i2c'],
    relatedLabRoutes: [
      { label: 'UART Lab', href: '/electronics-lab/uart' },
      { label: 'SPI Lab', href: '/electronics-lab/spi' },
      { label: 'I2C Lab', href: '/electronics-lab/i2c' },
    ],
    references: [
      {
        title: 'NXP I2C-Bus Specification and User Manual (UM10204)',
        url: 'https://www.nxp.com/docs/en/user-guide/UM10204.pdf',
      },
    ],
  },
  {
    id: 'kb-rf-subghz-modulation',
    title: 'Sub-GHz Modulation: ASK/OOK, 2-FSK & ISM Bands',
    category: 'Radio Frequency',
    difficulty: 'intermediate',
    estimatedMinutes: 7,
    summary:
      'How low-power telemetry radios encode binary symbols onto 315, 433.92, and 868 MHz ISM carriers using amplitude or frequency keying.',
    sections: [
      {
        heading: 'ASK / OOK Envelope Modulation',
        body: 'On-Off Keying switches carrier amplitude between full power (binary 1) and silence (binary 0). Simple envelope detectors can decode OOK cheaply, though narrowband amplitude noise degrades SNR directly.',
      },
      {
        heading: '2-FSK Frequency Deviation',
        body: 'Binary Frequency-Shift Keying shifts carrier frequency around f0 +/- f_dev for 1s and 0s while maintaining constant envelope amplitude, improving resilience to impulsive amplitude interference.',
      },
    ],
    glossary: [
      { term: 'ISM Band', definition: 'License-exempt Industrial, Scientific, and Medical RF spectrum subject to regional power/duty rules.' },
      { term: 'SNR (dB)', definition: 'Signal-to-Noise Ratio comparing desired signal power against noise floor power.' },
    ],
    relatedLessonIds: ['lesson-b1-rf-spectrum', 'lesson-b2-modulation'],
    relatedLabRoutes: [
      { label: 'Sub-GHz Signal Lab', href: '/protocol-lab/subghz' },
    ],
    references: [
      {
        title: 'Texas Instruments CC1101 Low-Power Sub-1 GHz RF Transceiver Datasheet',
        url: 'https://www.ti.com/lit/ds/symlink/cc1101.pdf',
      },
    ],
  },
  {
    id: 'kb-nfc-rfid-inductive',
    title: '13.56 MHz NFC vs. 125 kHz LF RFID Mechanics',
    category: 'NFC and RFID',
    difficulty: 'foundation',
    estimatedMinutes: 7,
    summary:
      'Inductive near-field coupling, subcarrier load modulation, ISO 14443A UIDs, NDEF payloads, and why unauthenticated static IDs differ from cryptographic tags.',
    sections: [
      {
        heading: 'Inductive Powering & Load Modulation',
        body: 'Passive tags contain no battery; the reader coil induces AC voltage across the tag LC tank circuit. Tags communicate backward by varying coil impedance (load modulation), creating sidebands around the 13.56 MHz or 125 kHz carrier.',
      },
      {
        heading: 'Memory Structure & Security',
        body: 'Legacy 125 kHz formats such as EM4100 broadcast a fixed read-only identifier without challenge-response cryptography. Modern NFC smartcards can combine structured NDEF records with AES mutual authentication.',
      },
    ],
    glossary: [
      { term: 'NDEF', definition: 'NFC Data Exchange Format encapsulating typed records (URI, Text, MIME) in structured tag memory.' },
      { term: 'UID / ATQA / SAK', definition: 'ISO/IEC 14443 Type A anti-collision and capability selection header bytes.' },
    ],
    relatedLessonIds: ['lesson-c1-nfc-ndef', 'lesson-c2-rfid-125'],
    relatedLabRoutes: [
      { label: 'NFC Lab', href: '/protocol-lab/nfc' },
      { label: '125 kHz RFID Lab', href: '/protocol-lab/rfid' },
    ],
    references: [
      {
        title: 'NFC Forum Technical Specifications Overview',
        url: 'https://nfc-forum.org/build/specifications',
      },
    ],
  },
  {
    id: 'kb-infrared-optical-framing',
    title: 'Infrared Carrier Modulation (38 kHz) & Pulse Framing',
    category: 'Infrared',
    difficulty: 'foundation',
    estimatedMinutes: 5,
    summary:
      'Why consumer IR receivers filter signals around 38 kHz optical bursts and how NEC, RC-5, and SIRC encode address/command bytes.',
    sections: [
      {
        heading: 'Carrier Modulation Rejects Ambient Sunlight',
        body: 'Steady infrared light from lamps or the sun would overwhelm a plain photodiode. Blinking the IR emitter at 36-40 kHz allows an integrated bandpass receiver to isolate deliberate pulse envelopes.',
      },
      {
        heading: 'NEC vs. Manchester RC-5',
        body: 'NEC uses pulse-distance encoding with a 9 ms header mark and 4.5 ms space. Philips RC-5 uses bi-phase Manchester transitions in the center of each bit slot plus a toggle bit distinguishing held keys from fresh presses.',
      },
    ],
    glossary: [
      { term: 'Manchester Encoding', definition: 'Self-clocking line code where each bit carries a guaranteed mid-bit transition.' },
      { term: 'Duty Cycle', definition: 'Ratio of IR LED ON-time to total carrier cycle period (commonly 25-33% to save battery).' },
    ],
    relatedLessonIds: ['lesson-c3-ir-1wire'],
    relatedLabRoutes: [{ label: 'Infrared Lab', href: '/protocol-lab/infrared' }],
    references: [
      {
        title: 'Vishay IR Receiver Application Notes (Data Formats)',
        url: 'https://www.vishay.com/docs/80071/dataform.pdf',
      },
    ],
  },
  {
    id: 'kb-ble-advertising-gatt',
    title: 'Bluetooth Low Energy Advertising & GATT Profiles',
    category: 'Bluetooth',
    difficulty: 'intermediate',
    estimatedMinutes: 7,
    summary:
      'Primary advertising channels (37, 38, 39), GATT services/characteristics, and CCCD notification subscriptions.',
    sections: [
      {
        heading: '3-Channel Advertising & Frequency Hopping',
        body: 'BLE broadcasters transmit beacons across channels 37 (2402 MHz), 38 (2426 MHz), and 39 (2480 MHz) spaced apart from busy Wi-Fi channels 1, 6, and 11 before transitioning to adaptive channel hopping after connection.',
      },
      {
        heading: 'GATT Services, Characteristics & CCCD',
        body: 'Connected BLE peripherals organize state into Services identified by UUIDs containing Characteristics with explicit Read, Write, or Notify permissions gated by the Client Characteristic Configuration Descriptor (CCCD 0x2902).',
      },
    ],
    glossary: [
      { term: 'GATT', definition: 'Generic Attribute Profile defining hierarchical Services and Characteristics over ATT.' },
      { term: 'CCCD', definition: 'Client Characteristic Configuration Descriptor enabling server-initiated Notifications or Indications.' },
    ],
    relatedLessonIds: ['lesson-c4-ble-gatt'],
    relatedLabRoutes: [{ label: 'Bluetooth LE Lab', href: '/protocol-lab/ble' }],
    references: [
      {
        title: 'Bluetooth SIG Core Specification',
        url: 'https://www.bluetooth.com/specifications/specs/core-specification/',
      },
    ],
  },
  {
    id: 'kb-usb-enumeration-descriptors',
    title: 'USB Host Enumeration, Endpoints & Descriptor Hierarchy',
    category: 'USB',
    difficulty: 'intermediate',
    estimatedMinutes: 7,
    summary:
      'Step-by-step host-driven USB 2.0 enumeration (RESET, GET_DESCRIPTOR, SET_ADDRESS, SET_CONFIGURATION) and HID input report framing.',
    sections: [
      {
        heading: 'Host-Centric Polling',
        body: 'Unlike peer-to-peer buses, USB never lets a peripheral push unscheduled data onto the bus. The host detects pull-up resistors on D+/D-, issues bus reset, assigns a unique 7-bit address over Control Endpoint 0, and polls Interrupt endpoints.',
      },
      {
        heading: 'Device, Configuration & Interface Descriptors',
        body: 'Descriptors tell the OS host how to bind drivers using Vendor ID (VID), Product ID (PID), bInterfaceClass (such as 0x03 for HID or 0x02 for CDC serial), and endpoint max packet sizes.',
      },
    ],
    glossary: [
      { term: 'Endpoint 0', definition: 'Mandatory bidirectional control pipe used by all USB devices during enumeration.' },
      { term: 'HID Report', definition: 'Structured byte packet describing input states (e.g., modifier mask + keycode usages).' },
    ],
    relatedLessonIds: ['lesson-d5-usb-logic'],
    relatedLabRoutes: [{ label: 'USB Architecture Lab', href: '/electronics-lab/usb' }],
    references: [
      {
        title: 'USB Implementers Forum Document Library',
        url: 'https://www.usb.org/documents',
      },
    ],
  },
  {
    id: 'kb-linux-vfs-processes-services',
    title: 'Linux Filesystem Hierarchy, Processes & Service Daemons',
    category: 'Linux',
    difficulty: 'foundation',
    estimatedMinutes: 7,
    summary:
      'Understanding POSIX directory conventions (/etc, /var, /home), PID trees, CPU/memory inspection, and systemd-style service lifecycles.',
    sections: [
      {
        heading: 'Standard Directory Roles',
        body: 'POSIX systems separate configuration (/etc), mutable logs and runtime state (/var/log), binaries (/usr/bin), and user home directories (/home/user). Mounting peripheral storage under /mnt keeps removable volumes isolated.',
      },
      {
        heading: 'Processes vs. Managed Services',
        body: 'Every running program receives a Process ID (PID) tracked by init (PID 1). Managed background daemons expose explicit start, stop, and restart lifecycles so dependent subsystems like DNS resolution and syslog recover cleanly after faults.',
      },
    ],
    glossary: [
      { term: 'PID / PPID', definition: 'Numeric Process Identifier and Parent Process Identifier linking the execution tree.' },
      { term: 'Permissions (chmod)', definition: 'Octal or symbolic read/write/execute bits governing owner, group, and other access.' },
    ],
    relatedLessonIds: ['lesson-e1-linux-vfs', 'lesson-e2-linux-proc-svc'],
    relatedLabRoutes: [{ label: 'Flipper One Virtual OS', href: '/network-lab' }],
    references: [
      {
        title: 'The Linux man-pages project',
        url: 'https://man7.org/linux/man-pages/',
      },
    ],
  },
  {
    id: 'kb-networking-ip-subnet-dns',
    title: 'IPv4 Subnets, Default Gateways, DNS & Routing Tables',
    category: 'Networking',
    difficulty: 'foundation',
    estimatedMinutes: 8,
    summary:
      'Evaluating CIDR masks, determining whether a destination is on-link or requires a default router, and resolving hostnames via A/AAAA records.',
    sections: [
      {
        heading: 'CIDR Prefix Matching & Gateways',
        body: 'Given 10.10.0.10/24, the network prefix is 10.10.0.0. Traffic to 10.10.0.20 goes directly across Layer-2 switching, while traffic to 10.20.0.1 must traverse the matching route or default gateway (0.0.0.0/0). A mismatched IP subnet or gateway breaks cross-LAN reachability even when physical links are UP.',
      },
      {
        heading: 'DNS Name Resolution',
        body: 'DNS maps memorable names such as fileserver.lab.local to IPv4 (A) or IPv6 (AAAA) addresses. When DNS resolution fails while direct IP ping succeeds, connectivity problems narrow down to resolver configuration or missing DNS zone records.',
      },
    ],
    glossary: [
      { term: 'CIDR', definition: 'Classless Inter-Domain Routing notation (e.g. /24) specifying network vs. host bits.' },
      { term: 'Default Route', definition: 'Catch-all route 0.0.0.0/0 forwarding non-local destinations to an upstream router.' },
    ],
    relatedLessonIds: ['lesson-f1-ip-subnetting', 'lesson-f2-routing-dns'],
    relatedLabRoutes: [{ label: 'Virtual Network Studio', href: '/network-lab' }],
    references: [
      {
        title: 'RFC 1918 — Address Allocation for Private Internets',
        url: 'https://datatracker.ietf.org/doc/html/rfc1918',
      },
      {
        title: 'RFC 1035 — Domain Names Implementation and Specification',
        url: 'https://datatracker.ietf.org/doc/html/rfc1035',
      },
    ],
  },
  {
    id: 'kb-protocol-analysis-logic-packets',
    title: 'Multi-Layer Protocol Analysis: Logic Traces & Packet Captures',
    category: 'Protocol Analysis',
    difficulty: 'intermediate',
    estimatedMinutes: 6,
    summary:
      'Translating physical/digital edge transitions on wires and Ethernet packet headers into deterministic protocol diagnostics.',
    sections: [
      {
        heading: 'Physical Timing Edges to Protocol Bytes',
        body: 'A logic analyzer captures raw high/low transitions over discrete time steps. Protocol decoders reconstruct UART start/stop frames, SPI clock-edge bits, or I2C START-address-ACK events directly from timing correlations.',
      },
      {
        heading: 'Layered Packet Triage',
        body: 'Network packet inspection distinguishes Layer-2 ARP/Ethernet delivery failures from Layer-3 TTL/route drops and stateful firewall policy blocks (DROP vs. ALLOW).',
      },
    ],
    glossary: [
      { term: 'Sampling Theorem', definition: 'Digital logic capture requires sampling reliably faster than the highest bus clock transition rate.' },
      { term: 'Stateful Filtering', definition: 'Evaluating source/destination CIDR, protocol, and rule order before permitting packet forwarding.' },
    ],
    relatedLessonIds: ['lesson-d5-usb-logic', 'lesson-f3-packets-firewall'],
    relatedLabRoutes: [
      { label: 'Logic Analyzer', href: '/electronics-lab/logic-analyzer' },
      { label: 'Network Lab', href: '/network-lab' },
    ],
    references: [
      {
        title: 'IETF RFC 791 — Internet Protocol',
        url: 'https://datatracker.ietf.org/doc/html/rfc791',
      },
    ],
  },
  {
    id: 'kb-cybersecurity-defensive-principles',
    title: 'Defensive Hardware & Network Security Fundamentals',
    category: 'Cybersecurity Fundamentals',
    difficulty: 'intermediate',
    estimatedMinutes: 7,
    summary:
      'Why rolling-code replay protection, challenge-response NFC auth, firmware debug locking, and least-privilege firewall rules eliminate trivial vulnerabilities.',
    sections: [
      {
        heading: 'Cryptographic Authentication vs. Static Identifiers',
        body: 'Fixed RF codes, plain 125 kHz IDs, and unauthenticated NDEF memory prove identity only by possession of a static bitstring. Modern access systems require rolling counters (KeeLoq/AES) or mutual cryptographic challenges.',
      },
      {
        heading: 'Defense-in-Depth on Embedded & Linux Hosts',
        body: 'Hardening combines physical SWD/JTAG debug locks, minimal exposed network services, strict default-deny inbound firewall policies, and continuous audit logging via syslog.',
      },
    ],
    glossary: [
      { term: 'Replay Attack', definition: 'Re-transmitting a previously observed valid frame against a receiver that lacks freshness counters.' },
      { term: 'Least Privilege', definition: 'Permitting only the minimal network ports, filesystem rights, and hardware debug interfaces required.' },
    ],
    relatedLessonIds: ['lesson-b3-rf-security', 'lesson-f3-packets-firewall'],
    relatedLabRoutes: [
      { label: 'Protocol Lab', href: '/protocol-lab' },
      { label: 'Network Lab', href: '/network-lab' },
    ],
    references: [
      {
        title: 'NIST Cybersecurity Framework Overview',
        url: 'https://www.nist.gov/cyberframework',
      },
    ],
  },
];

export function searchKnowledgeArticles(params: {
  query?: string;
  category?: KnowledgeCategory | 'all';
}): KnowledgeArticle[] {
  const q = (params.query ?? '').trim().toLowerCase();
  const cat = params.category ?? 'all';
  return KNOWLEDGE_ARTICLES.filter((article) => {
    if (cat !== 'all' && article.category !== cat) return false;
    if (!q) return true;
    const haystack = [
      article.title,
      article.summary,
      article.category,
      ...article.sections.map((s) => `${s.heading} ${s.body}`),
      ...article.glossary.map((g) => `${g.term} ${g.definition}`),
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}
