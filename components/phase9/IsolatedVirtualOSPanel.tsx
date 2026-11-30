'use client';

import React, { useState } from 'react';
import {
  Activity,
  FolderLock,
  Network,
  Play,
  RotateCcw,
  Server,
  Terminal,
  Trash2,
} from 'lucide-react';
import type { VirtualOSKernel } from '@/core/virtual-os/core/VirtualOSKernel';
import type { VirtualServiceName } from '@/core/virtual-os/core/types';
import type { SampleTopologyId } from '@/core/virtual-os/networking/NetworkTypes';
import { RECOVERY_CONF_PATH } from '@/core/faults/FaultLibrary';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export interface IsolatedVirtualOSPanelProps {
  kernel: VirtualOSKernel;
  onExecuteCommand: (raw: string) => { command: string; output: string; exitCode: number };
  onControlService: (name: VirtualServiceName, action: 'start' | 'stop' | 'restart') => void;
  onChmodFile: (path: string, modeOctal: number, actor?: 'user' | 'root') => void;
  onConfigureNetwork: (
    nodeId: string,
    ifaceName: string,
    cfg: { ipCidr?: string; gateway?: string; up?: boolean },
  ) => void;
  onAddDnsRecord: (
    nodeId: string,
    record: { hostname: string; type: 'A' | 'AAAA'; value: string; ttlSec?: number },
  ) => void;
  onRemoveFirewallRule: (nodeId: string, ruleId: string) => void;
  onAddRoute: (
    nodeId: string,
    route: { destinationCidr: string; nextHop: string; interfaceName: string; metric?: number },
  ) => void;
  onLoadTopology: (topologyId: SampleTopologyId) => void;
  onPing: (sourceNodeId: string, target: string, count?: number) => {
    ok: boolean;
    transmitted: number;
    received: number;
    lossPercent: number;
    avgLatencyMs: number | null;
    reason?: string;
  };
  onSampleTelemetry?: () => void;
}

