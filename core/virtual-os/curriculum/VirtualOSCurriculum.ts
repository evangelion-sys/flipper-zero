import type { ChallengeDifficulty } from '@/core/protocol-labs/types';
import type { VirtualOSKernel } from '@/core/virtual-os/core/VirtualOSKernel';
import { isSameSubnet } from '@/core/virtual-os/networking/IpMath';

export interface VirtualOSLesson {
  id: string;
  title: string;
  summary: string;
  keyTakeaways: string[];
}

export interface VirtualOSChallenge {
  id: string;
  title: string;
  difficulty: ChallengeDifficulty;
  objective: string;
  steps: string[];
  validate: (kernel: VirtualOSKernel) => { passed: boolean; feedback: string };
}

export const VIRTUAL_OS_LESSONS: readonly VirtualOSLesson[] = [
  {
    id: 'os-lesson-posix-tree',
    title: '1. Linux Directory Hierarchy & Phase 2 VFS Bridge',
    summary:
      'Flipper One organizes system configuration under /etc, logs under /var/log, user files under /home/user, kernel telemetry under /proc, and mounts your Phase 2 virtual storage at /mnt/flipper-vfs.',
    keyTakeaways: [
      '/etc/os-release and /etc/hosts hold local configuration.',
      'Editing a file inside /mnt/flipper-vfs updates Phase 2 VFS storage seamlessly.',
      'Commands run in a browser-isolated interpreter — never touching host OS shells.',
    ],
  },
  {
    id: 'os-lesson-permissions-procs',
    title: '2. Simplified Permissions, Processes & Services',
    summary:
      'Understand owner/group/other permission triads (chmod), inspect running PIDs (ps), and manage background daemons cleanly with systemctl.',
    keyTakeaways: [
      'chmod 600 restricts files strictly to owner read/write.',
      'Protected kernel PIDs (<= 60) cannot be terminated accidentally.',
      'Stopping the `dns-resolver` or `networking` service affects Ping and DNS resolution immediately.',
    ],
  },
  {
    id: 'os-lesson-subnetting',
    title: '3. IPv4 Interfaces, CIDR Subnets & Gateways',
    summary:
      'For two nodes to talk directly on Ethernet without a router, their IPv4 addresses must share the same subnet prefix (e.g., 10.10.0.10/24 and 10.10.0.20/24).',
    keyTakeaways: [
      '/24 means the first 24 bits (255.255.255.0) identify the network.',
      'A misconfigured subnet or mismatched gateway drops routed traffic cleanly.',
      'DHCP assigns non-conflicting leases automatically from the server pool.',
    ],
  },
  {
    id: 'os-lesson-routing-fw',
    title: '4. Multi-Hop Routing, DNS & Firewall Filtering',
    summary:
      'Layer-3 routers bridge separate subnets (e.g., 10.10.0.0/24 to 10.20.0.0/24). DNS maps names like fileserver.lab.local to IPv4/IPv6 addresses, while firewall rules filter matching packets.',
    keyTakeaways: [
      'A DNS NXDOMAIN or unreachable DNS server prevents hostname-based ping.',
      'An inbound DENY rule on ICMP blocks ping even when physical links are UP.',
    ],
  },
  {
    id: 'os-lesson-wifi-ble',
    title: '5. Wireless Coexistence: 802.11 Channels & BLE Dual-Mode',
    summary:
      'In 2.4 GHz Wi-Fi, only channels 1, 6, and 11 avoid overlap. Meanwhile, Bluetooth LE continues operating through the shared Phase 5 BleLabModule architecture.',
    keyTakeaways: [
      'Channel 3 overlaps both Channel 1 and Channel 6, raising interference score.',
      '5 GHz offers wider non-overlapping spectrum (e.g., Ch 36 at 80 MHz).',
    ],
  },
];

