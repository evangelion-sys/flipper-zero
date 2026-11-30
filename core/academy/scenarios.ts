import type { ScenarioDefinition } from '@/core/academy/types';
import type { ElectronicsWorkbenchState } from '@/core/simulation/modules/electronics/ElectronicsWorkbenchModule';
import type { GpioStudioState } from '@/core/simulation/modules/electronics/GpioStudioModule';
import type { UartLabState } from '@/core/simulation/modules/electronics/UartLabModule';
import type { I2cLabState } from '@/core/simulation/modules/electronics/I2cLabModule';
import type { SubGhzLabState } from '@/core/simulation/modules/protocols/SubGhzLabModule';
import type { InfraredLabState } from '@/core/simulation/modules/protocols/InfraredLabModule';
import type { BleLabState } from '@/core/simulation/modules/protocols/BleLabModule';

export const ACADEMY_SCENARIOS: readonly ScenarioDefinition[] = [
  {
    id: 'scenario-1-embedded-device',
    title: 'Scenario 1 — Embedded Device Investigation',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    summary:
      'Power an indicator bench circuit safely, verify GPIO pin direction output, repair UART console framing, and discover a sensor on I²C.',
    safetyBoundary:
      'Runs sequentially on isolated VirtualGPIO, UART, I2C, and Electronics Workbench modules with zero host hardware access.',
    steps: [
      {
        id: 'sc1-step1-workbench',
        title: 'Step 1: Verify Bench Power & Current-Limited LED',
        description:
          'Load and energize a switch-controlled LED circuit on Electronics Workbench with zero electrical faults.',
        targetKind: 'simulation-module',
        moduleId: 'electronics-workbench',
        deviceId: 'flipper-zero',
        labType: 'workbench',
        hint: 'Load Starter 3 (switch-circuit) and close the SPST switch.',
        prepareStep: async ({ session }) => {
          if (!session) return;
          await session.reset();
          await session.triggerAction('load-starter', {
            presetId: 'switch-circuit',
          });
        },
        validateStep: ({ session }) => {
          const st = session?.getSnapshot().moduleState as
            | ElectronicsWorkbenchState
            | undefined;
          const ok = Boolean(st && st.evaluation.valid && st.evaluation.ledLitCount >= 1);
          return {
            passed: ok,
            feedback: ok
              ? 'Bench power and LED current verified cleanly.'
              : 'Close the SPST switch so the LED lights without faults.',
          };
        },
      },
      {
        id: 'sc1-step2-gpio',
        title: 'Step 2: Drive Status Pin PA7 HIGH',
        description:
          'Attach the Virtual Studio LED to PA7, configure PA7 as OUTPUT, and assert HIGH.',
        targetKind: 'simulation-module',
        moduleId: 'electronics-gpio',
        deviceId: 'flipper-zero',
        labType: 'gpio',
        hint: 'Attach LED to PA7, set PA7 mode to OUTPUT, then drive HIGH.',
        prepareStep: async ({ session }) => {
          if (!session) return;
          await session.reset();
        },
        validateStep: ({ session }) => {
          const st = session?.getSnapshot().moduleState as
            | GpioStudioState
            | undefined;
          const pin = session?.getPeripherals().gpio.readPin('PA7');
          const ok = Boolean(
            st?.ledPinId === 'PA7' && pin?.mode === 'output' && pin.level === 'HIGH',
          );
          return {
            passed: ok,
            feedback: ok
              ? 'GPIO PA7 output latch verified HIGH.'
              : 'Ensure Virtual LED is attached to PA7, mode is OUTPUT, and level is HIGH.',
          };
        },
      },
      {
        id: 'sc1-step3-uart',
        title: 'Step 3: Synchronize Serial Telemetry Console',
        description:
          'Fix mismatched UART RX baud rate (currently 9600 vs TX 115200) and transmit a clean frame.',
        targetKind: 'simulation-module',
        moduleId: 'electronics-uart',
        deviceId: 'flipper-zero',
        labType: 'uart',
        hint: 'Align RX Baud Rate to 115200 bps and click Transmit.',
        prepareStep: async ({ session }) => {
          if (!session) return;
          await session.reset();
          await session.triggerAction('configure', {
            txBaudRate: 115200,
            rxBaudRate: 9600,
            messageText: 'BOOT',
          });
        },
        validateStep: ({ session }) => {
          const st = session?.getSnapshot().moduleState as UartLabState | undefined;
          const ok = Boolean(
            st && !st.baudMismatch && st.framingErrorCount === 0 && st.transmitCount >= 1,
          );
          return {
            passed: ok,
            feedback: ok
              ? 'Serial debug console synchronized cleanly.'
              : 'Align RX baud rate to 115200 and transmit a clean frame.',
          };
        },
      },
      {
        id: 'sc1-step4-i2c',
        title: 'Step 4: Probe I²C Environmental Sensor',
        description:
          'Scan the virtual I²C bus and execute an ACKed read against an attached sensor peripheral.',
        targetKind: 'simulation-module',
        moduleId: 'electronics-i2c',
        deviceId: 'flipper-zero',
        labType: 'i2c',
        hint: 'Click Scan Bus, pick an attached slave (e.g. 0x48 or 0x76), and Execute Read.',
        prepareStep: async ({ session }) => {
          if (!session) return;
          await session.reset();
          await session.triggerAction('select-target', {
            address7Bit: 0x55,
          });
        },
        validateStep: ({ session }) => {
          const st = session?.getSnapshot().moduleState as I2cLabState | undefined;
          const ok = Boolean(
            st && st.scanPerformed && st.transactionCount >= 1 && st.lastResult?.acknowledged,
          );
          return {
            passed: ok,
            feedback: ok
              ? 'Sensor responded with valid I²C ACK!'
              : 'Scan the I²C bus and complete an ACKed transaction.',
          };
        },
      },
    ],
  },
  {
    id: 'scenario-2-comm-troubleshooting',
    title: 'Scenario 2 — Communication Troubleshooting',
    difficulty: 'intermediate',
    estimatedMinutes: 14,
    summary:
      'Analyze Sub-GHz modulation noise, compare Infrared pulse protocols, and connect/subscribe to a BLE GATT telemetry stream.',
    safetyBoundary:
      'All RF, optical, and Bluetooth frames are synthetically generated inside browser memory.',
    steps: [
      {
        id: 'sc2-step1-subghz',
        title: 'Step 1: Isolate Sub-GHz Carrier & Compare Modulation',
        description:
          'Configure Sub-GHz to 433.92 MHz 2-FSK with a comparison waveform enabled and generate capture.',
        targetKind: 'simulation-module',
        moduleId: 'protocol-subghz',
        deviceId: 'flipper-zero',
        labType: 'subghz',
        hint: 'Choose FSK_2 modulation, pick any comparison sample, and generate the signal.',
        prepareStep: async ({ session }) => {
          if (!session) return;
          await session.reset();
          await session.triggerAction('configure', {
            frequencyMhz: 433.92,
            modulation: 'ASK_OOK',
            compareSampleId: null,
          });
        },
        validateStep: ({ session }) => {
          const st = session?.getSnapshot().moduleState as
            | SubGhzLabState
            | undefined;
          const ok = Boolean(
            st && st.modulation === 'FSK_2' && st.compareSampleId && st.generationCount >= 1,
          );
          return {
            passed: ok,
            feedback: ok
              ? 'Sub-GHz 2-FSK comparison confirmed.'
              : 'Select FSK_2, enable a comparison sample, and synthesize the signal.',
          };
        },
      },
      {
        id: 'sc2-step2-ir',
        title: 'Step 2: Diagnose Infrared Framing Protocol',
        description:
          'Switch Infrared lab to RC5_EDU alongside a comparison trace and generate a frame.',
        targetKind: 'simulation-module',
        moduleId: 'protocol-infrared',
        deviceId: 'flipper-zero',
        labType: 'infrared',
        hint: 'Choose RC5_EDU, set comparison to NEC_EDU, and generate frame.',
        prepareStep: async ({ session }) => {
          if (!session) return;
          await session.reset();
        },
        validateStep: ({ session }) => {
          const st = session?.getSnapshot().moduleState as
            | InfraredLabState
            | undefined;
          const ok = Boolean(
            st && st.protocolId === 'RC5_EDU' && st.compareProtocolId && st.framesGenerated >= 1,
          );
          return {
            passed: ok,
            feedback: ok
              ? 'Infrared RC-5 vs comparison trace confirmed.'
              : 'Configure RC5_EDU with a comparison protocol and synthesize a frame.',
          };
        },
      },
      {
        id: 'sc2-step3-ble',
        title: 'Step 3: Establish BLE GATT Telemetry Notification',
        description:
          'Connect to a virtual BLE peripheral and subscribe to CCCD characteristic notifications.',
        targetKind: 'simulation-module',
        moduleId: 'protocol-ble',
        deviceId: 'flipper-zero',
        labType: 'ble',
        hint: 'Connect to peripheral and toggle CCCD Notifications ON.',
        prepareStep: async ({ session }) => {
          if (!session) return;
          await session.reset();
        },
        validateStep: ({ session }) => {
          const st = session?.getSnapshot().moduleState as BleLabState | undefined;
          const ok = Boolean(
            st &&
              st.connectionState === 'connected' &&
              st.notificationsEnabled &&
              st.notificationCount >= 1,
          );
          return {
            passed: ok,
            feedback: ok
              ? 'BLE GATT connection and live notifications verified.'
              : 'Connect to the peripheral and enable notifications.',
          };
        },
      },
    ],
  },
  {
    id: 'scenario-3-linux-diagnosis',
    title: 'Scenario 3 — Linux System Diagnosis',
    difficulty: 'intermediate',
    estimatedMinutes: 14,
    summary:
      'Audit host identity in POSIX paths, eliminate a runaway CPU worker (`stress-sim`), and bring stopped system daemons back online.',
    safetyBoundary:
      'Executes inside Flipper One Virtual OS using allowlisted POSIX shell commands and synthetic process lists.',
    steps: [
      {
        id: 'sc3-step1-inspect',
        title: 'Step 1: Audit /etc/hostname & Inspect System',
        description:
          'Read `/etc/hostname` using Virtual Terminal commands.',
        targetKind: 'virtual-os',
        deviceId: 'flipper-one',
        labType: 'virtual-os-desktop',
        hint: 'Run `cat /etc/hostname` in the Virtual Terminal.',
        prepareStep: ({ kernel }) => {
          kernel.resetAll();
          kernel.openApp('terminal');
          kernel.processes.startProcess({
            name: 'stress-sim',
            command: '/usr/local/bin/stress-sim --burst',
            user: 'user',
            cpuPercent: 84.2,
            memoryMb: 112,
          });
          kernel.services.controlService('syslog', 'stop');
          kernel.services.controlService('dns-resolver', 'stop');
          kernel.sampleTelemetry();
        },
        validateStep: ({ kernel }) => {
          const ok = kernel
            .getExecutedCommands()
            .some((c) => c.toLowerCase().includes('cat') && c.toLowerCase().includes('hostname'));
          return {
            passed: ok,
            feedback: ok
              ? 'Host configuration verified via `/etc/hostname`.'
              : 'Execute `cat /etc/hostname` in Virtual Terminal.',
          };
        },
      },
      {
        id: 'sc3-step2-cpu',
        title: 'Step 2: Terminate Runaway `stress-sim` Process',
        description:
          'Locate the high-CPU synthetic job `stress-sim` via `ps` or Process Manager and terminate it cleanly.',
        targetKind: 'virtual-os',
        deviceId: 'flipper-one',
        labType: 'virtual-os-desktop',
        hint: 'Run `ps`, find `stress-sim` PID, and stop it.',
        prepareStep: () => {
          // Preserve state from Step 1
        },
        validateStep: ({ kernel }) => {
          const ok = !kernel.processes.listProcesses().some((p) => p.name === 'stress-sim');
          return {
            passed: ok,
            feedback: ok
              ? 'Runaway CPU worker terminated safely.'
              : 'Stop `stress-sim` without terminating protected system daemons.',
          };
        },
      },
      {
        id: 'sc3-step3-services',
        title: 'Step 3: Recover Failed `syslog` & `dns-resolver` Daemons',
        description:
          'Restart both stopped background daemons (`syslog` and `dns-resolver`) so auditing and name resolution resume.',
        targetKind: 'virtual-os',
        deviceId: 'flipper-one',
        labType: 'virtual-os-desktop',
        hint: 'Start both `syslog` and `dns-resolver` via Service Manager or terminal `service <name> start`.',
        prepareStep: () => {
          // Preserve state from Step 2
        },
        validateStep: ({ kernel }) => {
          const ok =
            kernel.services.isServiceActive('syslog') &&
            kernel.services.isServiceActive('dns-resolver');
          return {
            passed: ok,
            feedback: ok
              ? 'All required Linux daemons recovered cleanly.'
              : 'Start both `syslog` and `dns-resolver`.',
          };
        },
      },
    ],
  },
  {
    id: 'scenario-4-network-troubleshooting',
    title: 'Scenario 4 — Network Troubleshooting',
    difficulty: 'advanced',
    estimatedMinutes: 16,
    summary:
      'Repair a layered campus LAN outage combining an IPv4 subnet mismatch, an inbound ICMP deny firewall rule, and DNS verification.',
    safetyBoundary:
      'Isolated browser topology simulator with synthetic Ethernet/IPv4/ICMP/DNS rules; zero physical network probing.',
    steps: [
      {
        id: 'sc4-step1-subnet',
        title: 'Step 1: Repair `eth0` IPv4 Subnet & Gateway',
        description:
          'Re-configure `node-flipper-one` `eth0` from `10.99.0.10/24` back onto `10.10.0.10/24` with gateway `10.10.0.1`.',
        targetKind: 'virtual-os',
        deviceId: 'flipper-one',
        labType: 'virtual-os-network',
        hint: 'Set eth0 IP `10.10.0.10/24` and gateway `10.10.0.1`.',
        prepareStep: ({ kernel }) => {
          kernel.resetAll();
          kernel.loadTopology('fault-subnet');
          kernel.network.addFirewallRule('node-server-files', {
            direction: 'inbound',
            action: 'deny',
            protocol: 'ICMP',
            srcCidr: '10.10.0.0/24',
            dstCidr: '0.0.0.0/0',
            enabled: true,
            note: 'Compound fault: blocks File Server ICMP until fixed',
          });
          kernel.network.clearPackets();
        },
        validateStep: ({ kernel }) => {
          const eth0 = kernel.network
            .getNode('node-flipper-one')
            ?.interfaces.find((i) => i.name === 'eth0');
          const ok = Boolean(
            eth0 &&
              eth0.up &&
              eth0.ipAddress.startsWith('10.10.0.') &&
              eth0.prefixLength === 24 &&
              eth0.gateway === '10.10.0.1',
          );
          return {
            passed: ok,
            feedback: ok
              ? 'IPv4 interface aligned onto 10.10.0.0/24.'
              : 'Set eth0 to 10.10.0.10/24 with gateway 10.10.0.1.',
          };
        },
      },
      {
        id: 'sc4-step2-firewall',
        title: 'Step 2: Resolve Blocking Inbound ICMP Rule on File Server',
        description:
          'Inspect `node-server-files` firewall table, disable/remove the blocking ICMP deny rule, and verify ping delivery to `10.10.0.20`.',
        targetKind: 'virtual-os',
        deviceId: 'flipper-one',
        labType: 'virtual-os-network',
        hint: 'Disable or remove the ICMP deny rule on File Server and ping `10.10.0.20`.',
        prepareStep: () => {
          // Preserve Step 1 edits
        },
        validateStep: ({ kernel }) => {
          const srv = kernel.network.getNode('node-server-files');
          const denyStillActive = Boolean(
            srv?.firewallRules.some(
              (r) => r.enabled && r.action === 'deny' && r.protocol === 'ICMP',
            ),
          );
          const pingDelivered = kernel.network
            .listPackets()
            .some(
              (p) =>
                p.protocol === 'ICMP' &&
                p.dstIp === '10.10.0.20' &&
                p.deliveryStatus === 'delivered',
            );
          const ok = !denyStillActive && pingDelivered;
          return {
            passed: ok,
            feedback: ok
              ? 'Firewall policy fixed and File Server ICMP reachability restored.'
              : 'Remove/disable the ICMP deny rule on File Server and run ping to 10.10.0.20.',
          };
        },
      },
      {
        id: 'sc4-step3-dns',
        title: 'Step 3: Verify DNS Hostname Lookup',
        description:
          'Confirm `fileserver.lab.local` resolves cleanly to `10.10.0.20` while `dns-resolver` is active.',
        targetKind: 'virtual-os',
        deviceId: 'flipper-one',
        labType: 'virtual-os-network',
        hint: 'Ensure `dns-resolver` service is active and run a DNS query for `fileserver.lab.local`.',
        prepareStep: () => {
          // Preserve Step 2 edits
        },
        validateStep: ({ kernel }) => {
          const ok =
            kernel.services.isServiceActive('dns-resolver') &&
            kernel.network.resolveDns('fileserver.lab.local', 'A').value === '10.10.0.20';
          return {
            passed: ok,
            feedback: ok
              ? 'Full-stack IP + Firewall + DNS recovery verified!'
              : 'Check dns-resolver service and resolve `fileserver.lab.local`.',
          };
        },
      },
    ],
  },
];

export function getScenarioById(id: string): ScenarioDefinition | undefined {
  return ACADEMY_SCENARIOS.find((s) => s.id === id);
}
