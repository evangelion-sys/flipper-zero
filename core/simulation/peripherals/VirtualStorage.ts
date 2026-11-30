import { createSeedFsNodes } from '@/core/filesystem/seedData';
import type { FsNode } from '@/core/filesystem/types';
import {
  computeByteSize,
  createTextFile as vfsCreateTextFile,
  deleteNode as vfsDeleteNode,
  getTotalStorageBytes,
  listDirectory as vfsListDirectory,
  updateFileContent as vfsUpdateFileContent,
} from '@/core/filesystem/vfsService';
import {
  DeviceId,
  SimulationError,
  StorageBridgeAdapter,
  StoragePeripheralState,
} from '@/core/simulation/types';
import { BaseVirtualPeripheral, PeripheralChangeNotifier } from '@/core/simulation/peripherals/VirtualPeripheral';

export class VirtualStorage extends BaseVirtualPeripheral<StoragePeripheralState> {
  private readonly capacityBytes: number;
  private nodes: FsNode[];
  private readonly adapter?: StorageBridgeAdapter;
  private lastOperation: string | null = null;

  constructor(
    deviceId: DeviceId,
    onChange?: PeripheralChangeNotifier,
    adapter?: StorageBridgeAdapter,
  ) {
    super(`storage-${deviceId}`, 'storage', deviceId, onChange);
    this.capacityBytes = deviceId === 'flipper-zero' ? 262144 : 1048576;
    this.adapter = adapter;
    this.nodes = adapter ? adapter.readNodes() : createSeedFsNodes();
  }

  private getCurrentNodes(): FsNode[] {
    if (this.adapter) {
      this.nodes = this.adapter.readNodes();
    }
    return this.nodes;
  }

  private commitNodes(nextNodes: FsNode[], operation: string): void {
    this.nodes = nextNodes;
    this.lastOperation = operation;
    this.adapter?.writeNodes(nextNodes);
    this.notifyChange(operation);
  }

  public getState(): StoragePeripheralState {
    const current = this.getCurrentNodes();
    return {
      capacityBytes: this.capacityBytes,
      usedBytes: getTotalStorageBytes(current),
      nodeCount: current.length,
      lastOperation: this.lastOperation,
      nodes: [...current],
    };
  }

  public listDirectory(parentId = 'root'): FsNode[] {
    return vfsListDirectory(this.getCurrentNodes(), parentId);
  }

  public createTextFile(parentId: string, name: string, content: string): FsNode {
    const current = this.getCurrentNodes();
    const projectedBytes = getTotalStorageBytes(current) + computeByteSize(content);
    if (projectedBytes > this.capacityBytes) {
      throw new SimulationError(
        'STORAGE_LIMIT_EXCEEDED',
        `Cannot write "${name}": virtual device storage quota (${this.capacityBytes} bytes) exceeded.`,
        { deviceId: this.deviceId, projectedBytes, capacityBytes: this.capacityBytes },
      );
    }

    const result = vfsCreateTextFile(current, parentId, name, content);
    if (!result.ok || !result.data) {
      throw new SimulationError(
        'PERIPHERAL_ERROR',
        result.error ?? `Failed to create virtual file "${name}".`,
        { parentId, name },
      );
    }

    const created = result.data[result.data.length - 1];
    this.commitNodes(result.data, `Created ${name} (${created.sizeBytes} B)`);
    return created;
  }

  public updateFileContent(fileId: string, content: string): FsNode {
    const current = this.getCurrentNodes();
    const existing = current.find((node) => node.id === fileId);
    const prevSize = existing?.sizeBytes ?? 0;
    const nextSize = computeByteSize(content);
    const projectedBytes = getTotalStorageBytes(current) - prevSize + nextSize;

    if (projectedBytes > this.capacityBytes) {
      throw new SimulationError(
        'STORAGE_LIMIT_EXCEEDED',
        `Cannot update file: virtual device storage quota (${this.capacityBytes} bytes) exceeded.`,
        { deviceId: this.deviceId, projectedBytes, capacityBytes: this.capacityBytes },
      );
    }

    const result = vfsUpdateFileContent(current, fileId, content);
    if (!result.ok || !result.data) {
      throw new SimulationError(
        'PERIPHERAL_ERROR',
        result.error ?? 'Failed to update virtual file.',
        { fileId },
      );
    }

    const updated = result.data.find((node) => node.id === fileId);
    if (!updated) {
      throw new SimulationError('PERIPHERAL_ERROR', 'Updated file missing from VFS tree.', { fileId });
    }

    this.commitNodes(result.data, `Updated ${updated.name} (${updated.sizeBytes} B)`);
    return updated;
  }

  public deleteNode(nodeId: string): void {
    const current = this.getCurrentNodes();
    const target = current.find((node) => node.id === nodeId);
    const result = vfsDeleteNode(current, nodeId);
    if (!result.ok || !result.data) {
      throw new SimulationError(
        'PERIPHERAL_ERROR',
        result.error ?? 'Failed to delete virtual file entry.',
        { nodeId },
      );
    }
    this.commitNodes(result.data, `Deleted ${target?.name ?? nodeId}`);
  }

  public reset(): void {
    const seed = createSeedFsNodes();
    this.commitNodes(seed, 'Reset virtual filesystem to seed snapshot');
  }
}
