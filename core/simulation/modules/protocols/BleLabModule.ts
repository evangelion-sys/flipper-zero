import { BaseSimulationModule } from '@/core/simulation/modules/SimulationModule';
import { BLE_VIRTUAL_PERIPHERALS } from '@/core/protocol-labs/fixtures/bleFixtures';
import { SimulationError, type SimulationContext, type SimulationModuleDescriptor } from '@/core/simulation/types';

export interface BleNotificationEvent {
  sequence: number;
  characteristicUuid: string;
  value: string;
  timestampMs: number;
}

export interface BleLabState extends Record<string, unknown> {
  scanning: boolean;
  discoveredIds: string[];
  selectedPeripheralId: string;
  connectionState: 'disconnected' | 'connected';
  notificationsEnabled: boolean;
  readCount: number;
  writeCount: number;
  notificationCount: number;
  characteristicValues: Record<string, string>;
  advertisingEvents: Array<{ id: string; localName: string; rssiDbm: number; channel: number }>;
  notifications: BleNotificationEvent[];
}

export class BleLabModule extends BaseSimulationModule<BleLabState> {
  public readonly descriptor: SimulationModuleDescriptor = {
    id: 'protocol-ble',
    name: 'Bluetooth Low Energy GATT Module',
    version: '1.0.0',
    description:
      'Simulates BLE synthetic advertising events, virtual scanning, GATT characteristic reads/writes, and CCCD notifications.',
    supportedDevices: ['flipper-zero', 'flipper-one'],
    requiredCapabilities: ['ble'],
    capabilityAlternatives: ['bluetooth-dual'],
    requiredPeripherals: ['display'],
    defaultMode: 'interactive',
    syntheticOnly: true,
  };

  private scanning = false;
  private discoveredIds: string[] = [];
  private selectedPeripheralId = BLE_VIRTUAL_PERIPHERALS[0].id;
  private connectionState: 'disconnected' | 'connected' = 'disconnected';
  private notificationsEnabled = false;
  private readCount = 0;
  private writeCount = 0;
  private notificationCount = 0;
  private characteristicValues: Record<string, string> = {};
  private advertisingEvents: Array<{
    id: string;
    localName: string;
    rssiDbm: number;
    channel: number;
  }> = [];
  private notifications: BleNotificationEvent[] = [];

  protected onInitialize(context: SimulationContext): void {
    this.scanning = false;
    this.discoveredIds = [];
    this.selectedPeripheralId = BLE_VIRTUAL_PERIPHERALS[0].id;
    this.connectionState = 'disconnected';
    this.notificationsEnabled = false;
    this.readCount = 0;
    this.writeCount = 0;
    this.notificationCount = 0;
    this.advertisingEvents = [];
    this.notifications = [];
    this.loadCharacteristicDefaults(this.selectedPeripheralId);
    this.syncDisplay(context);
  }

  protected onStart(context: SimulationContext): void {
    this.runAdvertisingScan(context);
    context.scheduleInterval('ble-notify-tick', 950, () => {
      if (!this.running || this.paused) return;
      if (this.connectionState === 'connected' && this.notificationsEnabled) {
        this.emitNotification(context);
      }
    });
  }

  protected onStop(context: SimulationContext): void {
    context.cancelTask('ble-notify-tick');
    this.scanning = false;
  }

  protected onReset(context: SimulationContext): void {
    context.cancelTask('ble-notify-tick');
    this.onInitialize(context);
  }

