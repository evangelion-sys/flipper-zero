import type {
  VirtualServiceName,
  VirtualUserName,
} from '@/core/virtual-os/core/types';
import { formatRwxString } from '@/core/virtual-os/filesystem/Permissions';
import { resolvePosixPath } from '@/core/virtual-os/filesystem/PathResolver';
import type { VirtualOSKernel } from '@/core/virtual-os/core/VirtualOSKernel';

export interface CommandExecutionResult {
  exitCode: number;
  output: string;
  clearTranscript?: boolean;
}

export interface CommandDefinition {
  name: string;
  usage: string;
  summary: string;
  run: (kernel: VirtualOSKernel, args: string[]) => CommandExecutionResult;
}

export const COMMAND_DEFINITIONS: readonly CommandDefinition[] = [
  {
    name: 'help',
    usage: 'help [command]',
    summary: 'List allowlisted commands or describe a command',
    run: (_kernel, args) => {
      if (args[0]) {
        const found = COMMAND_DEFINITIONS.find((c) => c.name === args[0]);
        if (!found) {
          return { exitCode: 1, output: `help: unknown command '${args[0]}'` };
        }
        return { exitCode: 0, output: `${found.name} — ${found.summary}\nUsage: ${found.usage}` };
      }
      const lines = [
        'Flipper One Virtual Shell (Allowlisted Commands Only · Browser-Isolated):',
        ...COMMAND_DEFINITIONS.map((c) => `  ${c.name.padEnd(12, ' ')} ${c.summary}`),
      ];
      return { exitCode: 0, output: lines.join('\n') };
    },
  },
  {
    name: 'clear',
    usage: 'clear',
    summary: 'Clear terminal scrollback transcript',
    run: () => ({ exitCode: 0, output: '', clearTranscript: true }),
  },
  {
    name: 'pwd',
    usage: 'pwd',
    summary: 'Print current virtual working directory',
    run: (kernel) => ({ exitCode: 0, output: kernel.getCwd() }),
  },
  {
    name: 'cd',
    usage: 'cd [path]',
    summary: 'Change current virtual directory',
    run: (kernel, args) => {
      const target = resolvePosixPath(kernel.getCwd(), args[0] ?? '/home/user');
      const entry = kernel.fs.getEntry(target);
      if (!entry) return { exitCode: 1, output: `cd: ${target}: No such file or directory` };
      if (entry.kind !== 'dir') return { exitCode: 1, output: `cd: ${target}: Not a directory` };
      kernel.setCwd(target);
      return { exitCode: 0, output: '' };
    },
  },
  {
    name: 'ls',
    usage: 'ls [-la] [path]',
    summary: 'List virtual directory entries',
    run: (kernel, args) => {
      const longMode = args.some((a) => a.startsWith('-') && a.includes('l'));
      const pathArg = args.find((a) => !a.startsWith('-')) ?? kernel.getCwd();
      const target = resolvePosixPath(kernel.getCwd(), pathArg);
      const res = kernel.fs.listDirectory(target, kernel.getActiveUser());
      if (!res.ok || !res.data) return { exitCode: 1, output: res.error ?? 'ls error' };
      if (res.data.length === 0) return { exitCode: 0, output: '(empty directory)' };
      if (longMode) {
        return {
          exitCode: 0,
          output: res.data
            .map(
              (e) =>
                `${formatRwxString(e.mode, e.kind)} ${e.owner.padEnd(5, ' ')} ${String(e.sizeBytes).padStart(6, ' ')} ${e.name}${e.mountBacked ? ' [VFS]' : ''}`,
            )
            .join('\n'),
        };
      }
      return {
        exitCode: 0,
        output: res.data.map((e) => (e.kind === 'dir' ? `${e.name}/` : e.name)).join('  '),
      };
    },
  },
  {
    name: 'cat',
    usage: 'cat <file>',
    summary: 'Display contents of a virtual file',
    run: (kernel, args) => {
      if (!args[0]) return { exitCode: 1, output: 'Usage: cat <file>' };
      const target = resolvePosixPath(kernel.getCwd(), args[0]);
      const res = kernel.fs.readFile(target, kernel.getActiveUser());
      return res.ok
        ? { exitCode: 0, output: res.data ?? '' }
        : { exitCode: 1, output: res.error ?? 'Read error' };
    },
  },
  {
    name: 'echo',
    usage: 'echo [text...]',
    summary: 'Print text (supports > and >> redirection)',
    run: (_kernel, args) => ({ exitCode: 0, output: args.join(' ') }),
  },
  {
    name: 'touch',
    usage: 'touch <file>',
    summary: 'Create an empty virtual file if missing',
    run: (kernel, args) => {
      if (!args[0]) return { exitCode: 1, output: 'Usage: touch <file>' };
      const target = resolvePosixPath(kernel.getCwd(), args[0]);
      const existing = kernel.fs.getEntry(target);
      if (existing) return { exitCode: 0, output: '' };
      const res = kernel.fs.writeFile(target, '', kernel.getActiveUser(), false);
      if (res.ok) kernel.notifyFileChange(target, 'created');
      return res.ok ? { exitCode: 0, output: '' } : { exitCode: 1, output: res.error ?? 'Error' };
    },
  },
  {
    name: 'mkdir',
    usage: 'mkdir <dir>',
    summary: 'Create a virtual directory',
    run: (kernel, args) => {
      if (!args[0]) return { exitCode: 1, output: 'Usage: mkdir <dir>' };
      const target = resolvePosixPath(kernel.getCwd(), args[0]);
      const res = kernel.fs.createDirectory(target, kernel.getActiveUser());
      if (res.ok) kernel.notifyFileChange(target, 'created');
      return res.ok ? { exitCode: 0, output: '' } : { exitCode: 1, output: res.error ?? 'Error' };
    },
  },
  {
    name: 'rm',
    usage: 'rm <path>',
    summary: 'Remove a virtual file or directory',
    run: (kernel, args) => {
      if (!args[0]) return { exitCode: 1, output: 'Usage: rm <path>' };
      const target = resolvePosixPath(kernel.getCwd(), args[0]);
      const res = kernel.fs.deleteEntry(target, kernel.getActiveUser());
      if (res.ok) kernel.notifyFileChange(target, 'deleted');
      return res.ok
        ? { exitCode: 0, output: `Removed ${target}` }
        : { exitCode: 1, output: res.error ?? 'Remove error' };
    },
  },
  {
    name: 'chmod',
    usage: 'chmod <mode> <path>',
    summary: 'Update simplified POSIX permission mode',
    run: (kernel, args) => {
      if (args.length < 2) return { exitCode: 1, output: 'Usage: chmod <mode> <path>' };
      const target = resolvePosixPath(kernel.getCwd(), args[1]);
      const res = kernel.fs.chmod(target, args[0], kernel.getActiveUser());
      if (res.ok) kernel.notifyFileChange(target, 'chmod');
      return res.ok
        ? { exitCode: 0, output: `Updated permissions on ${target}` }
        : { exitCode: 1, output: res.error ?? 'chmod error' };
    },
  },
  {
    name: 'chown',
    usage: 'chown <user|root> <path>',
    summary: 'Update file owner (root only)',
    run: (kernel, args) => {
      if (args.length < 2) return { exitCode: 1, output: 'Usage: chown <user|root> <path>' };
      const owner = args[0] === 'root' ? 'root' : args[0] === 'user' ? 'user' : null;
      if (!owner) return { exitCode: 1, output: `chown: invalid user '${args[0]}'` };
      const target = resolvePosixPath(kernel.getCwd(), args[1]);
      const res = kernel.fs.chown(target, owner, kernel.getActiveUser());
      if (res.ok) kernel.notifyFileChange(target, 'chown');
      return res.ok
        ? { exitCode: 0, output: `Changed owner of ${target} to ${owner}` }
        : { exitCode: 1, output: res.error ?? 'chown error' };
    },
  },
  {
    name: 'grep',
    usage: 'grep <pattern> <file>',
    summary: 'Search text pattern inside a virtual file',
    run: (kernel, args) => {
      if (args.length < 2) return { exitCode: 1, output: 'Usage: grep <pattern> <file>' };
      const target = resolvePosixPath(kernel.getCwd(), args[1]);
      const res = kernel.fs.grepInFile(target, args[0], kernel.getActiveUser());
      if (!res.ok || !res.data) return { exitCode: 1, output: res.error ?? 'grep error' };
      return res.data.length > 0
        ? { exitCode: 0, output: res.data.join('\n') }
        : { exitCode: 1, output: '(no matches)' };
    },
  },
  {
    name: 'whoami',
    usage: 'whoami',
    summary: 'Display active virtual user',
    run: (kernel) => ({ exitCode: 0, output: kernel.getActiveUser() }),
  },
  {
    name: 'su',
    usage: 'su [user|root]',
    summary: 'Switch active virtual user context',
    run: (kernel, args) => {
      const next: VirtualUserName = args[0] === 'root' ? 'root' : 'user';
      kernel.setActiveUser(next);
      return { exitCode: 0, output: `Switched virtual user context to '${next}'.` };
    },
  },
  {
    name: 'sudo',
    usage: 'sudo <command> [args...]',
    summary: 'Run a single allowlisted virtual command with temporary root privilege',
    run: (kernel, args) => {
      if (args.length === 0) {
        return { exitCode: 1, output: 'Usage: sudo <allowlisted-command> [args...]' };
      }
      const subCmd = args[0];
      if (subCmd === 'sudo') {
        return { exitCode: 1, output: 'sudo: nested sudo is disabled in educational shell.' };
      }
      const target = COMMAND_DEFINITIONS.find((c) => c.name === subCmd);
      if (!target) {
        return {
          exitCode: 127,
          output: `sudo: '${subCmd}' is not in the allowlisted educational command set. Run 'help'.`,
        };
      }
      const prevUser = kernel.getActiveUser();
      kernel.setActiveUser('root');
      try {
        return target.run(kernel, args.slice(1));
      } finally {
        kernel.setActiveUser(prevUser);
      }
    },
  },
  {
    name: 'uname',
    usage: 'uname [-a|-s|-r|-m]',
    summary: 'Print virtual OS & kernel metadata',
    run: (kernel, args) => {
      const host = kernel.getSettings().hostname;
      if (args.includes('-a')) {
        return {
          exitCode: 0,
          output: `FlipperLab-SimOS ${host} 6.1.0-edu-virtual arm64-provisional Browser-Isolated`,
        };
      }
      return { exitCode: 0, output: 'FlipperLab-SimOS (Browser-Isolated)' };
    },
  },
  {
    name: 'hostname',
    usage: 'hostname [new-name]',
    summary: 'Get or set virtual system hostname',
    run: (kernel, args) => {
      if (args[0]) {
        const clean = args[0].trim();
        if (clean.length < 2 || clean.length > 32) {
          return { exitCode: 1, output: 'hostname: must be 2–32 characters.' };
        }
        kernel.updateSettings({ hostname: clean });
      }
      return { exitCode: 0, output: kernel.getSettings().hostname };
    },
  },
  {
    name: 'date',
    usage: 'date',
    summary: 'Show simulated OS clock',
    run: (kernel) => {
      const offset = kernel.getSettings().clockOffsetMinutes;
      const d = new Date(Date.now() + offset * 60_000);
      return { exitCode: 0, output: `${d.toISOString()} (SIM offset ${offset}m)` };
    },
  },
  {
    name: 'uptime',
    usage: 'uptime',
    summary: 'Show virtual uptime and load telemetry',
    run: (kernel) => {
      const sec = Math.max(0, Math.floor((Date.now() - kernel.getBootTimeMs()) / 1000));
      const procs = kernel.processes.listProcesses().length;
      return {
        exitCode: 0,
        output: `up ${sec}s, 1 virtual user, ${procs} active processes, load average: 0.14, 0.12, 0.08`,
      };
    },
  },
  {
    name: 'ps',
    usage: 'ps [aux]',
    summary: 'List active virtual processes',
    run: (kernel) => {
      const header = 'PID   USER   CPU%  MEM   STATUS    COMMAND';
      const rows = kernel.processes.listProcesses().map(
        (p) =>
          `${String(p.pid).padEnd(5, ' ')} ${p.user.padEnd(6, ' ')} ${p.cpuPercent.toFixed(1).padStart(4, ' ')}  ${String(p.memoryMb).padStart(3, ' ')}M  ${p.status.padEnd(9, ' ')} ${p.command}`,
      );
      return { exitCode: 0, output: [header, ...rows].join('\n') };
    },
  },
  {
    name: 'kill',
    usage: 'kill <pid>',
    summary: 'Terminate a non-protected virtual process',
    run: (kernel, args) => {
      const pid = Number.parseInt(args[0] ?? '', 10);
      if (Number.isNaN(pid)) return { exitCode: 1, output: 'Usage: kill <pid>' };
      const res = kernel.stopProcess(pid);
      return res.ok
        ? { exitCode: 0, output: `Sent SIGTERM to PID ${pid} (${res.stopped?.name}).` }
        : { exitCode: 1, output: res.error ?? 'kill error' };
    },
  },
  {
    name: 'free',
    usage: 'free',
    summary: 'Display simulated memory allocation summary',
    run: (kernel) => {
      const latest = kernel.monitor.getLatest();
      const used = latest?.memoryUsedMb ?? 256;
      const total = latest?.memoryTotalMb ?? 2048;
      return {
        exitCode: 0,
        output: `              total        used        free\nMem:          ${total}Mi      ${used}Mi     ${total - used}Mi`,
      };
    },
  },
  {
    name: 'df',
    usage: 'df',
    summary: 'Display virtual filesystem usage',
    run: (kernel) => {
      const u = kernel.fs.getStorageUsage();
      return {
        exitCode: 0,
        output: `Filesystem        UsedBytes   TotalBytes  Entries  Mounted on\nvirtual-rootfs    ${String(u.usedBytes).padEnd(10, ' ')}  ${u.totalBytes}  ${String(u.entryCount).padEnd(7, ' ')}  / (and /mnt/flipper-vfs)`,
      };
    },
  },
  {
    name: 'systemctl',
    usage: 'systemctl <list|status|start|stop|restart> [service]',
    summary: 'Inspect or control virtual system services',
    run: (kernel, args) => {
      const sub = args[0] ?? 'list';
      if (sub === 'list') {
        return {
          exitCode: 0,
          output: kernel.services
            .listServices()
            .map((s) => `${s.name.padEnd(14, ' ')} ${s.status.padEnd(10, ' ')} ${s.description}`)
            .join('\n'),
        };
      }
      const svcName = args[1] as VirtualServiceName | undefined;
      if (!svcName) return { exitCode: 1, output: `Usage: systemctl ${sub} <service>` };
      if (sub === 'status') {
        const svc = kernel.services.getService(svcName);
        if (!svc) return { exitCode: 1, output: `Unit '${svcName}' not found.` };
        return {
          exitCode: 0,
          output: `${svc.name}.service — ${svc.description}\n  Active: ${svc.status}${svc.pid ? ` (PID ${svc.pid})` : ''}`,
        };
      }
      if (sub === 'start' || sub === 'stop' || sub === 'restart') {
        const res = kernel.controlService(svcName, sub);
        return res.ok
          ? { exitCode: 0, output: `${svcName}.service -> ${res.service?.status}` }
          : { exitCode: 1, output: res.error ?? 'systemctl error' };
      }
      return { exitCode: 1, output: `systemctl: unsupported subcommand '${sub}'` };
    },
  },
  {
    name: 'ip',
    usage: 'ip <addr|route>',
    summary: 'Inspect Flipper One virtual interfaces and routing table',
    run: (kernel, args) => {
      const sub = args[0] ?? 'addr';
      const node = kernel.network.getNode('node-flipper-one');
      if (!node) return { exitCode: 1, output: 'No local virtual node found.' };
      if (sub === 'route') {
        const directRoutes = node.interfaces
          .filter((i) => i.up && i.name !== 'lo')
          .map((i) => {
            const sum = kernel.network.getSubnetSummary(i.ipAddress, i.prefixLength);
            return `${sum?.cidr ?? `${i.ipAddress}/${i.prefixLength}`} dev ${i.name} scope link`;
          });
        const configured = node.routes.map(
          (r) => `${r.destinationCidr === '0.0.0.0/0' ? 'default' : r.destinationCidr} via ${r.nextHop} dev ${r.interfaceName} metric ${r.metric}`,
        );
        return { exitCode: 0, output: [...configured, ...directRoutes].join('\n') };
      }
      const lines = node.interfaces.map(
        (i, idx) =>
          `${idx + 1}: ${i.name}: <${i.up ? 'UP,LOWER_UP' : 'DOWN'}> mac ${i.mac}\n    inet ${i.ipAddress}/${i.prefixLength}${i.gateway ? ` gw ${i.gateway}` : ''}\n    inet6 ${i.ipv6Address}/64`,
      );
      return { exitCode: 0, output: lines.join('\n') };
    },
  },
  {
    name: 'ifconfig',
    usage: 'ifconfig',
    summary: 'Legacy alias for `ip addr`',
    run: (kernel, args) => COMMAND_DEFINITIONS.find((c) => c.name === 'ip')!.run(kernel, ['addr', ...args]),
  },
  {
    name: 'ping',
    usage: 'ping <host-or-ip>',
    summary: 'Send synthetic ICMP probes across the Network Studio topology',
    run: (kernel, args) => {
      if (!args[0]) return { exitCode: 1, output: 'Usage: ping <host-or-ip>' };
      const res = kernel.network.ping('node-flipper-one', args[0], 3);
      return { exitCode: res.ok ? 0 : 1, output: res.lines.join('\n') };
    },
  },
  {
    name: 'traceroute',
    usage: 'traceroute <host-or-ip>',
    summary: 'Trace synthetic Layer-3 hops to a virtual host',
    run: (kernel, args) => {
      if (!args[0]) return { exitCode: 1, output: 'Usage: traceroute <host-or-ip>' };
      const res = kernel.network.traceroute('node-flipper-one', args[0]);
      return { exitCode: res.ok ? 0 : 1, output: res.lines.join('\n') };
    },
  },
  {
    name: 'nslookup',
    usage: 'nslookup <hostname> [A|AAAA]',
    summary: 'Query virtual DNS server records',
    run: (kernel, args) => {
      if (!args[0]) return { exitCode: 1, output: 'Usage: nslookup <hostname> [A|AAAA]' };
      const rtype = args[1]?.toUpperCase() === 'AAAA' ? 'AAAA' : 'A';
      const res = kernel.network.resolveDns(args[0], rtype);
      return res.ok
        ? { exitCode: 0, output: `Server:  ${res.serverLabel}\nName:    ${args[0]}\nAddress (${rtype}): ${res.value}` }
        : { exitCode: 1, output: res.error ?? 'DNS lookup failed' };
    },
  },
  {
    name: 'netstat',
    usage: 'netstat',
    summary: 'Summarize active virtual links and synthetic interfaces',
    run: (kernel) => {
      const links = kernel.network.listLinks();
      const lines = links.map(
        (l) => `${l.kind.padEnd(9, ' ')} ${l.nodeAId}:${l.ifaceAName} <-> ${l.nodeBId}:${l.ifaceBName} [${l.up ? 'UP' : 'DOWN'}] ${l.latencyMs}ms`,
      );
      return { exitCode: 0, output: lines.join('\n') };
    },
  },
  {
    name: 'arp',
    usage: 'arp',
    summary: 'Display synthetic IPv4-to-MAC ARP table',
    run: (kernel) => {
      const cache = kernel.network.getSnapshot().arpCache;
      return {
        exitCode: 0,
        output: cache
          .map((e) => `${e.ip.padEnd(16, ' ')} ${e.mac}  ${e.interfaceName} (${e.nodeId})`)
          .join('\n'),
      };
    },
  },
  {
    name: 'iwconfig',
    usage: 'iwconfig',
    summary: 'Display synthetic 802.11 Wi-Fi adapter status',
    run: (kernel) => {
      const snap = kernel.wifi.getSnapshot();
      const ap = snap.accessPoints.find((a) => a.id === snap.connectedApId);
      if (!ap) {
        return {
          exitCode: 0,
          output: 'wlan0     IEEE 802.11-EDU  ESSID:off/any  Mode:Managed  Access Point: Not-Associated',
        };
      }
      return {
        exitCode: 0,
        output: `wlan0     IEEE 802.11-EDU  ESSID:"${ap.ssid}"\n          Mode:Managed  Channel:${ap.channel} (${ap.band})  Access Point: ${ap.bssid}\n          Security:${ap.security}  Signal level=${ap.rssiDbm} dBm`,
      };
    },
  },
  {
    name: 'apt',
    usage: 'apt <list|update|install|remove> [package]',
    summary: 'Manage synthetic educational packages',
    run: (kernel, args) => {
      const sub = args[0] ?? 'list';
      if (sub === 'update') {
        return { exitCode: 0, output: 'Hit:1 virtual://flipper-edu/repo stable InRelease\nSynthetic package index refreshed.' };
      }
      if (sub === 'list') {
        return {
          exitCode: 0,
          output: kernel.packages
            .listPackages()
            .map((p) => `${p.name.padEnd(24, ' ')} ${p.version.padEnd(12, ' ')} [${p.installed ? 'installed' : 'available'}]`)
            .join('\n'),
        };
      }
      if (sub === 'install' && args[1]) {
        const res = kernel.packages.installPackage(args[1]);
        return { exitCode: res.ok ? 0 : 1, output: res.message };
      }
      if (sub === 'remove' && args[1]) {
        const res = kernel.packages.removePackage(args[1]);
        return { exitCode: res.ok ? 0 : 1, output: res.message };
      }
      return { exitCode: 1, output: 'Usage: apt <list|update|install|remove> [package]' };
    },
  },
  {
    name: 'open',
    usage: 'open <app-id>',
    summary: 'Launch a virtual desktop application window',
    run: (kernel, args) => {
      if (!args[0]) return { exitCode: 1, output: 'Usage: open <terminal|file-manager|network-manager|wifi-lab|...>' };
      const res = kernel.openApp(args[0] as never);
      return res.ok
        ? { exitCode: 0, output: `Launched window '${res.window?.title}'.` }
        : { exitCode: 1, output: res.error ?? 'Failed to open app.' };
    },
  },
];

export function listCommandNames(): string[] {
  return COMMAND_DEFINITIONS.map((c) => c.name);
}
