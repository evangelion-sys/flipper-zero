import type { AdvancedScenarioDefinition } from '@/core/scenarios/ScenarioTypes';
import { RECOVERY_CONF_PATH } from '@/core/faults/FaultLibrary';

export const MULTI_SYSTEM_SCENARIOS: readonly AdvancedScenarioDefinition[] = [
  {
    id: 'adv-scenario-a-embedded',
    code: 'A',
    title: 'Scenario A — Embedded Device Investigation',
    summary:
      'Diagnose and repair a malfunctioning embedded prototype coordinating Electronics Workbench, Flipper Zero GPIO Studio, UART Serial framing, and the 4-channel Logic Analyzer.',
    difficulty: 'Foundation',
    estimatedMinutes: 12,
    primaryDeviceId: 'flipper-zero',
    objectives: [
      'Repair floating PA7 pin mode in GPIO Studio so the attached virtual LED illuminates cleanly',
      'Verify circuit continuity and current flow on Electronics Workbench',
      'Resolve the 115200 vs 9600 bps UART framing mismatch and decode clean ASCII text',
      'Capture and decode the repaired UART frame inside the Logic Analyzer',
    ],
    requiredCapabilities: ['gpio'],
    requiredModules: [
      { moduleId: 'electronics-workbench', deviceId: 'flipper-zero', seed: 9011 },
      { moduleId: 'electronics-gpio', deviceId: 'flipper-zero', seed: 9012 },
      { moduleId: 'electronics-uart', deviceId: 'flipper-zero', seed: 9013 },
      { moduleId: 'electronics-logic-analyzer', deviceId: 'flipper-zero', seed: 9014 },
    ],
    usesVirtualOS: false,
    initialFaultIds: ['fault-gpio-wrong-mode', 'fault-uart-baud-mismatch'],
    availableFaultIds: [
      'fault-gpio-wrong-mode',
      'fault-workbench-disconnected',
      'fault-uart-baud-mismatch',
    ],
    kbArticleIds: ['kb-gpio-safety', 'kb-uart-framing'],
    recoveryStrategy:
      'Restore initial snapshot or reset failing GPIO/UART modules before re-aligning PA7 output mode and 115200 8N1 serial timing.',
    safetyBoundary:
      'Strictly simulated voltage/current equations and virtual logic traces inside the browser; no hardware pins are energized.',
    completionCriteria:
      'All 4 embedded diagnostic tasks validated with zero active GPIO or UART framing faults.',
    async setupFixtures(ctx) {
      const wb = ctx.sessionsByModuleId.get('electronics-workbench');
      if (wb) {
        await wb.triggerAction('load-starter', { presetId: 'led-basic' });
      }
      const logic = ctx.sessionsByModuleId.get('electronics-logic-analyzer');
      if (logic) {
        await logic.triggerAction('clear-capture');
      }
    },
    tasks: [
      {
        id: 'scn-a-1-gpio-fix',
        title: '1. Repair GPIO PA7 Output Drive',
        description:
          'Inspect VirtualGPIO pin PA7 (currently faulted as INPUT with an LED attached). Switch PA7 to OUTPUT and drive HIGH to illuminate the status LED.',
        targetKind: 'simulation-module',
        deviceId: 'flipper-zero',
        moduleId: 'electronics-gpio',
        labType: 'gpio',
        hint: 'Use "Set PA7 OUTPUT" and then click "Write HIGH" in GPIO Studio.',
        failureConditions: [
          {
            id: 'gpio-still-input',
            message: 'PA7 is still configured as INPUT (floating); output stage cannot source current.',
            check: (ctx) => {
              const s = ctx.sessionsByModuleId.get('electronics-gpio');
              return s?.getSnapshot().peripherals.gpio.pins.PA7?.mode === 'input';
            },
          },
        ],
        validate(ctx) {
          const s = ctx.sessionsByModuleId.get('electronics-gpio');
          if (!s) return { passed: false, feedback: 'GPIO Studio session unavailable.' };
          const snap = s.getSnapshot();
          const pa7 = snap.peripherals.gpio.pins.PA7;
          const ledPin = snap.moduleState.ledPinId;
          if (pa7?.mode === 'output' && pa7?.level === 'HIGH' && ledPin === 'PA7') {
            return {
              passed: true,
              feedback: 'PA7 is configured as OUTPUT HIGH and driving the attached LED.',
            };
          }
          return {
            passed: false,
            feedback: `PA7 is currently ${pa7?.mode ?? 'unknown'}:${pa7?.level ?? 'LOW'} (LED=${String(ledPin ?? 'none')}). Set PA7 OUTPUT and HIGH.`,
          };
        },
      },
      {
        id: 'scn-a-2-workbench-check',
        title: '2. Verify Workbench Current & Switch Loop',
        description:
          'Load the Switch-LED Starter on Electronics Workbench and close the toggle switch so at least 1 LED is lit with positive mA flow.',
        targetKind: 'simulation-module',
        deviceId: 'flipper-zero',
        moduleId: 'electronics-workbench',
        labType: 'workbench',
        dependsOn: ['scn-a-1-gpio-fix'],
        hint: 'Click "Load Switch-LED Starter", then toggle the switch to CLOSED.',
        validate(ctx) {
          const s = ctx.sessionsByModuleId.get('electronics-workbench');
          if (!s) return { passed: false, feedback: 'Workbench session unavailable.' };
          const evalRes = s.getSnapshot().moduleState.evaluation as
            | { valid?: boolean; ledLitCount?: number; totalEstimatedMa?: number }
            | undefined;
          if ((evalRes?.ledLitCount ?? 0) > 0 && (evalRes?.totalEstimatedMa ?? 0) > 0) {
            return {
              passed: true,
              feedback: `Circuit verified: ${evalRes?.ledLitCount} LED lit at ${evalRes?.totalEstimatedMa?.toFixed(2)} mA.`,
            };
          }
          return {
            passed: false,
            feedback: 'No LEDs are currently lit on the workbench. Load starter and close the switch.',
          };
        },
      },
      {
        id: 'scn-a-3-uart-recovery',
        title: '3. Align UART RX Baud Rate (115200 bps)',
        description:
          'Fix the active UART framing mismatch by matching RX baud rate to 115200 bps (TX is 115200 8N1) and transmit a clean frame.',
        targetKind: 'simulation-module',
        deviceId: 'flipper-zero',
        moduleId: 'electronics-uart',
        labType: 'uart',
        dependsOn: ['scn-a-1-gpio-fix'],
        hint: 'Select 115200 bps for UART RX Baud Rate and click "Transmit Frame".',
        validate(ctx) {
          const s = ctx.sessionsByModuleId.get('electronics-uart');
          if (!s) return { passed: false, feedback: 'UART session unavailable.' };
          const st = s.getSnapshot().moduleState;
          if (!st.baudMismatch && Number(st.framingErrorCount ?? 0) === 0 && Number(st.transmitCount ?? 0) >= 1) {
            return {
              passed: true,
              feedback: `UART synchronized at 115200 bps; decoded "${String(st.rxDecodedText ?? '')}" with 0 framing errors.`,
            };
          }
          return {
            passed: false,
            feedback: `UART framing still faulted (baudMismatch=${String(st.baudMismatch)}, framingErrors=${String(st.framingErrorCount ?? 0)}).`,
          };
        },
      },
      {
        id: 'scn-a-4-logic-decode',
        title: '4. Capture & Decode UART Trace',
        description:
          'Capture the UART signal inside the Logic Analyzer and run the UART protocol decoder to inspect decoded bytes.',
        targetKind: 'simulation-module',
        deviceId: 'flipper-zero',
        moduleId: 'electronics-logic-analyzer',
        labType: 'logic-analyzer',
        dependsOn: ['scn-a-3-uart-recovery'],
        hint: 'Click "Capture UART Trace" in the Logic Analyzer controls.',
        validate(ctx) {
          const s = ctx.sessionsByModuleId.get('electronics-logic-analyzer');
          if (!s) return { passed: false, feedback: 'Logic Analyzer session unavailable.' };
          const st = s.getSnapshot().moduleState;
          const items = Array.isArray(st.decodedItems) ? st.decodedItems : [];
          if (st.activeDecoder === 'uart' && items.length > 0) {
            return {
              passed: true,
              feedback: `Logic Analyzer decoded ${items.length} UART byte(s) cleanly.`,
            };
          }
          return {
            passed: false,
            feedback: 'Capture a UART trace and ensure UART decoder produces decoded items.',
          };
        },
      },
    ],
  },
  {
    id: 'adv-scenario-b-wireless',
    code: 'B',
    title: 'Scenario B — Wireless Signal Analysis',
    summary:
      'Analyze synthetic Sub-GHz modulation, compare 38 kHz Infrared pulse timing, observe BLE GATT notifications, and verify defensive RF principles.',
    difficulty: 'Intermediate',
    estimatedMinutes: 14,
    primaryDeviceId: 'flipper-zero',
    objectives: [
      'Synthesize an FSK_2 Sub-GHz signal at 868.35 MHz with a comparison waveform',
      'Inspect Infrared NEC_EDU (38 kHz) carrier framing against RC5_EDU',
      'Establish a virtual BLE GATT connection and capture CCCD telemetry notifications',
      'Pass the defensive wireless modulation knowledge check',
    ],
    requiredCapabilities: ['subghz', 'infrared', 'ble'],
    requiredModules: [
      { moduleId: 'protocol-subghz', deviceId: 'flipper-zero', seed: 9021 },
      { moduleId: 'protocol-infrared', deviceId: 'flipper-zero', seed: 9022 },
      { moduleId: 'protocol-ble', deviceId: 'flipper-zero', seed: 9023 },
    ],
    usesVirtualOS: false,
    initialFaultIds: [],
    availableFaultIds: [],
    kbArticleIds: ['kb-subghz-modulation', 'kb-ble-gatt-security'],
    recoveryStrategy:
      'Reset wireless protocol sessions cleanly back to baseline 433.92 MHz / NEC_EDU / disconnected GATT state.',
    safetyBoundary:
      'Purely synthetic mathematical RF waveforms and fictional BLE peripherals; zero physical transmission, jamming, or capture.',
    completionCriteria: 'All wireless protocol experiments and defensive knowledge check validated.',
    async setupFixtures() {
      // Uses clean defaults across Sub-GHz, IR, and BLE
    },
    tasks: [
      {
        id: 'scn-b-1-subghz',
        title: '1. Synthesize 868.35 MHz FSK_2 Comparison',
        description:
          'Configure Sub-GHz Lab to 868.35 MHz with FSK_2 modulation, choose a comparison sample, and generate the synthetic waveform.',
        targetKind: 'simulation-module',
        deviceId: 'flipper-zero',
        moduleId: 'protocol-subghz',
        labType: 'subghz',
        hint: 'Set Carrier Frequency = 868.35 MHz, Modulation = FSK_2, select a Comparison Sample, and click Generate Signal.',
        validate(ctx) {
          const s = ctx.sessionsByModuleId.get('protocol-subghz');
          if (!s) return { passed: false, feedback: 'Sub-GHz module unavailable.' };
          const st = s.getSnapshot().moduleState;
          if (
            Number(st.frequencyMhz) === 868.35 &&
            st.modulation === 'FSK_2' &&
            Boolean(st.compareSampleId) &&
            Number(st.generationCount ?? 0) >= 1
          ) {
            return {
              passed: true,
              feedback: 'Generated 868.35 MHz FSK_2 waveform with active comparison trace.',
            };
          }
          return {
            passed: false,
            feedback: `Current Sub-GHz state: ${String(st.frequencyMhz)} MHz / ${String(st.modulation)} / compare=${String(st.compareSampleId ?? 'none')}.`,
          };
        },
      },
      {
        id: 'scn-b-2-infrared',
        title: '2. Compare NEC_EDU vs RC5_EDU Infrared Framing',
        description:
          'Configure Infrared Lab with primary protocol NEC_EDU (38 kHz) and comparison protocol RC5_EDU.',
        targetKind: 'simulation-module',
        deviceId: 'flipper-zero',
        moduleId: 'protocol-infrared',
        labType: 'infrared',
        dependsOn: ['scn-b-1-subghz'],
        hint: 'Set IR Protocol to NEC_EDU and Comparison Protocol to RC5_EDU, then click Synthesize IR Frame.',
        validate(ctx) {
          const s = ctx.sessionsByModuleId.get('protocol-infrared');
          if (!s) return { passed: false, feedback: 'Infrared module unavailable.' };
          const st = s.getSnapshot().moduleState;
          if (st.protocolId === 'NEC_EDU' && st.compareProtocolId === 'RC5_EDU') {
            return {
              passed: true,
              feedback: 'IR carrier comparison active: NEC_EDU (38 kHz PWM) vs RC5_EDU (Manchester).',
            };
          }
          return {
            passed: false,
            feedback: `Set protocol=NEC_EDU and compareProtocolId=RC5_EDU (current compare: ${String(st.compareProtocolId ?? 'none')}).`,
          };
        },
      },
      {
        id: 'scn-b-3-ble-gatt',
        title: '3. Connect BLE GATT & Enable CCCD Notifications',
        description:
          'Scan virtual BLE advertisers, connect to a peripheral, and enable CCCD notifications to capture at least 1 telemetry update.',
        targetKind: 'simulation-module',
        deviceId: 'flipper-zero',
        moduleId: 'protocol-ble',
        labType: 'ble',
        dependsOn: ['scn-b-1-subghz'],
        hint: 'Click "Connect GATT", then click "Enable CCCD Notify".',
        validate(ctx) {
          const s = ctx.sessionsByModuleId.get('protocol-ble');
          if (!s) return { passed: false, feedback: 'BLE module unavailable.' };
          const st = s.getSnapshot().moduleState;
          if (
            st.connectionState === 'connected' &&
            st.notificationsEnabled === true &&
            Number(st.notificationCount ?? 0) >= 1
          ) {
            return {
              passed: true,
              feedback: `GATT connected with ${String(st.notificationCount)} synthetic notification(s) recorded.`,
            };
          }
          return {
            passed: false,
            feedback: 'Connect GATT and enable CCCD notifications first.',
          };
        },
      },
      {
        id: 'scn-b-4-kb-check',
        title: '4. Complete Defensive Wireless Knowledge Check',
        description:
          'Consult the Knowledge Library and select the accurate engineering principle explaining fixed-code ASK/OOK vs rolling-code defense.',
        targetKind: 'knowledge-check',
        deviceId: 'flipper-zero',
        dependsOn: ['scn-b-2-infrared', 'scn-b-3-ble-gatt'],
        kbArticleId: 'kb-subghz-modulation',
        hint: 'Open Knowledge Library article "Sub-GHz Modulation & Replay Defense" or reason about monotonic counters.',
        knowledgeQuestion: {
          prompt:
            'Why are monotonic cryptographic rolling codes (e.g., challenge/counter + MAC) required instead of static ASK/OOK bitstreams on Sub-GHz access links?',
          options: [
            {
              id: 'opt-static-ok',
              label: 'Static ASK/OOK codes are immune to replay when sent at 868.35 MHz.',
            },
            {
              id: 'opt-rolling-mac',
              label:
                'Static bitstreams lack freshness checks, whereas rolling counters + MAC reject previously accepted frames.',
            },
            {
              id: 'opt-ble-cccd',
              label: 'Switching carrier from ASK to IR 38 kHz automatically encrypts payloads.',
            },
          ],
          correctOptionId: 'opt-rolling-mac',
          explanation:
            'Defensive protocols rely on per-transmission monotonic counters and cryptographic authentication tags so replayed stale frames are rejected.',
        },
        validate(ctx) {
          const ans = ctx.knowledgeAnswers['scn-b-4-kb-check'];
          if (ans === 'opt-rolling-mac') {
            return {
              passed: true,
              feedback:
                'Correct: monotonic counters + authenticated freshness prevent trivial frame replay.',
            };
          }
          return {
            passed: false,
            feedback: 'Select the accurate defensive principle in the knowledge check panel.',
          };
        },
      },
    ],
  },
  {
    id: 'adv-scenario-c-protocols',
    code: 'C',
    title: 'Scenario C — Protocol Troubleshooting',
    summary:
      'Troubleshoot virtual NFC (13.56 MHz) NDEF records, 125 kHz RFID encoding waveforms, and open-drain 1-Wire iButton CRC-8 presence faults.',
    difficulty: 'Intermediate',
    estimatedMinutes: 14,
    primaryDeviceId: 'flipper-zero',
    objectives: [
      'Detect an ISO-14443 virtual NFC tag and synthesize an updated NDEF URI record',
      'Compare Manchester vs Biphase 125 kHz RFID waveforms',
      'Diagnose an open 1-Wire bus fault, re-attach the virtual iButton target, and verify CRC-8',
      'Submit the technical protocol explanation check',
    ],
    requiredCapabilities: ['nfc', 'rfid-125khz', 'ibutton'],
    requiredModules: [
      { moduleId: 'protocol-nfc', deviceId: 'flipper-zero', seed: 9031 },
      { moduleId: 'protocol-rfid', deviceId: 'flipper-zero', seed: 9032 },
      { moduleId: 'protocol-ibutton', deviceId: 'flipper-zero', seed: 9033 },
    ],
    usesVirtualOS: false,
    initialFaultIds: [],
    availableFaultIds: [],
    kbArticleIds: ['kb-nfc-ndef-safety'],
    recoveryStrategy:
      'Reset protocol modules back to synthetic fixture defaults; re-run tag detection or 1-Wire presence probe.',
    safetyBoundary:
      'Strictly fictional UIDs/ROMs and synthetic NDEF payloads; zero credential extraction, cloning, or physical tag access.',
    completionCriteria: 'NFC, RFID, open-drain iButton CRC-8 repair, and technical check all validated.',
    async setupFixtures(ctx) {
      // Simulate detached 1-Wire probe initially so learner troubleshoots presence loss
      const ib = ctx.sessionsByModuleId.get('protocol-ibutton');
      if (ib) {
        await ib.triggerAction('toggle-attach', { attached: false });
        await ib.triggerAction('probe-bus');
      }
    },
    tasks: [
      {
        id: 'scn-c-1-nfc',
        title: '1. Detect Virtual NFC Tag & Synthesize NDEF',
        description:
          'Poll the 13.56 MHz field to detect the active virtual NFC tag and write a synthetic NDEF record.',
        targetKind: 'simulation-module',
        deviceId: 'flipper-zero',
        moduleId: 'protocol-nfc',
        labType: 'nfc',
        hint: 'Click "Detect Tag (13.56 MHz)" and then "Write Synthetic NDEF Record".',
        validate(ctx) {
          const s = ctx.sessionsByModuleId.get('protocol-nfc');
          if (!s) return { passed: false, feedback: 'NFC session unavailable.' };
          const st = s.getSnapshot().moduleState;
          if (st.tagDetected === true && Number(st.scanCount ?? 0) >= 1 && st.lastNdefRecord) {
            return {
              passed: true,
              feedback: `NFC tag detected and NDEF payload synthesized.`,
            };
          }
          return {
            passed: false,
            feedback: 'Detect a virtual NFC tag and write a synthetic NDEF record.',
          };
        },
      },
      {
        id: 'scn-c-2-rfid',
        title: '2. Compare 125 kHz RFID Modulations',
        description:
          'Select a comparison 125 kHz RFID tag format and execute a scan to observe Manchester vs Biphase waveforms.',
        targetKind: 'simulation-module',
        deviceId: 'flipper-zero',
        moduleId: 'protocol-rfid',
        labType: 'rfid',
        dependsOn: ['scn-c-1-nfc'],
        hint: 'Choose a Comparison Format Tag and click "Scan 125 kHz Tag".',
        validate(ctx) {
          const s = ctx.sessionsByModuleId.get('protocol-rfid');
          if (!s) return { passed: false, feedback: 'RFID session unavailable.' };
          const st = s.getSnapshot().moduleState;
          if (st.tagDetected === true && Boolean(st.compareTagId)) {
            return {
              passed: true,
              feedback: `Scanned 125 kHz tag with comparison target ${String(st.compareTagId)}.`,
            };
          }
          return {
            passed: false,
            feedback: 'Select a comparison tag and scan the 125 kHz coil.',
          };
        },
      },
      {
        id: 'scn-c-3-ibutton-recover',
        title: '3. Troubleshoot 1-Wire Open Bus & Verify CRC-8',
        description:
          'The 1-Wire bus is currently open (no slave presence). Re-attach the virtual iButton target and run a Reset/Presence probe to verify valid CRC-8.',
        targetKind: 'simulation-module',
        deviceId: 'flipper-zero',
        moduleId: 'protocol-ibutton',
        labType: 'ibutton',
        dependsOn: ['scn-c-1-nfc'],
        hint: 'Re-attach the virtual iButton target and click "Probe 1-Wire Bus".',
        validate(ctx) {
          const s = ctx.sessionsByModuleId.get('protocol-ibutton');
          if (!s) return { passed: false, feedback: 'iButton session unavailable.' };
          const st = s.getSnapshot().moduleState;
          if (st.presenceDetected === true && st.crcValid === true) {
            return {
              passed: true,
              feedback: `1-Wire Presence verified; ROM ${String(st.fullRomFormatted)} (CRC-8 ${String(st.crc8Hex)} valid).`,
            };
          }
          return {
            passed: false,
            feedback: 'Re-attach the 1-Wire target and probe the bus until CRC-8 verifies.',
          };
        },
      },
      {
        id: 'scn-c-4-explanation',
        title: '4. Protocol Timing & Security Analysis Check',
        description:
          'Confirm why 64-bit ROM / UID visibility does not equate to cryptographic authentication.',
        targetKind: 'knowledge-check',
        deviceId: 'flipper-zero',
        dependsOn: ['scn-c-2-rfid', 'scn-c-3-ibutton-recover'],
        kbArticleId: 'kb-nfc-ndef-safety',
        hint: 'Review the relationship between static identifiers (UID/ROM) vs challenge-response mutual auth.',
        knowledgeQuestion: {
          prompt:
            'In NFC / RFID / 1-Wire diagnostics, why is relying solely on a static UID or 64-bit ROM insufficient for access security?',
          options: [
            {
              id: 'opt-uid-public',
              label:
                'Static identifiers broadcast or respond without secret proof; mutual cryptographic challenge-response is required.',
            },
            {
              id: 'opt-crc-encrypt',
              label: 'CRC-8 bytes on 1-Wire ROMs encrypt the family code against inspection.',
            },
            {
              id: 'opt-manchester',
              label: 'Biphase encoding prevents readers from observing bit transitions.',
            },
          ],
          correctOptionId: 'opt-uid-public',
          explanation:
            'CRC-8 is an error-detection checksum, not encryption. Secure systems pair identifiers with cryptographic challenge-response protocols.',
        },
        validate(ctx) {
          const ans = ctx.knowledgeAnswers['scn-c-4-explanation'];
          if (ans === 'opt-uid-public') {
            return {
              passed: true,
              feedback: 'Verified: static UID/ROM values require cryptographic challenge-response for trust.',
            };
          }
          return {
            passed: false,
            feedback: 'Answer the protocol security explanation question to complete Scenario C.',
          };
        },
      },
    ],
  },
  {
    id: 'adv-scenario-d-linux',
    code: 'D',
    title: 'Scenario D — Linux System Recovery',
    summary:
      'Recover a degraded Flipper One Virtual OS instance: diagnose stopped system daemons, inspect kernel/process state via Terminal, and fix 0o000 POSIX permissions on recovery.conf.',
    difficulty: 'Intermediate',
    estimatedMinutes: 15,
    primaryDeviceId: 'flipper-one',
    objectives: [
      'Inspect virtual kernel and running processes using allowlisted shell commands (`uname`, `ps`)',
      'Diagnose and repair root-locked `0o000` permissions on /etc/network/recovery.conf',
      'Recover stopped `syslog` and `dns-resolver` virtual services in Service Manager',
      'Confirm healthy active telemetry in Resource Monitor',
    ],
    requiredCapabilities: ['linux-os'],
    requiredModules: [],
    usesVirtualOS: true,
    initialFaultIds: ['fault-vfs-permission-denied', 'fault-os-service-stopped'],
    availableFaultIds: ['fault-vfs-permission-denied', 'fault-os-service-stopped'],
    kbArticleIds: ['kb-linux-permissions', 'kb-systemd-services'],
    recoveryStrategy:
      'Restore checkpoint or clear OS faults; use allowlisted `sudo chmod 644` and `systemctl start` commands inside the isolated kernel.',
    safetyBoundary:
      'Operates exclusively on an isolated browser VirtualOSKernel instance with allowlisted commands; your personal Virtual OS session and host system remain untouched.',
    completionCriteria:
      'Shell diagnostics executed, /etc/network/recovery.conf readable (mode >= 0o644), and both syslog & dns-resolver active.',
    async setupFixtures() {
      // Faults injected via initialFaultIds
    },
    tasks: [
      {
        id: 'scn-d-1-shell-triage',
        title: '1. Execute Initial OS Triage (`uname` & `ps`)',
        description:
          'Open the Virtual Terminal in the isolated OS workspace and run `uname` and `ps` (or `systemctl status`) to inspect system state.',
        targetKind: 'virtual-os',
        deviceId: 'flipper-one',
        labType: 'virtual-os',
        hint: 'Type `uname` and `ps` in the scenario Virtual Terminal.',
        validate(ctx) {
          const cmds = ctx.kernel.getExecutedCommands();
          if (cmds.includes('uname') || cmds.includes('ps') || cmds.includes('systemctl')) {
            return {
              passed: true,
              feedback: `Shell triage recorded (${cmds.slice(-4).join(', ')}).`,
            };
          }
          return {
            passed: false,
            feedback: 'Run `uname`, `ps`, or `systemctl status` in the Virtual Terminal first.',
          };
        },
      },
      {
        id: 'scn-d-2-vfs-chmod',
        title: '2. Repair /etc/network/recovery.conf Permissions',
        description:
          'The configuration file /etc/network/recovery.conf is locked with mode 0o000 owned by root. Restore readable permissions (`sudo chmod 644 /etc/network/recovery.conf`) and verify `cat`.',
        targetKind: 'virtual-os',
        deviceId: 'flipper-one',
        labType: 'virtual-os',
        dependsOn: ['scn-d-1-shell-triage'],
        hint: 'Run `sudo chmod 644 /etc/network/recovery.conf` in the terminal (or use the Fix Permissions control).',
        validate(ctx) {
          const entry = ctx.kernel.fs.getEntry(RECOVERY_CONF_PATH);
          if (!entry) return { passed: false, feedback: `${RECOVERY_CONF_PATH} does not exist.` };
          if ((entry.mode & 0o444) !== 0) {
            return {
              passed: true,
              feedback: `${RECOVERY_CONF_PATH} permissions restored (octal 0o${entry.mode.toString(8)}).`,
            };
          }
          return {
            passed: false,
            feedback: `${RECOVERY_CONF_PATH} is still unreadable (mode 0o${entry.mode.toString(8)}). Run \`sudo chmod 644 ${RECOVERY_CONF_PATH}\`.`,
          };
        },
      },
      {
        id: 'scn-d-3-services-recover',
        title: '3. Start Stopped syslog & dns-resolver Daemons',
        description:
          'Restore both `syslog` and `dns-resolver` to active state using Process/Service Manager or `systemctl start`.',
        targetKind: 'virtual-os',
        deviceId: 'flipper-one',
        labType: 'virtual-os',
        dependsOn: ['scn-d-1-shell-triage'],
        hint: 'In Processes & Services tab, start `syslog` and `dns-resolver`, or run `systemctl start syslog` and `systemctl start dns-resolver`.',
        validate(ctx) {
          const syslogOk = ctx.kernel.services.isServiceActive('syslog');
          const dnsOk = ctx.kernel.services.isServiceActive('dns-resolver');
          if (syslogOk && dnsOk) {
            return {
              passed: true,
              feedback: 'Both syslog and dns-resolver services are active and synchronized.',
            };
          }
          return {
            passed: false,
            feedback: `Active check failed: syslog=${syslogOk ? 'active' : 'inactive'}, dns-resolver=${dnsOk ? 'active' : 'inactive'}.`,
          };
        },
      },
      {
        id: 'scn-d-4-telemetry-verify',
        title: '4. Sample System Health Telemetry',
        description:
          'Sample resource telemetry after recovery so the Resource Monitor records nominal daemon counts.',
        targetKind: 'virtual-os',
        deviceId: 'flipper-one',
        labType: 'virtual-os',
        dependsOn: ['scn-d-2-vfs-chmod', 'scn-d-3-services-recover'],
        hint: 'Click "Sample Telemetry" or run `free` / `systemctl status` in the terminal.',
        validate(ctx) {
          ctx.kernel.sampleTelemetry();
          const allActive =
            ctx.kernel.services.isServiceActive('syslog') &&
            ctx.kernel.services.isServiceActive('dns-resolver') &&
            ctx.kernel.services.isServiceActive('networking');
          const entry = ctx.kernel.fs.getEntry(RECOVERY_CONF_PATH);
          if (allActive && entry && (entry.mode & 0o444) !== 0) {
            return {
              passed: true,
              feedback: 'Virtual OS recovered cleanly with healthy services and POSIX config access.',
            };
          }
          return {
            passed: false,
            feedback: 'Ensure all system services and POSIX file permissions remain restored.',
          };
        },
      },
    ],
  },
  {
    id: 'adv-scenario-e-network',
    code: 'E',
    title: 'Scenario E — Network Infrastructure Investigation',
    summary:
      'Diagnose a compound virtual network outage across IPv4 subnetting, DNS resolution, firewall packet filtering, and ICMP delivery inside Flipper One Network Studio.',
    difficulty: 'Advanced',
    estimatedMinutes: 16,
    primaryDeviceId: 'flipper-one',
    objectives: [
      'Identify and repair the 10.99.0.10/24 IPv4 subnet mismatch on Flipper One eth0',
      'Restore the missing fileserver.lab.local A record in Virtual DNS',
      'Remove the inbound DENY ICMP firewall rule on File Server',
      'Verify 100% ICMP Echo delivery to fileserver.lab.local in Packet Analyzer',
    ],
    requiredCapabilities: ['linux-os', 'ethernet'],
    requiredModules: [],
    usesVirtualOS: true,
    initialFaultIds: [
      'fault-net-ipv4-subnet-mismatch',
      'fault-net-dns-nxdomain',
      'fault-net-firewall-deny-icmp',
    ],
    availableFaultIds: [
      'fault-net-ipv4-subnet-mismatch',
      'fault-net-dns-nxdomain',
      'fault-net-routing-missing',
      'fault-net-firewall-deny-icmp',
      'fault-net-packet-loss-latency',
    ],
    kbArticleIds: ['kb-ipv4-subnet-routing', 'kb-dns-firewall-debug'],
    recoveryStrategy:
      'Isolate layers bottom-up: L3 IPv4 addressing -> L3/L4 Firewall rules -> L7 DNS record -> ICMP verification.',
    safetyBoundary:
      'All IPv4 addresses (10.10.0.0/24), DNS records (lab.local), and packets are synthetic in-memory objects with zero real network sockets.',
    completionCriteria:
      'Ping to fileserver.lab.local delivers 0% loss and Packet Analyzer captures a delivered ICMP trace.',
    async setupFixtures() {
      // Initial faults injected via initialFaultIds
    },
    tasks: [
      {
        id: 'scn-e-1-ipv4',
        title: '1. Repair Flipper One eth0 IPv4 Configuration',
        description:
          'Flipper One eth0 is assigned 10.99.0.10/24 outside the 10.10.0.0/24 lab LAN. Reconfigure eth0 to 10.10.0.10/24 with gateway 10.10.0.1.',
        targetKind: 'virtual-os',
        deviceId: 'flipper-one',
        labType: 'virtual-os-network',
        hint: 'In Network Studio -> select Flipper One -> set eth0 IPv4 CIDR to 10.10.0.10/24 and gateway 10.10.0.1.',
        validate(ctx) {
          const fo = ctx.kernel.network.getNode('node-flipper-one');
          const eth0 = fo?.interfaces.find((i) => i.name === 'eth0');
          if (
            eth0 &&
            eth0.up &&
            eth0.ipAddress.startsWith('10.10.0.') &&
            eth0.prefixLength === 24 &&
            eth0.gateway === '10.10.0.1'
          ) {
            return {
              passed: true,
              feedback: `eth0 configured on ${eth0.ipAddress}/${eth0.prefixLength} via ${eth0.gateway}.`,
            };
          }
          return {
            passed: false,
            feedback: `eth0 is currently ${eth0?.ipAddress ?? 'none'}/${eth0?.prefixLength ?? '?'} gw=${eth0?.gateway || 'none'}. Target 10.10.0.10/24 gw 10.10.0.1.`,
          };
        },
      },
      {
        id: 'scn-e-2-dns',
        title: '2. Restore fileserver.lab.local DNS Record',
        description:
          'Virtual DNS currently returns NXDOMAIN for fileserver.lab.local. Add A record `fileserver.lab.local -> 10.10.0.20` on the DNS Server node.',
        targetKind: 'virtual-os',
        deviceId: 'flipper-one',
        labType: 'virtual-os-network',
        dependsOn: ['scn-e-1-ipv4'],
        hint: 'Select Virtual DNS node and add A record for fileserver.lab.local -> 10.10.0.20.',
        validate(ctx) {
          const res = ctx.kernel.network.resolveDns('fileserver.lab.local', 'A');
          if (res.ok && res.value) {
            return {
              passed: true,
              feedback: `DNS resolved fileserver.lab.local -> ${res.value}.`,
            };
          }
          return {
            passed: false,
            feedback: res.error ?? 'DNS lookup for fileserver.lab.local failed.',
          };
        },
      },
      {
        id: 'scn-e-3-firewall',
        title: '3. Clear Inbound DENY ICMP Firewall Rule',
        description:
          'File Server has an active inbound DENY rule dropping ICMP probes. Disable or delete the DENY ICMP rule on File Server.',
        targetKind: 'virtual-os',
        deviceId: 'flipper-one',
        labType: 'virtual-os-network',
        dependsOn: ['scn-e-1-ipv4'],
        hint: 'Select File Server in Network Studio and toggle/remove its inbound DENY ICMP rule.',
        validate(ctx) {
          const srv = ctx.kernel.network.getNode('node-server-files');
          const hasDeny = srv?.firewallRules.some(
            (r) => r.enabled && r.action === 'deny' && r.protocol === 'ICMP',
          );
          if (!hasDeny) {
            return {
              passed: true,
              feedback: 'File Server inbound firewall no longer drops lab ICMP packets.',
            };
          }
          return {
            passed: false,
            feedback: 'Inbound DENY ICMP rule is still enabled on File Server.',
          };
        },
      },
      {
        id: 'scn-e-4-verify-ping',
        title: '4. Verify End-to-End ICMP Delivery',
        description:
          'Run `ping fileserver.lab.local` from Flipper One and confirm 0% packet loss in Packet Analyzer.',
        targetKind: 'virtual-os',
        deviceId: 'flipper-one',
        labType: 'virtual-os-network',
        dependsOn: ['scn-e-2-dns', 'scn-e-3-firewall'],
        hint: 'Run `ping fileserver.lab.local` in Network Studio or Terminal.',
        validate(ctx) {
          const res = ctx.kernel.network.ping('node-flipper-one', 'fileserver.lab.local', 3);
          const pkts = ctx.kernel.network.listPackets();
          const delivered = pkts.some((p) => p.protocol === 'ICMP' && p.deliveryStatus === 'delivered');
          if (res.ok && res.lossPercent === 0 && delivered) {
            return {
              passed: true,
              feedback: `Ping succeeded (${res.received}/${res.transmitted}, avg ${res.avgLatencyMs} ms) with delivered packet capture.`,
            };
          }
          return {
            passed: false,
            feedback: res.reason ?? `Ping failed (${res.lossPercent}% loss). Check IP, DNS, firewall, and transport faults.`,
          };
        },
      },
    ],
  },
  {
    id: 'adv-scenario-f-capstone',
    code: 'F',
    title: 'Scenario F — Complete System Investigation (Capstone)',
    summary:
      'End-to-end systems triage combining Flipper Zero GPIO/UART/SPI buses, Flipper One Virtual OS services & IPv4 networking, Knowledge Library review, and Investigation Report export.',
    difficulty: 'Capstone',
    estimatedMinutes: 20,
    primaryDeviceId: 'flipper-zero',
    objectives: [
      'Recover Flipper Zero GPIO PA7 output drive and SPI Mode 0 peripheral clock alignment',
      'Recover Flipper One Virtual OS dns-resolver daemon and 10.10.0.10/24 eth0 connectivity',
      'Consult the Knowledge Library to verify cross-domain diagnostic methodology',
      'Generate and review a real-evidence Investigation Report',
    ],
    requiredCapabilities: ['gpio'],
    requiredModules: [
      { moduleId: 'electronics-gpio', deviceId: 'flipper-zero', seed: 9061 },
      { moduleId: 'electronics-uart', deviceId: 'flipper-zero', seed: 9062 },
      { moduleId: 'electronics-spi', deviceId: 'flipper-zero', seed: 9063 },
    ],
    usesVirtualOS: true,
    initialFaultIds: [
      'fault-gpio-wrong-mode',
      'fault-spi-mode-mismatch',
      'fault-os-service-stopped',
      'fault-net-ipv4-subnet-mismatch',
    ],
    availableFaultIds: [
      'fault-gpio-wrong-mode',
      'fault-uart-baud-mismatch',
      'fault-spi-mode-mismatch',
      'fault-os-service-stopped',
      'fault-net-ipv4-subnet-mismatch',
      'fault-net-firewall-deny-icmp',
    ],
    kbArticleIds: ['kb-uart-framing', 'kb-ipv4-subnet-routing'],
    recoveryStrategy:
      'Triage hardware buses (GPIO + SPI/UART) on Flipper Zero, then recover Linux services and L3 routing on Flipper One before compiling final report.',
    safetyBoundary:
      'Full cross-system isolation inside browser memory & IndexedDB; zero physical hardware, real network, or OS execution.',
    completionCriteria:
      'All hardware bus tasks, OS/network recovery tasks, and the evidence-backed Investigation Report validated.',
    async setupFixtures(ctx) {
      const uart = ctx.sessionsByModuleId.get('electronics-uart');
      if (uart) {
        await uart.triggerAction('transmit');
      }
    },
    tasks: [
      {
        id: 'scn-f-1-gpio',
        title: '1. Restore Flipper Zero PA7 Output',
        description:
          'Correct the GPIO mode fault on PA7 (switch from INPUT to OUTPUT HIGH with LED attached).',
        targetKind: 'simulation-module',
        deviceId: 'flipper-zero',
        moduleId: 'electronics-gpio',
        labType: 'gpio',
        hint: 'Set PA7 OUTPUT and Write HIGH in GPIO Studio.',
        validate(ctx) {
          const s = ctx.sessionsByModuleId.get('electronics-gpio');
          const pa7 = s?.getSnapshot().peripherals.gpio.pins.PA7;
          if (pa7?.mode === 'output' && pa7?.level === 'HIGH') {
            return { passed: true, feedback: 'Flipper Zero PA7 driving HIGH.' };
          }
          return { passed: false, feedback: 'PA7 must be configured as OUTPUT HIGH.' };
        },
      },
      {
        id: 'scn-f-2-spi-uart',
        title: '2. Align SPI Mode 0 & Verify UART Telemetry',
        description:
          'Switch the SPI controller from faulted Mode 3 back to Mode 0 (CPOL=0, CPHA=0) and execute a bus transfer.',
        targetKind: 'simulation-module',
        deviceId: 'flipper-zero',
        moduleId: 'electronics-spi',
        labType: 'spi',
        dependsOn: ['scn-f-1-gpio'],
        hint: 'Select SPI Mode 0 (CPOL=0, CPHA=0) and click "Execute SPI Transfer".',
        validate(ctx) {
          const spi = ctx.sessionsByModuleId.get('electronics-spi');
          const uart = ctx.sessionsByModuleId.get('electronics-uart');
          const spiSt = spi?.getSnapshot().moduleState;
          const uartSt = uart?.getSnapshot().moduleState;
          if (
            Number(spiSt?.mode) === 0 &&
            Number(spiSt?.transferCount ?? 0) >= 1 &&
            !uartSt?.baudMismatch
          ) {
            return {
              passed: true,
              feedback: `SPI Mode 0 verified (${String(spiSt?.transferCount)} transfers) and UART framing clean.`,
            };
          }
          return {
            passed: false,
            feedback: `Configure SPI to Mode 0 and run a transfer (current mode=${String(spiSt?.mode)}).`,
          };
        },
      },
      {
        id: 'scn-f-3-os-net',
        title: '3. Recover Virtual OS Daemons & eth0 LAN Link',
        description:
          'Restart `syslog` and `dns-resolver`, configure Flipper One eth0 back to 10.10.0.10/24 (GW 10.10.0.1), and confirm ping to fileserver.lab.local.',
        targetKind: 'virtual-os',
        deviceId: 'flipper-one',
        labType: 'virtual-os-network',
        dependsOn: ['scn-f-1-gpio'],
        hint: 'Start syslog + dns-resolver, set eth0 to 10.10.0.10/24 gw 10.10.0.1, then ping fileserver.lab.local.',
        validate(ctx) {
          const servicesOk =
            ctx.kernel.services.isServiceActive('syslog') &&
            ctx.kernel.services.isServiceActive('dns-resolver');
          const fo = ctx.kernel.network.getNode('node-flipper-one');
          const eth0 = fo?.interfaces.find((i) => i.name === 'eth0');
          const pingRes = ctx.kernel.network.ping('node-flipper-one', 'fileserver.lab.local', 2);
          if (servicesOk && eth0?.ipAddress === '10.10.0.10' && pingRes.ok) {
            return {
              passed: true,
              feedback: `Flipper One services active and ping fileserver.lab.local succeeded (${pingRes.avgLatencyMs} ms).`,
            };
          }
          return {
            passed: false,
            feedback: `Services=${servicesOk ? 'up' : 'down'}, eth0=${eth0?.ipAddress ?? 'none'}, ping=${pingRes.ok ? 'ok' : pingRes.reason ?? 'failed'}.`,
          };
        },
      },
      {
        id: 'scn-f-4-final-report',
        title: '4. Synthesize Findings & Generate Investigation Report',
        description:
          'Review a Knowledge Library reference and generate the evidence-backed Investigation Report summarizing root causes and repairs.',
        targetKind: 'knowledge-check',
        deviceId: 'flipper-one',
        dependsOn: ['scn-f-2-spi-uart', 'scn-f-3-os-net'],
        kbArticleId: 'kb-ipv4-subnet-routing',
        hint: 'Select the verified root-cause summary and click "Generate Report" in the Report tab.',
        knowledgeQuestion: {
          prompt:
            'Which cross-domain engineering workflow prevents masking lower-layer faults during multi-system triage?',
          options: [
            {
              id: 'opt-layered',
              label:
                'Validate physical/electrical signaling and bus modes first, then OS daemons, then L3 addressing and DNS/firewall.',
            },
            {
              id: 'opt-skip-l1',
              label: 'Test DNS hostnames before verifying link state or interface IPv4 subnets.',
            },
            {
              id: 'opt-reboot-only',
              label: 'Clear all diagnostic logs so errors no longer appear in metrics.',
            },
          ],
          correctOptionId: 'opt-layered',
          explanation:
            'Layered verification from electrical/bus signals up through OS services and IPv4/DNS guarantees genuine root-cause isolation.',
        },
        validate(ctx) {
          if (ctx.knowledgeAnswers['scn-f-4-final-report'] !== 'opt-layered') {
            return {
              passed: false,
              feedback: 'Select the verified layered troubleshooting answer.',
            };
          }
          if (!ctx.hasGeneratedReport) {
            return {
              passed: false,
              feedback:
                'Generate the Investigation Report in the Report tab (using real session evidence) to finalize the capstone.',
            };
          }
          return {
            passed: true,
            feedback: 'Capstone investigation verified and evidence report generated.',
          };
        },
      },
    ],
  },
];

export function getAdvancedScenarioById(id: string): AdvancedScenarioDefinition | undefined {
  return MULTI_SYSTEM_SCENARIOS.find((s) => s.id === id);
}
