import { DeviceRegistry } from '@/core/simulation/devices/DeviceRegistry';
import { ModuleRegistry } from '@/core/simulation/modules/ModuleRegistry';
import { SimulationSession } from '@/core/simulation/core/SimulationSession';
import { SimulationError } from '@/core/simulation/types';

export class SimulationRegistry {
  public readonly devices = new DeviceRegistry();
  public readonly modules = new ModuleRegistry();
  private readonly sessions = new Map<string, SimulationSession>();

  public addSession(session: SimulationSession): void {
    if (this.sessions.has(session.sessionId)) {
      throw new SimulationError(
        'INVALID_TRANSITION',
        `Session ID "${session.sessionId}" already exists.`,
        { sessionId: session.sessionId },
      );
    }
    this.sessions.set(session.sessionId, session);
  }

  public getSession(sessionId: string): SimulationSession {
    const found = this.sessions.get(sessionId);
    if (!found) {
      throw new SimulationError(
        'SESSION_NOT_FOUND',
        `Simulation session "${sessionId}" does not exist.`,
        { sessionId },
      );
    }
    return found;
  }

  public hasSession(sessionId: string): boolean {
    return this.sessions.has(sessionId);
  }

  public removeSession(sessionId: string): boolean {
    return this.sessions.delete(sessionId);
  }

  public listSessions(): SimulationSession[] {
    return Array.from(this.sessions.values());
  }

  public clearAll(): void {
    this.sessions.clear();
    this.modules.clear();
    this.devices.clear();
  }
}