export function IsolatedVirtualOSPanel({
  kernel,
  onExecuteCommand,
  onControlService,
  onChmodFile,
  onConfigureNetwork,
  onAddDnsRecord,
  onRemoveFirewallRule,
  onAddRoute,
  onLoadTopology,
  onPing,
  onSampleTelemetry,
}: IsolatedVirtualOSPanelProps) {
  const [tab, setTab] = useState<'terminal' | 'files' | 'services' | 'network'>('terminal');
  const [cmdInput, setCmdInput] = useState('');
  const [cmdHistoryLog, setCmdHistoryLog] = useState<
    Array<{ command: string; output: string; exitCode: number }>
  >([]);

  // Network editor state
  const foNode = kernel.network.getNode('node-flipper-one');
  const foEth0 = foNode?.interfaces.find((i) => i.name === 'eth0');
  const [eth0Cidr, setEth0Cidr] = useState(
    `${foEth0?.ipAddress ?? '10.10.0.10'}/${foEth0?.prefixLength ?? 24}`,
  );
  const [eth0Gateway, setEth0Gateway] = useState(foEth0?.gateway ?? '10.10.0.1');
  const [dnsHostname, setDnsHostname] = useState('fileserver.lab.local');
  const [dnsIp, setDnsIp] = useState('10.10.0.20');
  const [pingTarget, setPingTarget] = useState('fileserver.lab.local');
  const [lastPingSummary, setLastPingSummary] = useState<string | null>(null);

  const recoveryEntry = kernel.fs.getEntry(RECOVERY_CONF_PATH);
  const services = kernel.services.listServices();
  const processes = kernel.processes.listProcesses();
  const dnsNode = kernel.network.getNode('node-dns');
  const fileServerNode = kernel.network.getNode('node-server-files');
  const packets = kernel.network.listPackets().slice(-12).reverse();
  const faultCfg = kernel.network.getFaultConfig();
  const telemetrySamples = kernel.monitor.getHistory();
  const latestTelemetry = telemetrySamples[telemetrySamples.length - 1];

  const handleRunCmd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cmdInput.trim()) return;
    const res = onExecuteCommand(cmdInput);
    setCmdHistoryLog((prev) => [...prev, res].slice(-18));
    setCmdInput('');
  };

  return (
    <div className="rounded-lg border border-border bg-card p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex items-center gap-2 text-xs">
          <Server className="h-4 w-4 text-emerald-400" />
          <span className="font-mono text-foreground">
            Isolated Flipper One VirtualOSKernel ({kernel.getActiveUser()}@{kernel.getSettings().hostname})
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {(
            [
              { id: 'terminal', label: 'Terminal', Icon: Terminal },
              { id: 'files', label: 'POSIX Permissions', Icon: FolderLock },
              { id: 'services', label: 'Services & Monitor', Icon: Activity },
              { id: 'network', label: 'Network & Packets', Icon: Network },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded border px-2.5 py-1 font-medium cursor-pointer transition-colors',
                tab === id
                  ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                  : 'border-border bg-background text-muted-foreground hover:text-foreground',
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {tab === 'terminal' && (
        <div className="space-y-3 text-xs">
          <div className="flex flex-wrap gap-1.5">
            {[
              'uname',
              'ps',
              'systemctl status',
              `ls -l /etc/network`,
              `cat ${RECOVERY_CONF_PATH}`,
              `sudo chmod 644 ${RECOVERY_CONF_PATH}`,
              'systemctl start syslog',
              'systemctl start dns-resolver',
              'ip addr',
              'ping fileserver.lab.local',
            ].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  const res = onExecuteCommand(preset);
                  setCmdHistoryLog((prev) => [...prev, res].slice(-18));
                }}
                className="rounded border border-border bg-background px-2 py-1 font-mono text-[11px] text-slate-300 hover:text-foreground hover:border-emerald-500/50 cursor-pointer"
              >
                {preset}
              </button>
            ))}
          </div>

          <div className="rounded border border-border bg-[#090d13] p-3 font-mono text-[11px] space-y-2 min-h-[220px] max-h-72 overflow-y-auto">
            {cmdHistoryLog.length === 0 ? (
              <div className="text-muted-foreground">
                Isolated VirtualShell ready (cwd: {kernel.getCwd()}). Type an allowlisted command (`help`, `uname`, `ps`, `ls -l /etc/network`, `sudo chmod 644 ...`, `systemctl`, `ip addr`, `ping`).
              </div>
            ) : (
              cmdHistoryLog.map((entry, idx) => (
                <div key={idx} className="space-y-0.5">
                  <div className="text-emerald-400">$ {entry.command}</div>
                  {entry.output && (
                    <pre
                      className={cn(
                        'whitespace-pre-wrap break-words',
                        entry.exitCode === 0 ? 'text-slate-200' : 'text-amber-300',
                      )}
                    >
                      {entry.output}
                    </pre>
                  )}
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleRunCmd} className="flex items-center gap-2">
            <input
              type="text"
              aria-label="Isolated Virtual OS shell command"
              value={cmdInput}
              onChange={(e) => setCmdInput(e.target.value)}
              placeholder="Enter shell command (e.g., uname, ps, sudo chmod 644 /etc/network/recovery.conf)..."
              className="flex-1 h-9 rounded border border-border bg-background px-3 font-mono text-xs text-foreground"
            />
            <Button type="submit" size="sm">
              <Play className="h-3.5 w-3.5" />
              <span>Run</span>
            </Button>
          </form>
        </div>
      )}

      {tab === 'files' && (
        <div className="space-y-3 text-xs">
          <div className="rounded border border-border bg-background/60 p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-mono text-foreground">{RECOVERY_CONF_PATH}</div>
              {recoveryEntry ? (
                <span className="font-mono text-[11px] text-emerald-400">
                  owner={recoveryEntry.owner} · mode=0o{recoveryEntry.mode.toString(8).padStart(3, '0')}
                </span>
              ) : (
                <span className="font-mono text-[11px] text-muted-foreground">Not created yet</span>
              )}
            </div>
            {recoveryEntry ? (
              <div className="space-y-2">
                <pre className="rounded border border-border bg-[#090d13] p-2.5 font-mono text-[11px] text-slate-300">
                  {(recoveryEntry.mode & 0o444) !== 0
                    ? recoveryEntry.content
                    : '[Permission denied: mode 0o000 blocks read access for user]'}
                </pre>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    onClick={() => onChmodFile(RECOVERY_CONF_PATH, 0o644, 'user')}
                  >
                    <span>Set Mode 0o644 (Readable)</span>
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onChmodFile(RECOVERY_CONF_PATH, 0o000, 'root')}
                  >
                    <span>Lock 0o000 (Test Fault)</span>
                  </Button>
                </div>
              </div>
            ) : (
              <p className="text-muted-foreground">
                No recovery config fault currently present. Use Fault Injection or `ls /etc/network`.
              </p>
            )}
          </div>
        </div>
      )}

      {tab === 'services' && (
        <div className="space-y-4 text-xs">
          <div className="divide-y divide-border rounded border border-border bg-background/60">
            {services.map((svc) => (
              <div key={svc.name} className="p-2.5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-mono font-medium text-foreground">{svc.name}</div>
                  <div className="text-[11px] text-muted-foreground">{svc.description}</div>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      'font-mono text-[11px] uppercase',
                      svc.status === 'active' ? 'text-emerald-400' : 'text-amber-400',
                    )}
                  >
                    {svc.status}
                  </span>
                  {svc.status === 'active' ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onControlService(svc.name, 'stop')}
                    >
                      Stop
                    </Button>
                  ) : (
                    <Button size="sm" onClick={() => onControlService(svc.name, 'start')}>
                      Start
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => onControlService(svc.name, 'restart')}
                  >
                    <RotateCcw className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded border border-border bg-background/60 p-3 flex flex-wrap items-center justify-between gap-2">
            <div className="font-mono text-[11px] text-muted-foreground tabular-nums">
              Processes: {processes.length} · Active Services:{' '}
              {latestTelemetry?.activeServiceCount ?? services.filter((s) => s.status === 'active').length}/{services.length} ·
              Samples: {telemetrySamples.length}
            </div>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                kernel.sampleTelemetry();
                onSampleTelemetry?.();
              }}
            >
              <Activity className="h-3.5 w-3.5" />
              <span>Sample Telemetry</span>
            </Button>
          </div>
        </div>
      )}

      {tab === 'network' && (
        <div className="space-y-4 text-xs">
          {/* Interface & Gateway Configuration */}
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded border border-border bg-background/60 p-3 space-y-2.5">
              <div className="font-mono text-emerald-400">Flipper One eth0 Configuration</div>
              <div className="font-mono text-[11px] text-muted-foreground">
                Current: {foEth0?.ipAddress ?? 'none'}/{foEth0?.prefixLength ?? '?'} · GW:{' '}
                {foEth0?.gateway || 'none'} · Routes: {foNode?.routes.length ?? 0}
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  aria-label="eth0 IPv4 CIDR"
                  value={eth0Cidr}
                  onChange={(e) => setEth0Cidr(e.target.value)}
                  placeholder="10.10.0.10/24"
                  className="h-8 rounded border border-border bg-background px-2 font-mono text-foreground"
                />
                <input
                  aria-label="eth0 Gateway"
                  value={eth0Gateway}
                  onChange={(e) => setEth0Gateway(e.target.value)}
                  placeholder="10.10.0.1"
                  className="h-8 rounded border border-border bg-background px-2 font-mono text-foreground"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  onClick={() =>
                    onConfigureNetwork('node-flipper-one', 'eth0', {
                      ipCidr: eth0Cidr,
                      gateway: eth0Gateway,
                      up: true,
                    })
                  }
                >
                  Apply IPv4 / Gateway
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    onAddRoute('node-flipper-one', {
                      destinationCidr: '0.0.0.0/0',
                      nextHop: eth0Gateway || '10.10.0.1',
                      interfaceName: 'eth0',
                    })
                  }
                >
                  Add Default Route
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onLoadTopology('campus-lan')}
                >
                  Campus LAN Topology
                </Button>
              </div>
            </div>

            {/* Virtual DNS & File Server Firewall */}
            <div className="rounded border border-border bg-background/60 p-3 space-y-2.5">
              <div className="font-mono text-sky-300">Virtual DNS &amp; File Server Firewall</div>
              <div className="flex flex-wrap gap-2">
                <input
                  aria-label="DNS Hostname"
                  value={dnsHostname}
                  onChange={(e) => setDnsHostname(e.target.value)}
                  className="flex-1 min-w-[120px] h-8 rounded border border-border bg-background px-2 font-mono text-foreground"
                />
                <input
                  aria-label="DNS IPv4 Value"
                  value={dnsIp}
                  onChange={(e) => setDnsIp(e.target.value)}
                  className="w-28 h-8 rounded border border-border bg-background px-2 font-mono text-foreground"
                />
                <Button
                  size="sm"
                  onClick={() =>
                    onAddDnsRecord('node-dns', {
                      hostname: dnsHostname,
                      type: 'A',
                      value: dnsIp,
                    })
                  }
                >
                  Add DNS A
                </Button>
              </div>
              <div className="text-[11px] font-mono text-muted-foreground">
                DNS Records: {(dnsNode?.dnsRecords ?? []).map((r) => r.hostname).join(', ') || 'none'}
              </div>

              <div className="border-t border-border pt-2 space-y-1">
                <div className="font-mono text-[11px] text-muted-foreground">
                  File Server Firewall Rules ({fileServerNode?.firewallRules.length ?? 0}):
                </div>
                {(fileServerNode?.firewallRules ?? []).map((rule) => (
                  <div
                    key={rule.id}
                    className="flex items-center justify-between gap-2 font-mono text-[11px]"
                  >
                    <span className={rule.action === 'deny' && rule.enabled ? 'text-amber-300' : 'text-slate-300'}>
                      {rule.direction} {rule.action.toUpperCase()} {rule.protocol} ({rule.enabled ? 'enabled' : 'disabled'})
                    </span>
                    <button
                      type="button"
                      onClick={() => onRemoveFirewallRule('node-server-files', rule.id)}
                      className="inline-flex items-center gap-1 text-red-300 hover:underline cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>Remove</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Ping & Packet Analyzer */}
          <div className="rounded border border-border bg-background/60 p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <input
                  aria-label="Ping destination"
                  value={pingTarget}
                  onChange={(e) => setPingTarget(e.target.value)}
                  className="h-8 w-52 rounded border border-border bg-background px-2.5 font-mono text-foreground"
                />
                <Button
                  size="sm"
                  onClick={() => {
                    const res = onPing('node-flipper-one', pingTarget, 3);
                    setLastPingSummary(
                      `${res.received}/${res.transmitted} received · ${res.lossPercent}% loss · avg ${res.avgLatencyMs}ms${res.reason ? ` (${res.reason})` : ''}`,
                    );
                  }}
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>Ping from Flipper One</span>
                </Button>
              </div>
              <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                Synthetic Fault Config: loss={faultCfg.packetLossPercent}% · +delay={faultCfg.addedLatencyMs}ms
              </span>
            </div>

            {lastPingSummary && (
              <div className="font-mono text-[11px] text-emerald-300">{lastPingSummary}</div>
            )}

            <div className="divide-y divide-border rounded border border-border bg-[#090d13] max-h-40 overflow-y-auto font-mono text-[11px]">
              {packets.length === 0 ? (
                <div className="p-2.5 text-muted-foreground">No packets captured in isolated network yet.</div>
              ) : (
                packets.map((pkt) => (
                  <div key={pkt.id} className="px-2.5 py-1.5 flex items-center justify-between gap-2">
                    <span className="text-slate-200 truncate">
                      {pkt.protocol} · {pkt.srcIp} -&gt; {pkt.dstIp} · {pkt.summary}
                    </span>
                    <span
                      className={
                        pkt.deliveryStatus === 'delivered' ? 'text-emerald-400 shrink-0' : 'text-amber-400 shrink-0'
                      }
                    >
                      {pkt.deliveryStatus}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
