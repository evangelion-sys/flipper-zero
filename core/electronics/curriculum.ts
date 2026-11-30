import type {
  ElectronicsChallengeDefinition,
  ElectronicsFundamentalsSection,
  ElectronicsLabId,
} from '@/core/electronics/types';

export const ELECTRONICS_FUNDAMENTALS: Record<ElectronicsLabId, ElectronicsFundamentalsSection[]> = {
  workbench: [
    {
      id: 'wb-current-loop',
      title: 'Closed Loops, Current Limiting & Polarity',
      summary:
        'Current flows only across a complete path from a higher potential (+V or GPIO HIGH) through a load to ground (GND). LEDs conduct in one direction (Anode + to Cathode -) and require a series resistor to avoid excessive current.',
      keyTerms: [
        { term: 'Forward Bias (Vf)', definition: 'LED conducts when Anode is positive relative to Cathode (~2.0 V educational drop).' },
        { term: 'Series Resistor', definition: 'Limits LED current via I ≈ (Vsupply - Vf) / R (e.g., (3.3 - 2.0) / 220 Ω ≈ 5.9 mA).' },
        { term: 'Short vs Open Circuit', definition: 'Open circuit = broken loop (0 mA); Short circuit = 0 Ω direct +V to GND path.' },
      ],
    },
    {
      id: 'wb-switches-logic',
      title: 'Switches, Pull-Ups & Combinational Logic Gates',
      summary:
        'Push buttons close a path momentarily while SPST switches latch state. Digital logic gates (AND, OR, NAND, XOR) evaluate binary inputs to drive downstream components.',
      keyTerms: [
        { term: 'AND vs NAND', definition: 'AND outputs HIGH only when A=1 and B=1; NAND outputs the inverted boolean state.' },
        { term: 'Decoupling Capacitor', definition: 'Bridges +V and GND locally to smooth supply transients in real circuits.' },
      ],
    },
  ],
  gpio: [
    {
      id: 'gpio-directions',
      title: 'Digital Output vs Input Modes & Pin Protection',
      summary:
        'Microcontroller GPIO pins switch between Output (actively driving 3.3V HIGH or 0V LOW) and Input (high-impedance sensing of external switches/buttons). Power and debug pins stay hardware-locked.',
      keyTerms: [
        { term: 'Output Mode', definition: 'Software drives the pin transistor HIGH (3.3V) or LOW (0V) to light LEDs or toggle signals.' },
        { term: 'Input Mode', definition: 'Reads external logic state safely; writing digital levels to an Input pin raises a safety error.' },
        { term: 'Verified vs Conceptual Pinout', definition: 'Only documented reference pin assignments are labeled verified; provisional devices remain conceptual.' },
      ],
    },
  ],
  uart: [
    {
      id: 'uart-framing',
      title: 'Asynchronous Serial Framing (Start, Data, Parity, Stop)',
      summary:
        'UART uses no shared clock wire. Both endpoints agree in advance on baud rate, data width, optional parity, and stop bits. Every byte begins with a HIGH-to-LOW Start bit and ends with Stop bit(s) HIGH.',
      keyTerms: [
        { term: 'Baud Rate', definition: 'Symbol transitions per second (e.g., 115200 bps ≈ 8.68 µs per bit).' },
        { term: 'Framing Error', definition: 'Triggered when the receiver fails to sample a valid HIGH stop bit due to baud or format mismatch.' },
        { term: 'Even / Odd Parity', definition: 'Single error-detection bit ensuring total 1-bits in data+parity match even or odd count.' },
      ],
    },
  ],
  spi: [
    {
      id: 'spi-modes',
      title: 'Synchronous Full-Duplex SPI & CPOL/CPHA Modes 0–3',
      summary:
        'SPI transfers bits simultaneously on MOSI and MISO synchronized to SCLK while Chip Select (CS) is asserted active-LOW. Clock Polarity (CPOL) sets idle level; Clock Phase (CPHA) selects sampling edge.',
      keyTerms: [
        { term: 'CPOL (0 or 1)', definition: 'Idle clock polarity: 0 = SCLK idles LOW; 1 = SCLK idles HIGH.' },
        { term: 'CPHA (0 or 1)', definition: '0 = sample on first clock edge; 1 = shift on first edge, sample on second edge.' },
        { term: 'Full-Duplex', definition: 'Master transmits on MOSI at the exact clock cycles the peripheral replies on MISO.' },
      ],
    },
  ],
  i2c: [
    {
      id: 'i2c-bus',
      title: 'Open-Drain Two-Wire I²C (SDA / SCL), START, STOP & ACK',
      summary:
        'I²C shares SDA (data) and SCL (clock) across multiple devices using 7-bit addresses. Transactions begin when SDA drops while SCL is HIGH (START) and end when SDA rises while SCL is HIGH (STOP).',
      keyTerms: [
        { term: 'ACK vs NACK', definition: 'After every 8 bits, receiver pulls SDA LOW (0) for ACK or leaves it HIGH (1) for NACK.' },
        { term: 'Reserved Addresses', definition: 'Addresses 0x00–0x07 and 0x78–0x7F are reserved by the I²C standard.' },
        { term: 'Clock Stretching', definition: 'Conceptual feature where a slow slave holds SCL LOW temporarily to pause the master.' },
      ],
    },
  ],
  usb: [
    {
      id: 'usb-enum',
      title: 'USB Enumeration & Hierarchical Descriptors',
      summary:
        'When a USB device attaches, the Host orchestrates control transfers on Endpoint 0 to reset the link, assign an address, and parse Device, Configuration, Interface, and Endpoint descriptors.',
      keyTerms: [
        { term: 'Device & Config Descriptors', definition: 'Declare USB version, VID/PID, device class, power budget, and number of interfaces.' },
        { term: 'Endpoints (Control/Bulk/Interrupt)', definition: 'Unidirectional communication pipes (except bidirectional EP0) typed by latency/bandwidth.' },
        { term: 'Isolated HID Model', definition: 'Describes report byte layouts safely in memory without injecting OS keystrokes.' },
      ],
    },
  ],
  'logic-analyzer': [
    {
      id: 'la-sampling',
      title: 'Digital Edge Capture, Time Scale & Protocol Decoding',
      summary:
        'A Logic Analyzer samples digital lines (HIGH/LOW) at discrete intervals, detects rising/falling edges, and runs stateful protocol decoders (UART, SPI, I²C) directly over the captured waveforms.',
      keyTerms: [
        { term: 'Rising / Falling Edge', definition: '0→1 transition (rising) vs 1→0 transition (falling) triggering bus decoding.' },
        { term: 'Bounded Capture Buffer', definition: 'Stores up to 2,048 samples per channel cleanly to prevent unbounded browser memory growth.' },
      ],
    },
  ],
};

