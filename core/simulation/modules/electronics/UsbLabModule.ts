import { BaseSimulationModule } from '@/core/simulation/modules/SimulationModule';
import {
  SimulationError,
  type SimulationContext,
  type SimulationModuleDescriptor,
} from '@/core/simulation/types';
import {
  buildSyntheticHidReport,
  SYNTHETIC_USB_DEVICES,
  USB_ENUMERATION_STAGES,
  type SyntheticHidReport,
  type UsbDeviceProfile,
  type UsbEnumerationStage,
} from '@/core/electronics/usbFixtures';

export interface UsbLabState extends Record<string, unknown> {
  selectedDeviceId: string;
  selectedProfile: UsbDeviceProfile;
  enumerationStage: UsbEnumerationStage;
  assignedAddress: number | null;
  enumerationStepsCompleted: number;
  hidModifierMask: number;
  hidUsageHex: string;
  lastHidReport: SyntheticHidReport | null;
}

const STAGE_ORDER: UsbEnumerationStage[] = [
  'DETACHED',
  'ATTACHED',
  'RESET',
  'GET_DEVICE_DESC',
  'SET_ADDRESS',
  'GET_CONFIG_DESC',
  'CONFIGURED',
];

export class UsbLabModule extends BaseSimulationModule<UsbLabState> {
  public readonly descriptor: SimulationModuleDescriptor = {
    id: 'electronics-usb',
    name: 'USB Architecture & Descriptor Lab Module',
    version: '1.0.0',
    description:
      'Virtual USB enumeration state machine, descriptor explorer, and sandboxed HID report builder (zero WebUSB or OS HID injection).',
    supportedDevices: ['flipper-zero', 'flipper-one'],
    requiredCapabilities: ['usb'],
    capabilityAlternatives: ['hardware-modules'],
    requiredPeripherals: ['display'],
    defaultMode: 'interactive',
    syntheticOnly: true,
  };

  private selectedDeviceId = SYNTHETIC_USB_DEVICES[0].id;
  private enumerationStage: UsbEnumerationStage = 'DETACHED';
  private assignedAddress: number | null = null;
  private hidModifierMask = 0x02; // Left Shift default for easy testing
  private hidUsageHex = '0x04';
  private lastHidReport: SyntheticHidReport | null = null;

  protected onInitialize(context: SimulationContext): void {
    this.selectedDeviceId = SYNTHETIC_USB_DEVICES[0].id;
    this.enumerationStage = 'DETACHED';
    this.assignedAddress = null;
    this.hidModifierMask = 0x02;
    this.hidUsageHex = '0x04';
    this.lastHidReport = null;
    this.syncDisplay(context);
  }

  protected onStart(context: SimulationContext): void {
    this.runFullEnumeration(context);
  }

  protected onStop(_context: SimulationContext): void {}

  protected onReset(context: SimulationContext): void {
    this.onInitialize(context);
  }

  public triggerAction(action: string, payload?: Record<string, unknown>): void {
    if (!this.context) return;

    if (action === 'select-device') {
      const nextId = String(payload?.deviceId ?? '');
      const found = SYNTHETIC_USB_DEVICES.find((d) => d.id === nextId);
      if (!found) {
        throw new SimulationError(
          'INVALID_PERIPHERAL_INPUT',
          `Unknown synthetic USB device profile "${nextId}".`,
        );
      }
      this.selectedDeviceId = found.id;
      this.enumerationStage = 'ATTACHED';
      this.assignedAddress = null;
      this.lastHidReport = null;
      this.syncDisplay(this.context);
      return;
    }

    if (action === 'step-enumeration') {
      const idx = STAGE_ORDER.indexOf(this.enumerationStage);
      const nextIdx = Math.min(STAGE_ORDER.length - 1, idx + 1);
      this.enumerationStage = STAGE_ORDER[nextIdx];
      if (
        this.enumerationStage === 'SET_ADDRESS' ||
        this.enumerationStage === 'GET_CONFIG_DESC' ||
        this.enumerationStage === 'CONFIGURED'
      ) {
        this.assignedAddress = 4;
      }
      this.syncDisplay(this.context);
      return;
    }

    if (action === 'run-enumeration') {
      this.runFullEnumeration(this.context);
      return;
    }

    if (action === 'reset-enumeration') {
      this.enumerationStage = 'DETACHED';
      this.assignedAddress = null;
      this.syncDisplay(this.context);
      return;
    }

    if (action === 'build-hid-report') {
      const modMask =
        typeof payload?.modifierMask === 'number' ? payload.modifierMask : this.hidModifierMask;
      const usageHex =
        typeof payload?.usageHex === 'string' ? payload.usageHex : this.hidUsageHex;
      this.hidModifierMask = modMask;
      this.hidUsageHex = usageHex;
      this.lastHidReport = buildSyntheticHidReport(modMask, usageHex);
      this.syncDisplay(this.context);
      this.context.emit('lab:signal-generated', {
        sessionId: this.context.sessionId,
        deviceId: this.context.deviceId,
        labId: 'usb',
        summary: `Built isolated HID report [${this.lastHidReport.reportBytesHex.join(' ')}] (sandbox-only)`,
        seed: this.context.prng.initialSeed,
        synthetic: true,
      });
    }
  }

  public getState(): UsbLabState {
    const selectedProfile =
      SYNTHETIC_USB_DEVICES.find((d) => d.id === this.selectedDeviceId) ??
      SYNTHETIC_USB_DEVICES[0];
    const stageIdx = Math.max(
      0,
      USB_ENUMERATION_STAGES.findIndex((s) => s.stage === this.enumerationStage) + 1,
    );
    return {
      selectedDeviceId: this.selectedDeviceId,
      selectedProfile,
      enumerationStage: this.enumerationStage,
      assignedAddress: this.assignedAddress,
      enumerationStepsCompleted: this.enumerationStage === 'DETACHED' ? 0 : stageIdx,
      hidModifierMask: this.hidModifierMask,
      hidUsageHex: this.hidUsageHex,
      lastHidReport: this.lastHidReport,
    };
  }

  private runFullEnumeration(context: SimulationContext): void {
    this.enumerationStage = 'CONFIGURED';
    this.assignedAddress = 4;
    this.syncDisplay(context);
    const prof =
      SYNTHETIC_USB_DEVICES.find((d) => d.id === this.selectedDeviceId) ??
      SYNTHETIC_USB_DEVICES[0];
    context.emit('lab:signal-generated', {
      sessionId: context.sessionId,
      deviceId: context.deviceId,
      labId: 'usb',
      summary: `Enumerated ${prof.name} (${prof.vidHex}:${prof.pidHex}) -> Addr 0x04 CONFIGURED`,
      seed: context.prng.initialSeed,
      synthetic: true,
    });
  }

  private syncDisplay(context: SimulationContext): void {
    const prof =
      SYNTHETIC_USB_DEVICES.find((d) => d.id === this.selectedDeviceId) ??
      SYNTHETIC_USB_DEVICES[0];
    context.peripherals.display.writeScreen('USB Architecture Lab', [
      `${prof.vidHex}:${prof.pidHex} (${prof.deviceClass})`,
      `State: ${this.enumerationStage}`,
      this.lastHidReport
        ? `HID: ${this.lastHidReport.reportBytesHex.slice(0, 4).join(' ')}`
        : 'Sandbox Isolated (No Host USB)',
    ]);
  }
}