  public triggerAction(action: string, payload?: Record<string, unknown>): void {
    if (!this.context) return;

    if (action === 'scan') {
      this.runAdvertisingScan(this.context);
      return;
    }

    if (action === 'select-peripheral' && typeof payload?.peripheralId === 'string') {
      const found = BLE_VIRTUAL_PERIPHERALS.find((p) => p.id === payload.peripheralId);
      if (found) {
        if (this.connectionState === 'connected' && this.selectedPeripheralId !== found.id) {
          this.connectionState = 'disconnected';
          this.notificationsEnabled = false;
        }
        this.selectedPeripheralId = found.id;
        this.loadCharacteristicDefaults(found.id);
        this.syncDisplay(this.context);
      }
      return;
    }

    if (action === 'connect') {
      if (!this.discoveredIds.includes(this.selectedPeripheralId)) {
        this.runAdvertisingScan(this.context);
      }
      this.connectionState = 'connected';
      this.context.log('info', `Connected to virtual BLE peripheral ${this.selectedPeripheralId}`);
      this.syncDisplay(this.context);
      return;
    }

    if (action === 'disconnect') {
      this.connectionState = 'disconnected';
      this.notificationsEnabled = false;
      this.context.log('info', 'Disconnected virtual BLE GATT link');
      this.syncDisplay(this.context);
      return;
    }

    if (action === 'read-characteristic' && typeof payload?.uuid === 'string') {
      this.assertConnected();
      const charDef = this.findCharacteristicDef(payload.uuid);
      if (!charDef || !charDef.properties.includes('read')) {
        throw new SimulationError(
          'INVALID_PERIPHERAL_INPUT',
          `Characteristic "${payload.uuid}" does not support READ operations.`,
          { uuid: payload.uuid },
        );
      }
      this.readCount += 1;
      const val = this.characteristicValues[charDef.uuid] ?? charDef.initialValue;
      this.context.log('info', `GATT READ ${charDef.uuid} (${charDef.name}) -> "${val}"`);
      this.syncDisplay(this.context);
      return;
    }

    if (action === 'write-characteristic' && typeof payload?.uuid === 'string') {
      this.assertConnected();
      const charDef = this.findCharacteristicDef(payload.uuid);
      if (!charDef || !charDef.properties.includes('write')) {
        throw new SimulationError(
          'INVALID_PERIPHERAL_INPUT',
          `Characteristic "${payload.uuid}" does not support WRITE operations.`,
          { uuid: payload.uuid },
        );
      }
      const nextValue = typeof payload.value === 'string' ? payload.value.trim() : '';
      if (
        charDef.allowedWriteValues &&
        charDef.allowedWriteValues.length > 0 &&
        !charDef.allowedWriteValues.includes(nextValue)
      ) {
        throw new SimulationError(
          'INVALID_PERIPHERAL_INPUT',
          `Value "${nextValue}" is outside the allowed educational values [${charDef.allowedWriteValues.join(', ')}] for ${charDef.uuid}.`,
          { uuid: charDef.uuid, nextValue },
        );
      }
      this.characteristicValues[charDef.uuid] = nextValue;
      this.writeCount += 1;
      this.context.log('info', `GATT WRITE ${charDef.uuid} <- "${nextValue}"`);
      this.syncDisplay(this.context);
      return;
    }

    if (action === 'toggle-notifications') {
      this.assertConnected();
      const next =
        typeof payload?.enabled === 'boolean' ? payload.enabled : !this.notificationsEnabled;
      this.notificationsEnabled = next;
      this.context.log('info', `BLE CCCD notifications ${next ? 'enabled' : 'disabled'}`);
      if (next) {
        this.emitNotification(this.context);
      }
      this.syncDisplay(this.context);
      return;
    }

    if (action === 'emit-notification') {
      this.assertConnected();
      if (!this.notificationsEnabled) {
        this.notificationsEnabled = true;
      }
      this.emitNotification(this.context);
      this.syncDisplay(this.context);
    }
  }

  public getState(): BleLabState {
    return {
      scanning: this.scanning,
      discoveredIds: [...this.discoveredIds],
      selectedPeripheralId: this.selectedPeripheralId,
      connectionState: this.connectionState,
      notificationsEnabled: this.notificationsEnabled,
      readCount: this.readCount,
      writeCount: this.writeCount,
      notificationCount: this.notificationCount,
      characteristicValues: { ...this.characteristicValues },
      advertisingEvents: [...this.advertisingEvents],
      notifications: [...this.notifications],
    };
  }

