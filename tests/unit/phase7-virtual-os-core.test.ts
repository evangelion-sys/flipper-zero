import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { SimulationEngine } from '@/core/simulation';
import { createSeedFsNodes } from '@/core/filesystem/seedData';
import type { FsNode } from '@/core/filesystem/types';
import { VirtualOSKernel } from '@/core/virtual-os/core/VirtualOSKernel';
import { VIRTUAL_OS_CHALLENGES } from '@/core/virtual-os/curriculum/VirtualOSCurriculum';
import { WindowManager } from '@/core/virtual-os/desktop/WindowManager';
import { parseShellCommand } from '@/core/virtual-os/terminal/CommandParser';

describe('Phase 7 Virtual OS & Network Laboratory Core', () => {
  let vfsNodes: FsNode[];
  let kernel: VirtualOSKernel;

  beforeEach(() => {
    vfsNodes = createSeedFsNodes();
    kernel = new VirtualOSKernel({
      vfsBridge: {
        readNodes: () => vfsNodes,
        writeNodes: (next) => {
          vfsNodes = next;
        },
      },
    });
  });

  it('manages desktop windows with single-instance rules, minimize, maximize, and close', () => {
    const wm = new WindowManager();
    const term1 = wm.openApp('terminal');
    const term2 = wm.openApp('terminal');
    expect(term1.ok).toBe(true);
    expect(term2.ok).toBe(true);
    expect(wm.getState().windows.length).toBe(2); // terminal allows multiple instances

    const fm1 = wm.openApp('file-manager');
    const fm2 = wm.openApp('file-manager');
    expect(fm1.ok).toBe(true);
    expect(fm2.reused).toBe(true); // file-manager is single-instance
    expect(wm.getState().windows.filter((w) => w.appId === 'file-manager').length).toBe(1);

    wm.minimizeWindow(fm1.window!.windowId);
    expect(wm.getState().windows.find((w) => w.windowId === fm1.window!.windowId)?.minimized).toBe(
      true,
    );

    wm.toggleMaximizeWindow(term1.window!.windowId);
    expect(
      wm.getState().windows.find((w) => w.windowId === term1.window!.windowId)?.maximized,
    ).toBe(true);

    const closed = wm.closeWindow(term2.window!.windowId);
    expect(closed?.windowId).toBe(term2.window!.windowId);
    expect(wm.getState().windows.length).toBe(2);
  });

  it('bridges Phase 2 Virtual Filesystem at /mnt/flipper-vfs and enforces POSIX permissions', () => {
    const mounted = kernel.fs.listDirectory('/mnt/flipper-vfs', 'user');
    expect(mounted.ok).toBe(true);
    expect(mounted.data?.some((e) => e.name === 'samples')).toBe(true);

    // Create file via Virtual OS inside /mnt/flipper-vfs -> reflects back in Phase 2 vfsNodes
    const writeMount = kernel.fs.writeFile('/mnt/flipper-vfs/notes/phase7_test.txt', 'hello vfs', 'user');
    expect(writeMount.ok).toBe(true);
    expect(vfsNodes.some((n) => n.name === 'phase7_test.txt')).toBe(true);

    // Unprivileged user cannot read 0600 root file
    const rootReadAsUser = kernel.fs.readFile('/root/admin-policy.txt', 'user');
    expect(rootReadAsUser.ok).toBe(false);

    // Switching to virtual root succeeds
    const rootReadAsRoot = kernel.fs.readFile('/root/admin-policy.txt', 'root');
    expect(rootReadAsRoot.ok).toBe(true);

    // chmod + chown
    kernel.fs.writeFile('/home/user/run.sh', '#!/bin/vsh\n', 'user');
    const chmodRes = kernel.fs.chmod('/home/user/run.sh', '750', 'user');
    expect(chmodRes.ok).toBe(true);
    expect(chmodRes.data?.mode).toBe(0o750);

    expect(kernel.fs.chown('/home/user/run.sh', 'root', 'user').ok).toBe(false);
    expect(kernel.fs.chown('/home/user/run.sh', 'root', 'root').ok).toBe(true);
  });

  it('blocks shell injection metacharacters and executes allowlisted commands cleanly', () => {
    expect(parseShellCommand('ls && rm -rf /').ok).toBe(false);
    expect(parseShellCommand('echo $(whoami)').ok).toBe(false);
    expect(parseShellCommand('cat /etc/passwd | grep root').ok).toBe(false);
    expect(parseShellCommand('ls `pwd`').ok).toBe(false);

    const badCmd = kernel.executeShellCommand('curl https://example.com');
    expect(badCmd.exitCode).toBe(127);

    const catOs = kernel.executeShellCommand('cat /etc/os-release');
    expect(catOs.exitCode).toBe(0);
    expect(catOs.output).toContain('FlipperLab-SimOS');

    const mk = kernel.executeShellCommand('mkdir /home/user/network-notes');
    expect(mk.exitCode).toBe(0);
    const echoWrite = kernel.executeShellCommand('echo gateway-ok > /home/user/network-notes/status.txt');
    expect(echoWrite.exitCode).toBe(0);
    const catBack = kernel.executeShellCommand('cat /home/user/network-notes/status.txt');
    expect(catBack.output).toContain('gateway-ok');

    // Tab autocomplete
    const comp = kernel.shell.autocomplete('syst', kernel);
    expect(comp).toContain('systemctl');

    // Service lifecycle & networking dependency guards
    const stopLog = kernel.controlService('syslog', 'stop');
    expect(stopLog.ok).toBe(true);
    expect(kernel.services.isServiceActive('syslog')).toBe(false);
    expect(kernel.controlService('syslog', 'restart').ok).toBe(true);
    expect(kernel.services.isServiceActive('syslog')).toBe(true);

    const stopNet = kernel.executeShellCommand('systemctl stop networking');
    expect(stopNet.exitCode).toBe(0);
    const pingWhileDown = kernel.executeShellCommand('ping fileserver.lab.local');
    expect(pingWhileDown.exitCode).toBe(1);
    const startNet = kernel.executeShellCommand('systemctl start networking');
    expect(startNet.exitCode).toBe(0);
  });

  it('validates processes, apt packages, network topology, DHCP/DNS/Routing/Firewall, and packet capture', () => {
    // Protected PID cannot be killed
    const killInit = kernel.executeShellCommand('kill 1');
    expect(killInit.exitCode).toBe(1);

    // Essential preinstalled package cannot be removed; optional package installs & removes
    expect(kernel.packages.removePackage('flipper-terminal').ok).toBe(false);
    expect(kernel.packages.installPackage('cidr-subnet-calc').ok).toBe(true);

    // Ping across campus LAN router to fileserver.lab.local
    const pingRes = kernel.network.ping('node-flipper-one', 'fileserver.lab.local', 3);
    expect(pingRes.ok).toBe(true);
    expect(pingRes.received).toBe(3);
    expect(kernel.network.listPackets().length).toBeGreaterThan(0);

    // Fault Lab: Subnet Mismatch -> initially fails -> fix IP/gateway -> succeeds
    kernel.loadTopology('fault-subnet');
    const failPing = kernel.network.ping('node-flipper-one', '10.10.0.20', 2);
    expect(failPing.ok).toBe(false);

    kernel.network.configureInterface('node-flipper-one', 'eth0', {
      ipCidr: '10.10.0.10/24',
      gateway: '10.10.0.1',
    });
    const fixedPing = kernel.network.ping('node-flipper-one', '10.10.0.20', 2);
    expect(fixedPing.ok).toBe(true);

    const subnetChallenge = VIRTUAL_OS_CHALLENGES.find((c) => c.id === 'os-ch-7-fix-subnet-fault')!;
    expect(subnetChallenge.validate(kernel).passed).toBe(true);

    // Fault Lab: Firewall Drop -> initially dropped -> disable deny rule -> succeeds
    kernel.loadTopology('fault-firewall');
    const fwBlocked = kernel.network.ping('node-flipper-one', '10.10.0.20', 2);
    expect(fwBlocked.ok).toBe(false);
    expect(fwBlocked.reason?.toLowerCase()).toContain('blocks inbound icmp');
    expect(kernel.network.listPackets()[0]?.deliveryStatus).toBe('dropped-firewall');

    kernel.network.toggleFirewallRule('node-server-files', 'fw-fault-deny-icmp');
    const fwAllowed = kernel.network.ping('node-flipper-one', '10.10.0.20', 2);
    expect(fwAllowed.ok).toBe(true);

    const fwChallenge = VIRTUAL_OS_CHALLENGES.find((c) => c.id === 'os-ch-9-firewall-unblock')!;
    expect(fwChallenge.validate(kernel).passed).toBe(true);
  });

  it('models synthetic Wi-Fi interference and configures channels cleanly', () => {
    kernel.wifi.selectAp('ap-lab-neighbor');
    const beforeInterference = kernel.wifi.computeInterferenceScore();

    const res = kernel.wifi.configureAp('ap-lab-neighbor', { channel: 36 });
    expect(res.ok).toBe(true);
    expect(kernel.wifi.computeInterferenceScore()).toBeLessThan(beforeInterference);
  });
});

