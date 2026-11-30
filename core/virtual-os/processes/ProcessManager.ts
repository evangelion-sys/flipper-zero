import type {
  VirtualOSAppId,
  VirtualProcess,
  VirtualUserName,
} from '@/core/virtual-os/core/types';

export class ProcessManager {
  private processes: VirtualProcess[] = [];
  private nextPid = 100;

  constructor() {
    this.reset();
  }

  public reset(): void {
    const now = Date.now();
    this.nextPid = 100;
    this.processes = [
      {
        pid: 1,
        ppid: 0,
        user: 'root',
        name: 'systemd-sim',
        command: '/sbin/init --virtual-os',
        status: 'running',
        cpuPercent: 0.4,
        memoryMb: 18,
        protectedSystem: true,
        startedAtMs: now,
      },
      {
        pid: 42,
        ppid: 1,
        user: 'root',
        name: 'net-engine',
        command: '/usr/sbin/net-sim-daemon',
        status: 'sleeping',
        cpuPercent: 0.7,
        memoryMb: 24,
        protectedSystem: true,
        startedAtMs: now,
      },
      {
        pid: 58,
        ppid: 1,
        user: 'user',
        name: 'flipper-wm',
        command: '/usr/bin/flipper-desktop-wm',
        status: 'running',
        cpuPercent: 1.6,
        memoryMb: 64,
        protectedSystem: true,
        startedAtMs: now,
      },
    ];
  }

  public listProcesses(): VirtualProcess[] {
    return this.processes.map((p) => ({ ...p }));
  }

  public startProcess(opts: {
    name: string;
    command: string;
    user: VirtualUserName;
    linkedAppId?: VirtualOSAppId;
    linkedWindowId?: string;
    cpuPercent?: number;
    memoryMb?: number;
  }): VirtualProcess {
    this.nextPid += 1;
    const proc: VirtualProcess = {
      pid: this.nextPid,
      ppid: 58,
      user: opts.user,
      name: opts.name,
      command: opts.command,
      status: 'running',
      cpuPercent: opts.cpuPercent ?? 1.8,
      memoryMb: opts.memoryMb ?? 32,
      protectedSystem: false,
      linkedAppId: opts.linkedAppId,
      linkedWindowId: opts.linkedWindowId,
      startedAtMs: Date.now(),
    };
    this.processes.push(proc);
    return { ...proc };
  }

  public stopProcess(pid: number): {
    ok: boolean;
    stopped?: VirtualProcess;
    error?: string;
  } {
    const idx = this.processes.findIndex((p) => p.pid === pid);
    if (idx === -1) {
      return { ok: false, error: `kill: (${pid}) - No such process` };
    }
    const target = this.processes[idx];
    if (target.protectedSystem || pid <= 60) {
      return { ok: false, error: `kill: (${pid}) - Refusing to terminate protected system process '${target.name}'` };
    }
    this.processes.splice(idx, 1);
    return { ok: true, stopped: { ...target } };
  }

  public stopByWindowId(windowId: string): VirtualProcess | null {
    const target = this.processes.find((p) => p.linkedWindowId === windowId);
    if (!target) return null;
    this.processes = this.processes.filter((p) => p.pid !== target.pid);
    return { ...target };
  }

  public jitterSample(tickSeed: number): void {
    this.processes = this.processes.map((p, idx) => {
      const wave = ((tickSeed + idx * 7) % 5) * 0.25;
      const base = p.protectedSystem ? 0.5 : 1.4;
      return {
        ...p,
        cpuPercent: Number((base + wave).toFixed(1)),
      };
    });
  }
}