  private runAdvertisingScan(context: SimulationContext): void {
    this.scanning = true;
    this.discoveredIds = BLE_VIRTUAL_PERIPHERALS.map((p) => p.id);
    const channels = [37, 38, 39];
    this.advertisingEvents = BLE_VIRTUAL_PERIPHERALS.map((p, idx) => ({
      id: p.id,
      localName: p.localName,
      rssiDbm: p.rssiDbm + context.prng.nextInt(-3, 3),
      channel: channels[idx % channels.length],
    }));

    context.emit('lab:signal-generated', {
      sessionId: context.sessionId,
      deviceId: context.deviceId,
      labId: 'ble',
      summary: `Discovered ${this.discoveredIds.length} synthetic BLE advertising peripherals`,
      seed: context.prng.initialSeed,
      synthetic: true,
    });
    context.log('info', `BLE virtual scan captured ${this.discoveredIds.length} advertising PDUs`);
    this.syncDisplay(context);
  }

  private emitNotification(context: SimulationContext): void {
    const peripheral =
      BLE_VIRTUAL_PERIPHERALS.find((p) => p.id === this.selectedPeripheralId) ??
      BLE_VIRTUAL_PERIPHERALS[0];
    const notifyChar = peripheral.services
      .flatMap((s) => s.characteristics)
      .find((c) => c.properties.includes('notify'));
    if (!notifyChar) return;

    this.notificationCount += 1;
    let nextVal = notifyChar.initialValue;
    if (notifyChar.uuid === '0x2A6E') {
      const temp = (22.5 + context.prng.nextFloat(0, 3.2)).toFixed(1);
      nextVal = `${temp} C`;
    } else if (notifyChar.uuid === '0x2A37') {
      const bpm = context.prng.nextInt(68, 84);
      nextVal = `${bpm} bpm`;
    } else if (notifyChar.uuid === '0x2A19') {
      nextVal = `${Math.max(40, 88 - this.notificationCount)}%`;
    }

    this.characteristicValues[notifyChar.uuid] = nextVal;
    this.notifications = [
      {
        sequence: this.notificationCount,
        characteristicUuid: notifyChar.uuid,
        value: nextVal,
        timestampMs: context.getVirtualTimeMs(),
      },
      ...this.notifications.slice(0, 19),
    ];

    context.log('info', `BLE NOTIFY ${notifyChar.uuid}: ${nextVal}`);
  }

  private loadCharacteristicDefaults(peripheralId: string): void {
    const peripheral =
      BLE_VIRTUAL_PERIPHERALS.find((p) => p.id === peripheralId) ?? BLE_VIRTUAL_PERIPHERALS[0];
    const map: Record<string, string> = {};
    for (const service of peripheral.services) {
      for (const ch of service.characteristics) {
        map[ch.uuid] = ch.initialValue;
      }
    }
    this.characteristicValues = map;
  }

  private findCharacteristicDef(uuid: string) {
    const peripheral =
      BLE_VIRTUAL_PERIPHERALS.find((p) => p.id === this.selectedPeripheralId) ??
      BLE_VIRTUAL_PERIPHERALS[0];
    return peripheral.services.flatMap((s) => s.characteristics).find((c) => c.uuid === uuid);
  }

  private assertConnected(): void {
    if (this.connectionState !== 'connected') {
      throw new SimulationError(
        'INVALID_PERIPHERAL_INPUT',
        'Virtual BLE GATT operations require an active virtual connection first.',
        { peripheralId: this.selectedPeripheralId },
      );
    }
  }

  private syncDisplay(context: SimulationContext): void {
    const peripheral =
      BLE_VIRTUAL_PERIPHERALS.find((p) => p.id === this.selectedPeripheralId) ??
      BLE_VIRTUAL_PERIPHERALS[0];
    context.peripherals.display.writeScreen('BLE GATT Lab (Sim)', [
      `Target: ${peripheral.localName}`,
      `Link: ${this.connectionState.toUpperCase()} · Notify: ${this.notificationsEnabled ? 'ON' : 'OFF'}`,
      `R:${this.readCount} W:${this.writeCount} N:${this.notificationCount}`,
    ]);
  }
}
