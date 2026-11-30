import type { DeviceId, PeripheralKind, VirtualPeripheral } from '@/core/simulation/types';

export type PeripheralChangeNotifier = (
  peripheralId: string,
  kind: PeripheralKind,
  summary: string,
) => void;

export abstract class BaseVirtualPeripheral<TState> implements VirtualPeripheral<TState> {
  public readonly id: string;
  public readonly kind: PeripheralKind;
  public readonly deviceId: DeviceId;
  protected readonly onChange?: PeripheralChangeNotifier;
  protected disposed = false;

  constructor(
    id: string,
    kind: PeripheralKind,
    deviceId: DeviceId,
    onChange?: PeripheralChangeNotifier,
  ) {
    this.id = id;
    this.kind = kind;
    this.deviceId = deviceId;
    this.onChange = onChange;
  }

  public abstract getState(): TState;
  public abstract reset(): void;

  public dispose(): void {
    this.disposed = true;
  }

  protected notifyChange(summary: string): void {
    if (!this.disposed) {
      this.onChange?.(this.id, this.kind, summary);
    }
  }
}