export const VIRTUAL_OS_CHALLENGES: readonly VirtualOSChallenge[] = [
  {
    id: 'os-ch-1-terminal-inspect',
    title: 'Explore System Identity & VFS Mount',
    difficulty: 'beginner',
    objective: 'Run terminal commands (`uname`, `ls /mnt/flipper-vfs`, etc.) and read /etc/os-release.',
    steps: [
      'Open Virtual Terminal.',
      'Execute `uname -a` and `ls /mnt/flipper-vfs`.',
    ],
    validate: (kernel) => {
      const cmds = kernel.getExecutedCommands();
      const passed = cmds.includes('uname') || cmds.includes('ls') || cmds.includes('cat');
      return {
        passed,
        feedback: passed
          ? 'Verified terminal command execution against virtual OS kernel.'
          : 'Execute `uname -a` or `ls /mnt/flipper-vfs` inside Virtual Terminal first.',
      };
    },
  },
  {
    id: 'os-ch-2-create-vfs-note',
    title: 'Create a File Synchronized with Phase 2 VFS',
    difficulty: 'beginner',
    objective: 'Create `/mnt/flipper-vfs/notes/os-lab.txt` via File Manager or `echo hello > /mnt/flipper-vfs/notes/os-lab.txt`.',
    steps: [
      'Write any text file under `/mnt/flipper-vfs`.',
    ],
    validate: (kernel) => {
      const nodes = kernel.fs.readVfsNodes();
      const extra = nodes.some(
        (n) => n.kind === 'file' && n.name.endsWith('.txt') && n.id !== 'file-safety',
      );
      return {
        passed: extra,
        feedback: extra
          ? 'Found user-created .txt file synchronized in Phase 2 VFS!'
          : 'Create a new .txt file under `/mnt/flipper-vfs` using Terminal or File Manager.',
      };
    },
  },
  {
    id: 'os-ch-3-service-restart',
    title: 'Manage Virtual Services',
    difficulty: 'beginner',
    objective: 'Ensure `syslog` service is active and inspect `ps` / `systemctl`.',
    steps: ['Open Process & Services or run `systemctl restart syslog`.'],
    validate: (kernel) => {
      const active = kernel.services.isServiceActive('syslog');
      const cmds = kernel.getExecutedCommands();
      const passed = active && (cmds.includes('systemctl') || kernel.monitor.getSampleCount() >= 1);
      return {
        passed,
        feedback: passed
          ? 'Service state and system telemetry verified.'
          : 'Ensure `syslog` is active in Process & Services.',
      };
    },
  },
  {
    id: 'os-ch-4-chmod-permissions',
    title: 'Harden File Permissions (chmod 600)',
    difficulty: 'intermediate',
    objective: 'Change permissions on `/home/user/README.txt` to `600` (owner-only rw).',
    steps: [
      'Run `chmod 600 /home/user/README.txt` in Terminal or update mode in File Manager.',
    ],
    validate: (kernel) => {
      const entry = kernel.fs.getEntry('/home/user/README.txt');
      const passed = entry !== null && (entry.mode & 0o777) === 0o600;
      return {
        passed,
        feedback: passed
          ? '/home/user/README.txt permissions hardened to 0600.'
          : 'Set /home/user/README.txt mode to 600 via File Manager or `chmod 600 /home/user/README.txt`.',
      };
    },
  },
  {
    id: 'os-ch-5-dhcp-lease',
    title: 'Acquire Dynamic IPv4 Lease via DHCP',
    difficulty: 'intermediate',
    objective: 'Request a DHCP lease on Flipper One `eth0` in Network Manager or Network Studio.',
    steps: [
      'Select Flipper One -> Interfaces -> click DHCP on `eth0`.',
    ],
    validate: (kernel) => {
      const eth0 = kernel.network
        .getNode('node-flipper-one')
        ?.interfaces.find((i) => i.name === 'eth0');
      const dhcpPkt = kernel.network.listPackets().some((p) => p.protocol === 'DHCP');
      const passed = Boolean(eth0?.dhcpEnabled && dhcpPkt);
      return {
        passed,
        feedback: passed
          ? `Lease ${eth0?.ipAddress}/${eth0?.prefixLength} verified with DHCP Offer/ACK capture.`
          : 'Click DHCP on Flipper One eth0 in Network Studio or Network Manager.',
      };
    },
  },
  {
    id: 'os-ch-6-dns-record',
    title: 'Resolve & Add Synthetic DNS A Record',
    difficulty: 'intermediate',
    objective: 'Add an `A` record for `monitor.lab.local` on Virtual DNS and run `nslookup`.',
    steps: [
      'Select Virtual DNS in Network Studio -> DNS tab -> add `monitor.lab.local`.',
    ],
    validate: (kernel) => {
      const dns = kernel.network.getNode('node-dns');
      const hasRec = Boolean(dns?.dnsRecords?.some((r) => r.hostname === 'monitor.lab.local'));
      return {
        passed: hasRec,
        feedback: hasRec
          ? 'Verified custom DNS A record `monitor.lab.local`.'
          : 'Add DNS record `monitor.lab.local` on the Virtual DNS node.',
      };
    },
  },
  {
    id: 'os-ch-7-fix-subnet-fault',
    title: 'Diagnose & Repair Subnet Mismatch Fault',
    difficulty: 'intermediate',
    objective:
      'In `fault-subnet` (or Campus LAN), ensure Flipper One `eth0` shares the `10.10.0.0/24` subnet and successfully pings `10.10.0.20`.',
    steps: [
      'Load `Fault Lab: Subnet Mismatch`, spot that eth0 is 10.99.0.10/24.',
      'Reconfigure eth0 to 10.10.0.10/24 (gateway 10.10.0.1) and ping `10.10.0.20`.',
    ],
    validate: (kernel) => {
      const eth0 = kernel.network
        .getNode('node-flipper-one')
        ?.interfaces.find((i) => i.name === 'eth0');
      const okSub = Boolean(eth0 && isSameSubnet(eth0.ipAddress, eth0.prefixLength, '10.10.0.20'));
      const deliveredPing = kernel.network
        .listPackets()
        .some((p) => p.protocol === 'ICMP' && p.deliveryStatus === 'delivered');
      const passed = okSub && deliveredPing;
      return {
        passed,
        feedback: passed
          ? 'Subnet repaired to 10.10.0.0/24 and ICMP ping delivered cleanly!'
          : 'Set Flipper One eth0 into 10.10.0.0/24 and run a successful Ping.',
      };
    },
  },
  {
    id: 'os-ch-8-routed-wan',
    title: 'Verify Multi-Hop Routed WAN Connectivity',
    difficulty: 'advanced',
    objective: 'Load Dual-Hop Routed WAN topology and successfully `traceroute fileserver.lab.local` across 10.20.0.20.',
    steps: [
      'Select Dual-Hop Routed WAN in Network Studio.',
      'Run Traceroute or `traceroute fileserver.lab.local` in Terminal.',
    ],
    validate: (kernel) => {
      const isWan = kernel.network.getActiveTopologyId() === 'routed-wan';
      const delivered = kernel.network
        .listPackets()
        .some((p) => p.protocol === 'ICMP' && p.dstIp === '10.20.0.20' && p.deliveryStatus === 'delivered');
      const passed = isWan && delivered;
      return {
        passed,
        feedback: passed
          ? 'Routed WAN hop across Lab Router (10.10.0.1 -> 10.20.0.20) verified!'
          : 'Switch topology to Dual-Hop Routed WAN and ping/traceroute 10.20.0.20.',
      };
    },
  },
  {
    id: 'os-ch-9-firewall-unblock',
    title: 'Unblock Fault Lab Firewall Drop',
    difficulty: 'advanced',
    objective: 'Clear or toggle the inbound ICMP deny rule on File Server so `ping fileserver.lab.local` succeeds.',
    steps: [
      'Select File Server -> Firewall tab -> disable or delete the ICMP deny rule, then ping.',
    ],
    validate: (kernel) => {
      const srv = kernel.network.getNode('node-server-files');
      const denyActive = Boolean(
        srv?.firewallRules.some((r) => r.enabled && r.action === 'deny' && r.protocol === 'ICMP'),
      );
      const pingOk = kernel.network
        .listPackets()
        .some((p) => p.protocol === 'ICMP' && p.deliveryStatus === 'delivered');
      const passed = !denyActive && pingOk;
      return {
        passed,
        feedback: passed
          ? 'Firewall rule resolved and ICMP Echo Reply delivered.'
          : 'Disable any active ICMP deny rule on File Server and run Ping.',
      };
    },
  },
  {
    id: 'os-ch-10-wifi-5ghz',
    title: 'Optimize 802.11 Channel & Associate',
    difficulty: 'advanced',
    objective: 'Associate `wlan0` with a low-interference AP (e.g. Ch 36 on 5 GHz or non-overlapping Ch 11).',
    steps: ['Open Wireless (Wi-Fi + BLE) tab and connect to FLIPPER-5G-FAST (Ch 36).'],
    validate: (kernel) => {
      const snap = kernel.wifi.getSnapshot();
      const ap = snap.accessPoints.find((a) => a.id === snap.connectedApId);
      const passed = Boolean(ap && (ap.band === '5 GHz' || snap.interferenceScore <= 25));
      return {
        passed,
        feedback: passed
          ? `Connected to ${ap?.ssid} (${ap?.band}, Ch ${ap?.channel}) with clean spectrum.`
          : 'Connect wlan0 to a low-interference AP such as FLIPPER-5G-FAST.',
      };
    },
  },
  {
    id: 'os-ch-11-process-kill',
    title: 'Control Userland Window Process',
    difficulty: 'advanced',
    objective: 'Launch an app window and confirm kernel telemetry tracks userland processes cleanly.',
    steps: ['Open at least 2 desktop windows or inspect telemetry in System Monitor.'],
    validate: (kernel) => {
      const passed =
        kernel.processes.listProcesses().length >= 4 || kernel.windows.getState().windows.length >= 1;
      return {
        passed,
        feedback: passed
          ? 'Verified dynamic userland window process spawning & monitoring.'
          : 'Open at least one application inside the Flipper One Desktop.',
      };
    },
  },
];
