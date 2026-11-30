import {
  SimulationError,
  SimulationModuleDescriptor,
  SimulationModuleFactory,
} from '@/core/simulation/types';

interface RegisteredModuleEntry {
  descriptor: SimulationModuleDescriptor;
  factory: SimulationModuleFactory;
}

export class ModuleRegistry {
  private readonly entries = new Map<string, RegisteredModuleEntry>();

  public register(factory: SimulationModuleFactory): SimulationModuleDescriptor {
    const probe = factory();
    const descriptor = probe.descriptor;
    if (this.entries.has(descriptor.id)) {
      throw new SimulationError(
        'DUPLICATE_MODULE_ID',
        `Simulation module "${descriptor.id}" is already registered.`,
        { moduleId: descriptor.id },
      );
    }
    this.entries.set(descriptor.id, { descriptor, factory });
    return descriptor;
  }

  public unregister(moduleId: string): boolean {
    return this.entries.delete(moduleId);
  }

  public has(moduleId: string): boolean {
    return this.entries.has(moduleId);
  }

  public getDescriptor(moduleId: string): SimulationModuleDescriptor {
    const entry = this.entries.get(moduleId);
    if (!entry) {
      throw new SimulationError(
        'MODULE_NOT_FOUND',
        `Simulation module "${moduleId}" is not registered.`,
        { moduleId },
      );
    }
    return entry.descriptor;
  }

  public instantiate(moduleId: string) {
    const entry = this.entries.get(moduleId);
    if (!entry) {
      throw new SimulationError(
        'MODULE_NOT_FOUND',
        `Simulation module "${moduleId}" is not registered.`,
        { moduleId },
      );
    }
    return entry.factory();
  }

  public listAll(): SimulationModuleDescriptor[] {
    return Array.from(this.entries.values()).map((entry) => entry.descriptor);
  }

  public clear(): void {
    this.entries.clear();
  }
}