export const ELECTRONICS_CHALLENGES: readonly ElectronicsChallengeDefinition[] = [
  // 1. Workbench (3)
  {
    id: 'wb-ch-button-led',
    labId: 'workbench',
    title: 'Light an LED Using a Virtual Push Button',
    difficulty: 'beginner',
    learningObjective: 'Verify closed-loop conduction through a momentary push button and series resistor.',
    instructions: [
      'Load the "button-led" starter circuit (or wire Power -> Push Button -> Resistor -> LED -> GND).',
      'Press the push button (BTN1) so the LED lights up with no short-circuit error.',
    ],
    expectedOutcome: 'Evaluation shows ledLitCount >= 1 with a pressed push-button component active.',
    solutionExplanation:
      'Pressing BTN1 closes the conductive bridge from +V through the 220 Ω current-limiting resistor and LED to GND.',
    validate: (state) => {
      const evaluation = state.evaluation as { ledLitCount?: number; shortDetected?: boolean } | undefined;
      const comps = (state.components as Array<{ type: string; pressed?: boolean }> | undefined) ?? [];
      const anyPressed = comps.some((c) => c.type === 'push-button' && c.pressed === true);
      if ((evaluation?.ledLitCount ?? 0) >= 1 && anyPressed && !evaluation?.shortDetected) {
        return { passed: true, feedback: 'Verified: Push button closed the loop and lit the current-limited LED.' };
      }
      return { passed: false, feedback: 'Ensure a push-button is pressed and completes a valid LED + resistor circuit.' };
    },
  },
  {
    id: 'wb-ch-logic-and',
    labId: 'workbench',
    title: 'Satisfy 2-Input AND Gate Truth Condition',
    difficulty: 'intermediate',
    learningObjective: 'Drive both A and B inputs of an AND logic gate HIGH to light the output LED.',
    instructions: [
      'Load the "logic-gate" starter circuit.',
      'Ensure both Input A Button is pressed and Input B Switch is closed so Y = 1.',
    ],
    expectedOutcome: 'Logic gate output is HIGH and output LED is active.',
    solutionExplanation:
      'An AND gate outputs HIGH only when both input A and input B reach logic HIGH.',
    validate: (state) => {
      const evaluation = state.evaluation as {
        ledLitCount?: number;
        componentStates?: Record<string, { active?: boolean; level?: string }>;
      } | undefined;
      const comps = (state.components as Array<{ id: string; type: string; gateKind?: string }> | undefined) ?? [];
      const gate = comps.find((c) => c.type === 'logic-gate');
      const gateActive = gate ? evaluation?.componentStates?.[gate.id]?.level === 'HIGH' : false;
      if (gateActive && (evaluation?.ledLitCount ?? 0) >= 1) {
        return { passed: true, feedback: 'Verified: Logic gate inputs satisfied and output LED energized.' };
      }
      return { passed: false, feedback: 'Activate both inputs on the logic gate so its output drives the LED HIGH.' };
    },
  },
  {
    id: 'wb-ch-gpio-led',
    labId: 'workbench',
    title: 'Drive a Workbench LED from Virtual GPIO PA7',
    difficulty: 'advanced',
    learningObjective: 'Bridge a microcontroller VirtualGPIO output pin into an external breadboard load.',
    instructions: [
      'Load the "gpio-led" starter circuit.',
      'Set VirtualGPIO pin PA7 to OUTPUT and drive it HIGH.',
    ],
    expectedOutcome: 'PA7 driver active HIGH and LED lit without warnings.',
    solutionExplanation:
      'Configuring PA7 as OUTPUT and writing HIGH connects the 3.3V logic driver to the external LED + 220 Ω loop.',
    validate: (state) => {
      const evaluation = state.evaluation as { ledLitCount?: number } | undefined;
      const comps = (state.components as Array<{ gpioPinId?: string }> | undefined) ?? [];
      const hasGpioDriver = comps.some((c) => c.gpioPinId === 'PA7');
      if (hasGpioDriver && (evaluation?.ledLitCount ?? 0) >= 1) {
        return { passed: true, feedback: 'Verified: VirtualGPIO PA7 output drives the workbench LED cleanly.' };
      }
      return { passed: false, feedback: 'Load the gpio-led preset and drive PA7 HIGH.' };
    },
  },

  // 2. GPIO Studio (3)
  {
    id: 'gpio-ch-output-high',
    labId: 'gpio',
    title: 'Configure PB2 as Output & Drive HIGH',
    difficulty: 'beginner',
    learningObjective: 'Reconfigure an input pin to output mode and assert 3.3V digital HIGH.',
    instructions: [
      'Select pin PB2 in GPIO Studio.',
      'Change mode to "output" and set level to "HIGH".',
    ],
    expectedOutcome: 'VirtualGPIO pin PB2 shows mode="output" and level="HIGH".',
    solutionExplanation:
      'GPIO pins default safely to input mode; changing PB2 to output enables driving external virtual LEDs.',
    validate: (_state, ctx) => {
      const pins = ctx?.gpioPins as Record<string, { mode: string; level: string }> | undefined;
      if (pins?.PB2?.mode === 'output' && pins?.PB2?.level === 'HIGH') {
        return { passed: true, feedback: 'Verified: VirtualGPIO PB2 configured as OUTPUT and driven HIGH.' };
      }
      return { passed: false, feedback: 'Set PB2 mode to output and drive it HIGH in VirtualGPIO.' };
    },
  },
  {
    id: 'gpio-ch-ext-button',
    labId: 'gpio',
    title: 'Simulate External Button Input on PB3',
    difficulty: 'intermediate',
    learningObjective: 'Read an external momentary input signal safely on an input-configured GPIO pin.',
    instructions: [
      'Select pin PB3 (keep mode as "input").',
      'Activate "Simulate External Button HIGH" on PB3.',
    ],
    expectedOutcome: 'PB3 mode="input", externalButtonHigh=true, and pin level reads HIGH.',
    solutionExplanation:
      'Input pins sense voltage applied externally by pull-up/button circuits rather than driving the bus themselves.',
    validate: (state, ctx) => {
      const pins = ctx?.gpioPins as Record<string, { mode: string; level: string }> | undefined;
      if (pins?.PB3?.mode === 'input' && pins?.PB3?.level === 'HIGH' && Number(state.externalInputsSimulated ?? 0) >= 1) {
        return { passed: true, feedback: 'Verified: External button input sampled HIGH on input pin PB3.' };
      }
      return { passed: false, feedback: 'Ensure PB3 is in input mode and trigger an external HIGH button simulation.' };
    },
  },
  {
    id: 'gpio-ch-virtual-led',
    labId: 'gpio',
    title: 'Connect & Blink Virtual LED on PA7',
    difficulty: 'advanced',
    learningObjective: 'Attach the virtual studio LED indicator to PA7 and record multiple transitions.',
    instructions: [
      'Attach the Virtual Studio LED to pin PA7.',
      'Toggle PA7 HIGH and record at least 2 transitions.',
    ],
    expectedOutcome: 'ledPinId="PA7", PA7 level="HIGH", and pin transitionCount >= 2.',
    solutionExplanation:
      'Monitoring transition counts alongside output state verifies edge activity fed to the Logic Analyzer.',
    validate: (state, ctx) => {
      const pins = ctx?.gpioPins as Record<string, { mode: string; level: string; toggleCount: number }> | undefined;
      if (
        state.ledPinId === 'PA7' &&
        pins?.PA7?.mode === 'output' &&
        pins?.PA7?.level === 'HIGH' &&
        Number(state.transitionsRecorded ?? 0) >= 2
      ) {
        return { passed: true, feedback: 'Verified: Virtual LED attached to PA7 with >= 2 output transitions.' };
      }
      return { passed: false, feedback: 'Attach LED to PA7, toggle at least twice, and leave PA7 HIGH.' };
    },
  },

  // 3. UART (3)
  {
    id: 'uart-ch-valid-frame',
    labId: 'uart',
    title: 'Transmit Clean 115200 8N1 UART Frame',
    difficulty: 'beginner',
    learningObjective: 'Generate a matching TX/RX asynchronous frame with Start, 8 data bits, and 1 Stop bit.',
    instructions: [
      'Set both TX and RX baud rates to 115200 bps, 8 data bits, None parity, 1 stop bit.',
      'Transmit "FLIPPER" and verify zero framing/parity errors.',
    ],
    expectedOutcome: 'decodedText="FLIPPER", baudMismatch=false, framingErrorCount=0.',
    solutionExplanation:
      'Matching TX and RX clocks allow the receiver to sample every bit center accurately and detect the HIGH stop bit.',
    validate: (state) => {
      const txCfg = state.txConfig as { baudRate?: number; dataBits?: number; parity?: string; stopBits?: number } | undefined;
      if (
        txCfg?.baudRate === 115200 &&
        txCfg?.dataBits === 8 &&
        txCfg?.parity === 'none' &&
        state.rxDecodedText === 'FLIPPER' &&
        Number(state.framingErrorCount ?? 1) === 0
      ) {
        return { passed: true, feedback: 'Verified: Clean 115200 8N1 UART frame decoded ("FLIPPER").' };
      }
      return { passed: false, feedback: 'Configure matching 115200 8N1 settings and transmit "FLIPPER".' };
    },
  },
  {
    id: 'uart-ch-even-parity',
    labId: 'uart',
    title: 'Verify Even-Parity Bit Framing',
    difficulty: 'intermediate',
    learningObjective: 'Inspect the added parity slot on matching 8E1 serial communication.',
    instructions: [
      'Set both TX and RX Parity to "even".',
      'Transmit any message and inspect the PAR(E) bit slot in the Frame Inspector.',
    ],
    expectedOutcome: 'txConfig.parity="even", rxConfig.parity="even", parityErrorCount=0.',
    solutionExplanation:
      'Even parity appends a 0 or 1 so the total count of 1-bits across D0..D7 plus parity is always even.',
    validate: (state) => {
      const txCfg = state.txConfig as { parity?: string } | undefined;
      const rxCfg = state.rxConfig as { parity?: string } | undefined;
      if (
        txCfg?.parity === 'even' &&
        rxCfg?.parity === 'even' &&
        Number(state.transmitCount ?? 0) >= 1 &&
        Number(state.parityErrorCount ?? 1) === 0
      ) {
        return { passed: true, feedback: 'Verified: Matching 8E1 even-parity UART frame transmitted cleanly.' };
      }
      return { passed: false, feedback: 'Set both TX and RX parity to "even" and transmit a frame.' };
    },
  },
  {
    id: 'uart-ch-framing-error',
    labId: 'uart',
    title: 'Demonstrate a Baud-Mismatch Framing Error',
    difficulty: 'advanced',
    learningObjective: 'Observe why asynchronous receivers fail stop-bit validation when baud rates diverge.',
    instructions: [
      'Set TX Baud to 115200 bps and RX Baud to 9600 bps (or vice versa).',
      'Click "Transmit UART Frame" and verify framingErrorCount >= 1.',
    ],
    expectedOutcome: 'baudMismatch=true and framingErrorCount >= 1.',
    solutionExplanation:
      'Without a shared clock wire, mismatched baud rates cause cumulative sampling drift and stop-bit framing errors.',
    validate: (state) => {
      if (state.baudMismatch === true && Number(state.framingErrorCount ?? 0) >= 1) {
        return { passed: true, feedback: `Verified: Framing error triggered (${state.framingErrorCount} errors).` };
      }
      return { passed: false, feedback: 'Create a TX vs RX baud mismatch and transmit to observe framing errors.' };
    },
  },

  // 4. SPI (3)
  {
    id: 'spi-ch-mode0',
    labId: 'spi',
    title: 'Execute SPI Mode 0 Burst (CPOL=0, CPHA=0)',
    difficulty: 'beginner',
    learningObjective: 'Verify rising-edge sampling with idle-LOW SCLK and active-LOW CS.',
    instructions: [
      'Select SPI Mode 0 (CPOL=0, CPHA=0).',
      'Send hex payload "9F 01" and inspect MOSI/MISO.',
    ],
    expectedOutcome: 'mode=0, mosiBytes=[0x9F, 0x01], transferCount >= 1.',
    solutionExplanation:
      'Mode 0 idles SCLK LOW, drops CS LOW before the first bit, and samples data on rising SCLK edges.',
    validate: (state) => {
      const mosi = (state.mosiBytes as number[] | undefined) ?? [];
      if (state.mode === 0 && mosi[0] === 0x9f && mosi[1] === 0x01 && Number(state.transferCount ?? 0) >= 1) {
        return { passed: true, feedback: 'Verified: SPI Mode 0 transfer 0x9F 0x01 generated cleanly.' };
      }
      return { passed: false, feedback: 'Set SPI Mode 0 and transfer hex payload "9F 01".' };
    },
  },
  {
    id: 'spi-ch-mode3',
    labId: 'spi',
    title: 'Identify Idle-HIGH SPI Mode 3 Timing',
    difficulty: 'intermediate',
    learningObjective: 'Contrast Mode 3 (CPOL=1, CPHA=1) idle-HIGH clock against Mode 0.',
    instructions: [
      'Switch SPI Mode to 3 (CPOL=1, CPHA=1).',
      'Run a transfer and select any clock cycle in the Cycle Inspector.',
    ],
    expectedOutcome: 'mode=3, cpol=1, cpha=1, selectedCycleIndex !== null.',
    solutionExplanation:
      'In Mode 3, SCLK idles HIGH, shifts data on the falling edge, and samples on the rising edge.',
    validate: (state) => {
      if (state.mode === 3 && state.selectedCycleIndex !== null && Number(state.transferCount ?? 0) >= 1) {
        return { passed: true, feedback: 'Verified: SPI Mode 3 transfer executed and clock cycle inspected.' };
      }
      return { passed: false, feedback: 'Select Mode 3, run a transfer, and click a clock cycle to inspect it.' };
    },
  },
  {
    id: 'spi-ch-highspeed',
    labId: 'spi',
    title: 'Transfer 3-Byte Frame at 4 MHz Simulated Clock',
    difficulty: 'advanced',
    learningObjective: 'Configure higher simulated SPI clock rates and multi-byte full-duplex bursts.',
    instructions: [
      'Set Simulated Clock to 4000 kHz (4 MHz).',
      'Send a 3-byte hex payload (e.g., "AA 55 F0").',
    ],
    expectedOutcome: 'clockKhz=4000 and mosiBytes.length === 3.',
    solutionExplanation:
      'A 3-byte SPI transfer clocks exactly 24 SCLK edges while CS stays asserted continuously.',
    validate: (state) => {
      const mosi = (state.mosiBytes as number[] | undefined) ?? [];
      if (state.clockKhz === 4000 && mosi.length === 3 && Number(state.transferCount ?? 0) >= 1) {
        return { passed: true, feedback: 'Verified: 24-cycle (3-byte) 4 MHz SPI burst completed.' };
      }
      return { passed: false, feedback: 'Set clock to 4000 kHz and transmit exactly 3 hex bytes.' };
    },
  },

  // 5. I2C (3)
  {
    id: 'i2c-ch-scan-ack',
    labId: 'i2c',
    title: 'Scan Registry & Complete ACK Read on 0x48',
    difficulty: 'beginner',
    learningObjective: 'Scan virtual I²C devices and read temperature register 0x00 with Slave ACK.',
    instructions: [
      'Click "Scan Virtual I²C Bus" to discover registered addresses.',
      'Select address 0x48 (Virtual Thermal Sensor), register 0x00, and run READ.',
    ],
    expectedOutcome: 'lastResult.addressHex="0x48", operation="read", acknowledged=true.',
    solutionExplanation:
      'The virtual thermal sensor at 0x48 pulls SDA LOW during the 9th clock cycle to ACK its address.',
    validate: (state) => {
      const res = state.lastResult as { addressHex?: string; operation?: string; acknowledged?: boolean } | null;
      if (state.scanPerformed === true && res?.addressHex === '0x48' && res?.operation === 'read' && res?.acknowledged === true) {
        return { passed: true, feedback: 'Verified: Bus scanned and 0x48 register READ completed with ACK.' };
      }
      return { passed: false, feedback: 'Scan the virtual I²C bus and execute an ACKed READ on 0x48.' };
    },
  },
  {
    id: 'i2c-ch-nack',
    labId: 'i2c',
    title: 'Observe Missing-Device NACK Transaction',
    difficulty: 'intermediate',
    learningObjective: 'Understand how I²C masters detect absent peripherals via SDA remaining HIGH (NACK).',
    instructions: [
      'Target an unassigned valid 7-bit address (e.g., 0x29).',
      'Execute a transaction and confirm acknowledged=false (NACK) followed by STOP.',
    ],
    expectedOutcome: 'lastResult.acknowledged === false.',
    solutionExplanation:
      'Because no virtual peripheral owns that 7-bit address, the open-drain pull-up keeps SDA HIGH during bit 9 (NACK).',
    validate: (state) => {
      const res = state.lastResult as { acknowledged?: boolean } | null;
      if (res && res.acknowledged === false && Number(state.transactionCount ?? 0) >= 1) {
        return { passed: true, feedback: 'Verified: Missing-peripheral NACK and recovery STOP observed.' };
      }
      return { passed: false, feedback: 'Execute a transaction against an unassigned address (like 0x29) to observe NACK.' };
    },
  },
  {
    id: 'i2c-ch-write-eeprom',
    labId: 'i2c',
    title: 'Write Synthetic Byte to Virtual EEPROM (0x50)',
    difficulty: 'advanced',
    learningObjective: 'Perform a schema-validated register write on the synthetic 0x50 peripheral.',
    instructions: [
      'Ensure 0x50 (Synthetic EEPROM) is attached on the virtual bus.',
      'Write value "0xAA" to register 0x00 and confirm ACK.',
    ],
    expectedOutcome: 'lastResult.addressHex="0x50", operation="write", dataHex="0xAA", acknowledged=true.',
    solutionExplanation:
      'An I²C register write sends START -> 0x50+W (ACK) -> Register Pointer 0x00 (ACK) -> Data 0xAA (ACK) -> STOP.',
    validate: (state) => {
      const res = state.lastResult as {
        addressHex?: string;
        operation?: string;
        dataHex?: string;
        acknowledged?: boolean;
      } | null;
      if (
        res?.addressHex === '0x50' &&
        res?.operation === 'write' &&
        res?.dataHex === '0xAA' &&
        res?.acknowledged === true
      ) {
        return { passed: true, feedback: 'Verified: Synthetic EEPROM 0x50 reg 0x00 updated to 0xAA with ACK.' };
      }
      return { passed: false, feedback: 'Write "0xAA" to register 0x00 on virtual EEPROM 0x50.' };
    },
  },

  // 6. USB Architecture (3)
  {
    id: 'usb-ch-enumerate-cdc',
    labId: 'usb',
    title: 'Enumerate Virtual CDC-ACM Serial Device',
    difficulty: 'beginner',
    learningObjective: 'Step through full USB host enumeration to the CONFIGURED state.',
    instructions: [
      'Select "Virtual USB CDC-ACM Serial Bridge" (0xCAFE:0x4001).',
      'Run "Simulate Full Enumeration" until stage reaches CONFIGURED.',
    ],
    expectedOutcome: 'selectedDeviceId="usb-cdc-serial" and enumerationStage="CONFIGURED".',
    solutionExplanation:
      'Enumeration reads Device and Config descriptors on EP0 before activating Class 0x02 / 0x0A interfaces.',
    validate: (state) => {
      if (state.selectedDeviceId === 'usb-cdc-serial' && state.enumerationStage === 'CONFIGURED') {
        return { passed: true, feedback: 'Verified: CDC-ACM virtual device enumerated to CONFIGURED state.' };
      }
      return { passed: false, feedback: 'Select usb-cdc-serial and complete enumeration to CONFIGURED.' };
    },
  },
  {
    id: 'usb-ch-hid-report',
    labId: 'usb',
    title: 'Inspect Isolated HID Keyboard Descriptor & Report',
    difficulty: 'intermediate',
    learningObjective: 'Decode 8-byte HID boot keyboard input reports strictly in browser memory.',
    instructions: [
      'Select "Isolated HID Keyboard Lab Model" (0xFEED:0x0007) and enumerate it.',
      'Generate a synthetic HID report with Shift modifier enabled and Key "A" (0x04).',
    ],
    expectedOutcome: 'lastHidReport.modifierHex="0x02" and keycodeHex="0x04".',
    solutionExplanation:
      'Byte 0 encodes modifier flags (0x02 = Left Shift) and Byte 2 carries the HID keyboard usage ID (0x04 = A).',
    validate: (state) => {
      const rep = state.lastHidReport as { modifierHex?: string; keycodeHex?: string } | null;
      if (
        state.selectedDeviceId === 'usb-hid-isolated' &&
        rep?.modifierHex === '0x02' &&
        rep?.keycodeHex === '0x04'
      ) {
        return { passed: true, feedback: 'Verified: Isolated HID report [02 00 04 00...] inspected safely.' };
      }
      return { passed: false, feedback: 'Select usb-hid-isolated and build a synthetic Shift + Key "A" report.' };
    },
  },
  {
    id: 'usb-ch-compare-msc',
    labId: 'usb',
    title: 'Verify Bulk Endpoints on Mass Storage Class (0x08)',
    difficulty: 'advanced',
    learningObjective: 'Distinguish Bulk IN/OUT data pipes from Interrupt HID endpoints.',
    instructions: [
      'Select "Synthetic USB Mass Storage Model" (0x1209:0x0001).',
      'Enumerate to CONFIGURED and inspect Interface 0 endpoints.',
    ],
    expectedOutcome: 'selectedDeviceId="usb-msc-concept", enumerationStage="CONFIGURED".',
    solutionExplanation:
      'USB Mass Storage Bulk-Only Transport (Class 0x08) pairs Bulk IN (0x83) and Bulk OUT (0x03) endpoints.',
    validate: (state) => {
      if (state.selectedDeviceId === 'usb-msc-concept' && state.enumerationStage === 'CONFIGURED') {
        return { passed: true, feedback: 'Verified: USB Class 0x08 Bulk-Only endpoints enumerated.' };
      }
      return { passed: false, feedback: 'Select usb-msc-concept and complete enumeration.' };
    },
  },

  // 7. Logic Analyzer (3)
  {
    id: 'la-ch-decode-uart',
    labId: 'logic-analyzer',
    title: 'Capture & Decode a UART Signal in the Logic Analyzer',
    difficulty: 'beginner',
    learningObjective: 'Feed live synthetic UART waveform data into the Logic Analyzer and decode ASCII bytes.',
    instructions: [
      'Start capture in the Logic Analyzer (or click "Capture Synthetic UART").',
      'Run the UART Protocol Decoder and confirm decoded items appear from real samples.',
    ],
    expectedOutcome: 'decoderProtocol="uart" and decodedItems.length >= 1 with status="ok".',
    solutionExplanation:
      'The Logic Analyzer scans CH0 for idle-HIGH to start-LOW edges and reconstructs each UART byte from bit-cell centers.',
    validate: (state) => {
      const items = (state.decodedItems as Array<{ protocol?: string; status?: string }> | undefined) ?? [];
      if (state.activeDecoder === 'uart' && items.some((i) => i.protocol === 'uart' && i.status === 'ok')) {
        return { passed: true, feedback: `Verified: Decoded ${items.length} UART byte(s) directly from captured samples.` };
      }
      return { passed: false, feedback: 'Capture a UART frame and run the UART protocol decoder.' };
    },
  },
  {
    id: 'la-ch-decode-spi',
    labId: 'logic-analyzer',
    title: 'Decode 4-Channel SPI Burst & Inspect Cursor Edge',
    difficulty: 'intermediate',
    learningObjective: 'Synchronize SCLK, MOSI, MISO, and CS channels and inspect an individual sample index.',
    instructions: [
      'Capture a synthetic SPI Mode 0 burst into CH0–CH3.',
      'Select decoder "spi" and move the Cursor Inspector past sample index 4.',
    ],
    expectedOutcome: 'activeDecoder="spi", decodedItems contains SPI bytes, cursorIndex >= 4.',
    solutionExplanation:
      'The SPI decoder aligns MOSI and MISO bit shifts against SCLK edges while CS remains asserted LOW.',
    validate: (state) => {
      const items = (state.decodedItems as Array<{ protocol?: string }> | undefined) ?? [];
      if (
        state.activeDecoder === 'spi' &&
        items.some((i) => i.protocol === 'spi') &&
        Number(state.cursorIndex ?? 0) >= 4
      ) {
        return { passed: true, feedback: 'Verified: 4-channel SPI decoded and cursor sample inspected.' };
      }
      return { passed: false, feedback: 'Capture an SPI burst, run SPI decoder, and set cursorIndex >= 4.' };
    },
  },
  {
    id: 'la-ch-decode-i2c',
    labId: 'logic-analyzer',
    title: 'Decode I²C START, Address ACK & STOP',
    difficulty: 'advanced',
    learningObjective: 'Detect START/STOP conditions and 7-bit address ACK from raw SDA/SCL traces.',
    instructions: [
      'Capture a synthetic I²C transaction into CH0 (SDA) and CH1 (SCL).',
      'Run the "i2c" decoder and verify START, ADDR (ACK), and STOP appear.',
    ],
    expectedOutcome: 'activeDecoder="i2c" with START, ADDR, and STOP decoded items.',
    solutionExplanation:
      'The I²C decoder watches for SDA transitions while SCL is HIGH (START/STOP) and clocks 9-bit ACK groups on SCL rising edges.',
    validate: (state) => {
      const items = (state.decodedItems as Array<{ protocol?: string; label?: string }> | undefined) ?? [];
      const hasStart = items.some((i) => i.label === 'START');
      const hasStop = items.some((i) => i.label === 'STOP');
      const hasAddr = items.some((i) => i.label?.startsWith('ADDR'));
      if (state.activeDecoder === 'i2c' && hasStart && hasAddr && hasStop) {
        return { passed: true, feedback: 'Verified: Complete I²C START -> ADDR -> STOP decoded from SDA/SCL.' };
      }
      return { passed: false, feedback: 'Capture an I²C transaction and run the I²C decoder.' };
    },
  },
];

export function getElectronicsFundamentals(labId: ElectronicsLabId): ElectronicsFundamentalsSection[] {
  return ELECTRONICS_FUNDAMENTALS[labId] ?? [];
}

export function getElectronicsChallenges(labId: ElectronicsLabId): ElectronicsChallengeDefinition[] {
  return ELECTRONICS_CHALLENGES.filter((c) => c.labId === labId);
}