describe('Phase 7 VirtualOSModule Integration with SimulationEngine', () => {
  let engine: SimulationEngine;

  beforeEach(() => {
    engine = new SimulationEngine({ maxEventListeners: 30, maxLogEntries: 200 });
    engine.initialize();
  });

  afterEach(async () => {
    if (!engine.isDisposed()) {
      await engine.dispose();
    }
  });

  it('rejects Flipper Zero for virtual-os-network and runs cleanly on Flipper One with typed events & cleanup', async () => {
    const zeroCompat = engine.checkCompatibility('flipper-zero', 'virtual-os-network');
    expect(zeroCompat.compatible).toBe(false);

    const oneCompat = engine.checkCompatibility('flipper-one', 'virtual-os-network');
    expect(oneCompat.compatible).toBe(true);

    const events: string[] = [];
    const unsubCmd = engine.subscribe('os:command-executed', () => events.push('cmd'));
    const unsubPkt = engine.subscribe('net:packet-generated', () => events.push('pkt'));

    const session = await engine.createSession({
      deviceId: 'flipper-one',
      moduleId: 'virtual-os-network',
      seed: 42,
    });
    await engine.startSession(session.sessionId);

    await engine.triggerSessionAction(session.sessionId, 'open-app', { appId: 'terminal' });
    await engine.triggerSessionAction(session.sessionId, 'run-command', { command: 'ip addr' });
    await engine.triggerSessionAction(session.sessionId, 'ping', { target: '10.10.0.20' });

    const snap = engine.getSession(session.sessionId).getSnapshot();
    expect(snap.moduleState.openWindowCount).toBe(1);
    expect(Number(snap.moduleState.packetCount)).toBeGreaterThan(0);
    expect(events).toContain('cmd');
    expect(events).toContain('pkt');

    unsubCmd();
    unsubPkt();
    await engine.disposeSession(session.sessionId);
    expect(engine.listSessions().length).toBe(0);
    expect(engine.getSnapshot().metrics.activeListeners).toBe(0);
  });
});
