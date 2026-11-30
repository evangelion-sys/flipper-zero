'use client';

import React, { useRef, useState } from 'react';
import {
  Activity,
  Link2,
  Plus,
  Route,
  Save,
  Send,
  Server,
  Shield,
  Trash2,
} from 'lucide-react';
import { computeSubnetInfo } from '@/core/virtual-os/networking/IpMath';
import type {
  NetworkNodeKind,
  PingResult,
  SampleTopologyId,
  TracerouteResult,
} from '@/core/virtual-os/networking/NetworkTypes';
import { getSharedVirtualOSKernel, useVirtualOSStore } from '@/stores/useVirtualOSStore';
import { PacketAnalyzerPanel } from '@/components/virtual-os/network/PacketAnalyzerPanel';

const SAMPLE_TOPOLOGIES: ReadonlyArray<{ id: SampleTopologyId; label: string }> = [
  { id: 'campus-lan', label: 'Campus LAN + Router' },
  { id: 'routed-wan', label: 'Dual-Hop Routed WAN' },
  { id: 'fault-subnet', label: 'Fault Lab: Subnet Mismatch' },
  { id: 'fault-firewall', label: 'Fault Lab: Firewall Drop' },
];

const ADDABLE_NODE_KINDS: ReadonlyArray<{ kind: NetworkNodeKind; label: string }> = [
  { kind: 'host', label: 'Workstation' },
  { kind: 'server', label: 'Server' },
  { kind: 'router', label: 'Router' },
  { kind: 'switch', label: 'Switch' },
  { kind: 'wifi-ap', label: 'Access Point' },
  { kind: 'dns-server', label: 'DNS Server' },
  { kind: 'dhcp-server', label: 'DHCP Server' },
];

export function NetworkStudioView() {
  const revision = useVirtualOSStore((s) => s.revision);
  const selectedNodeId = useVirtualOSStore((s) => s.selectedNodeId);
  const setSelectedNodeId = useVirtualOSStore((s) => s.setSelectedNodeId);
  const savedTopologies = useVirtualOSStore((s) => s.savedTopologies);

  const loadSampleTopology = useVirtualOSStore((s) => s.loadSampleTopology);
  const saveCustomTopology = useVirtualOSStore((s) => s.saveCustomTopology);
  const loadSavedTopology = useVirtualOSStore((s) => s.loadSavedTopology);
  const deleteSavedTopology = useVirtualOSStore((s) => s.deleteSavedTopology);
  const addNetworkNode = useVirtualOSStore((s) => s.addNetworkNode);
  const removeNetworkNode = useVirtualOSStore((s) => s.removeNetworkNode);
  const moveNetworkNode = useVirtualOSStore((s) => s.moveNetworkNode);
  const connectNetworkNodes = useVirtualOSStore((s) => s.connectNetworkNodes);
  const disconnectNetworkLink = useVirtualOSStore((s) => s.disconnectNetworkLink);
  const configureNetworkInterface = useVirtualOSStore((s) => s.configureNetworkInterface);
  const addNetworkRoute = useVirtualOSStore((s) => s.addNetworkRoute);
  const removeNetworkRoute = useVirtualOSStore((s) => s.removeNetworkRoute);
  const addFirewallRule = useVirtualOSStore((s) => s.addFirewallRule);
  const toggleFirewallRule = useVirtualOSStore((s) => s.toggleFirewallRule);
  const removeFirewallRule = useVirtualOSStore((s) => s.removeFirewallRule);
  const addDnsRecord = useVirtualOSStore((s) => s.addDnsRecord);
  const removeDnsRecord = useVirtualOSStore((s) => s.removeDnsRecord);
  const requestDhcpLease = useVirtualOSStore((s) => s.requestDhcpLease);
  const runPing = useVirtualOSStore((s) => s.runPing);
  const runTraceroute = useVirtualOSStore((s) => s.runTraceroute);
  const sendProbe = useVirtualOSStore((s) => s.sendProbe);

  const kernel = getSharedVirtualOSKernel();
  void revision;
  const netSnap = kernel.network.getSnapshot();
  const nodes = netSnap.nodes;
  const links = netSnap.links;
  const selectedNode =
    nodes.find((n) => n.id === selectedNodeId) ?? nodes[0] ?? null;

  const [newNodeKind, setNewNodeKind] = useState<NetworkNodeKind>('server');
  const [linkDraftSrc, setLinkDraftSrc] = useState<string>('');
  const [linkSrcIface, setLinkSrcIface] = useState<string>('eth0');
  const [linkDstIface] = useState<string>('eth0');
  const [inspectorTab, setInspectorTab] = useState<
    'interfaces' | 'routing' | 'dns' | 'firewall' | 'links'
  >('interfaces');

  // Interactive edits
  const [saveTopoName, setSaveTopoName] = useState('');
  const [pingTarget, setPingTarget] = useState('fileserver.lab.local');
  const [probeProtocol, setProbeProtocol] = useState<'TCP' | 'UDP' | 'IPv6'>('TCP');
  const [probeTargetNodeId, setProbeTargetNodeId] = useState<string>('node-server-files');
  const [pingOutput, setPingOutput] = useState<PingResult | null>(null);
  const [traceOutput, setTraceOutput] = useState<TracerouteResult | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Route & DNS & FW creation forms
  const [routeCidr, setRouteCidr] = useState('10.30.0.0/24');
  const [routeHop, setRouteHop] = useState('10.10.0.1');
  const [dnsHost, setDnsHost] = useState('monitor.lab.local');
  const [dnsValue, setDnsValue] = useState('10.10.0.44');
  const [fwAction, setFwAction] = useState<'allow' | 'deny'>('allow');
  const [fwProto, setFwProto] = useState<'ICMP' | 'TCP' | 'UDP' | 'ANY'>('ICMP');
  const [cidrCalcInput, setCidrCalcInput] = useState('10.10.0.10/24');

  const svgDragRef = useRef<{
    nodeId: string;
    offsetX: number;
    offsetY: number;
  } | null>(null);

  const dnsServerNode = nodes.find((n) => n.kind === 'dns-server') ?? null;

  const [cidrIp, cidrPrefixStr] = cidrCalcInput.split('/');
  const cidrPrefix = Number.parseInt(cidrPrefixStr ?? '24', 10);
  const subnetPreview = computeSubnetInfo(
    cidrIp?.trim() ?? '',
    Number.isNaN(cidrPrefix) ? 24 : cidrPrefix,
  );

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!svgDragRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = 820 / rect.width;
    const scaleY = 380 / rect.height;
    const nextX = (e.clientX - rect.left) * scaleX - svgDragRef.current.offsetX;
    const nextY = (e.clientY - rect.top) * scaleY - svgDragRef.current.offsetY;
    moveNetworkNode(svgDragRef.current.nodeId, nextX, nextY);
  };

  const handleSvgPointerUp = () => {
    svgDragRef.current = null;
  };

  const originNodeId = nodes.find((n) => n.id === 'node-flipper-one')?.id ?? nodes[0]?.id ?? '';

  return (
    <div className="space-y-4 text-xs text-slate-100">
      {/* Topology Toolbar */}
      <div className="rounded-xl border border-slate-800 bg-[#0D1218] p-3 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {SAMPLE_TOPOLOGIES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  loadSampleTopology(t.id);
                  setPingOutput(null);
                  setTraceOutput(null);
                  setNotice(`Loaded topology: ${t.label}`);
                }}
                className={`rounded px-2.5 py-1 text-[11px] font-medium transition ${
                  netSnap.topologyId === t.id
                    ? 'bg-emerald-600 text-white'
                    : 'border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <select
              aria-label="Node kind to add"
              value={newNodeKind}
              onChange={(e) => setNewNodeKind(e.target.value as NetworkNodeKind)}
              className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-200"
            >
              {ADDABLE_NODE_KINDS.map((item) => (
                <option key={item.kind} value={item.kind}>
                  {item.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => {
                const label =
                  ADDABLE_NODE_KINDS.find((k) => k.kind === newNodeKind)?.label ?? newNodeKind;
                addNetworkNode(newNodeKind);
                setNotice(`Added synthetic ${label} (${newNodeKind})`);
              }}
              className="inline-flex items-center gap-1 rounded bg-slate-800 px-2.5 py-1 text-[11px] text-emerald-300 hover:bg-slate-700"
            >
              <Plus className="h-3 w-3" />
              Add Node
            </button>
          </div>
        </div>

        {/* Save / Load Custom Topologies */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-2">
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={saveTopoName}
              onChange={(e) => setSaveTopoName(e.target.value)}
              placeholder="Save topology snapshot name..."
              className="w-48 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-100"
            />
            <button
              type="button"
              onClick={() => {
                const targetName =
                  saveTopoName.trim() || `Snapshot ${savedTopologies.length + 1}`;
                saveCustomTopology(targetName);
                setSaveTopoName('');
                setNotice(`Saved topology snapshot "${targetName}" locally in browser.`);
              }}
              className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-200 hover:bg-slate-800"
            >
              <Save className="h-3 w-3" />
              Save Local
            </button>
          </div>

          {savedTopologies.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-slate-400">Saved:</span>
              {savedTopologies.map((saved) => (
                <span
                  key={saved.id}
                  className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2 py-0.5 text-[11px]"
                >
                  <button
                    type="button"
                    onClick={() => {
                      loadSavedTopology(saved.id);
                      setNotice(`Loaded saved topology "${saved.name}"`);
                    }}
                    className="text-emerald-300 hover:underline"
                  >
                    {saved.name}
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete saved topology ${saved.name}`}
                    onClick={() => deleteSavedTopology(saved.id)}
                    className="text-slate-500 hover:text-rose-400"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {notice && (
        <div className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-[11px] text-emerald-300">
          {notice}
        </div>
      )}

      {/* Main Split: SVG Canvas + Node Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-7 space-y-3">
          {/* Interactive Topology Canvas */}
          <div className="rounded-xl border border-slate-800 bg-[#080B0F] p-2">
            <svg
              viewBox="0 0 820 380"
              className="w-full h-[320px] sm:h-[360px] select-none rounded-lg bg-[#070A0E]"
              onPointerMove={handleSvgPointerMove}
              onPointerUp={handleSvgPointerUp}
              onPointerLeave={handleSvgPointerUp}
            >
              <defs>
                <pattern id="net-grid" width="32" height="32" patternUnits="userSpaceOnUse">
                  <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#131c27" strokeWidth="1" />
                </pattern>
              </defs>
              <rect width="820" height="380" fill="url(#net-grid)" />

              {/* Links */}
              {links.map((link) => {
                const src = nodes.find((n) => n.id === link.nodeAId);
                const dst = nodes.find((n) => n.id === link.nodeBId);
                if (!src || !dst) return null;
                const x1 = src.x + 60;
                const y1 = src.y + 24;
                const x2 = dst.x + 60;
                const y2 = dst.y + 24;
                return (
                  <g key={link.id}>
                    <line
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke={link.up ? '#10b981' : '#f59e0b'}
                      strokeWidth="2"
                      strokeDasharray={link.up ? undefined : '5,4'}
                    />
                    <text
                      x={(x1 + x2) / 2}
                      y={(y1 + y2) / 2 - 5}
                      textAnchor="middle"
                      fill="#64748b"
                      fontSize="9"
                      fontFamily="monospace"
                    >
                      {link.ifaceAName}↔{link.ifaceBName}
                    </text>
                  </g>
                );
              })}

              {/* Nodes */}
              {nodes.map((node) => {
                const isSelected = selectedNode?.id === node.id;
                const isLinkDraftSrc = linkDraftSrc === node.id;
                const primaryIp =
                  node.interfaces.find((i) => i.name !== 'lo' && i.ipAddress)?.ipAddress ??
                  node.kind;
                return (
                  <g
                    key={node.id}
                    transform={`translate(${node.x}, ${node.y})`}
                    className="cursor-pointer"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      const svgRect = e.currentTarget.ownerSVGElement?.getBoundingClientRect();
                      if (svgRect) {
                        const scaleX = 820 / svgRect.width;
                        const scaleY = 380 / svgRect.height;
                        svgDragRef.current = {
                          nodeId: node.id,
                          offsetX: (e.clientX - svgRect.left) * scaleX - node.x,
                          offsetY: (e.clientY - svgRect.top) * scaleY - node.y,
                        };
                      }
                      if (linkDraftSrc && linkDraftSrc !== node.id) {
                        const res = connectNetworkNodes(
                          linkDraftSrc,
                          linkSrcIface,
                          node.id,
                          linkDstIface,
                        );
                        setNotice(
                          res.ok
                            ? `Connected ${linkDraftSrc} (${linkSrcIface}) -> ${node.label} (${linkDstIface})`
                            : res.error ?? 'Connection rejected',
                        );
                        setLinkDraftSrc('');
                      } else {
                        setSelectedNodeId(node.id);
                      }
                    }}
                  >
                    <rect
                      width="124"
                      height="48"
                      rx="8"
                      fill={isSelected ? '#122620' : '#111822'}
                      stroke={
                        isLinkDraftSrc
                          ? '#f59e0b'
                          : isSelected
                            ? '#10b981'
                            : '#2a3748'
                      }
                      strokeWidth={isSelected || isLinkDraftSrc ? 2 : 1.2}
                    />
                    <text
                      x="10"
                      y="19"
                      fill="#f1f5f9"
                      fontSize="11"
                      fontWeight="600"
                    >
                      {node.label.slice(0, 17)}
                    </text>
                    <text
                      x="10"
                      y="35"
                      fill="#94a3b8"
                      fontSize="10"
                      fontFamily="monospace"
                    >
                      {primaryIp}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Ping / Traceroute / Synthetic Probe Execution Bar */}
          <div className="rounded-xl border border-slate-800 bg-[#0D1218] p-3 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={pingTarget}
                onChange={(e) => setPingTarget(e.target.value)}
                aria-label="Ping or Traceroute destination"
                placeholder="Hostname or IPv4 (e.g. fileserver.lab.local)"
                className="min-w-[180px] flex-1 rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-[11px] text-slate-100"
              />
              <button
                type="button"
                onClick={() => {
                  const res = runPing(pingTarget);
                  setPingOutput(res);
                  setTraceOutput(null);
                }}
                className="inline-flex items-center gap-1 rounded bg-emerald-600 px-3 py-1.5 text-[11px] font-medium text-white hover:bg-emerald-500"
              >
                <Activity className="h-3.5 w-3.5" />
                Ping
              </button>
              <button
                type="button"
                onClick={() => {
                  const res = runTraceroute(pingTarget);
                  setTraceOutput(res);
                  setPingOutput(null);
                }}
                className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-800 px-3 py-1.5 text-[11px] text-slate-200 hover:bg-slate-700"
              >
                <Route className="h-3.5 w-3.5" />
                Traceroute
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-slate-800/80 pt-2">
              <span className="text-[11px] text-slate-400">Synthetic Probe:</span>
              <select
                value={probeProtocol}
                onChange={(e) => setProbeProtocol(e.target.value as 'TCP' | 'UDP' | 'IPv6')}
                className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] font-mono text-slate-200"
              >
                <option value="TCP">TCP :443</option>
                <option value="UDP">UDP :5353</option>
                <option value="IPv6">IPv6</option>
              </select>
              <select
                value={probeTargetNodeId}
                onChange={(e) => setProbeTargetNodeId(e.target.value)}
                className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-200"
              >
                {nodes
                  .filter((n) => n.id !== originNodeId)
                  .map((n) => (
                    <option key={n.id} value={n.id}>
                      to {n.label}
                    </option>
                  ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  const target = nodes.some((n) => n.id === probeTargetNodeId)
                    ? probeTargetNodeId
                    : nodes[nodes.length - 1]?.id;
                  if (!target || !originNodeId) return;
                  const res = sendProbe(originNodeId, target, probeProtocol);
                  setNotice(res.message);
                }}
                className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] text-emerald-300 hover:bg-slate-800"
              >
                <Send className="h-3 w-3" />
                Send Probe
              </button>
            </div>

            {pingOutput && (
              <div className="rounded border border-slate-800 bg-[#080B0F] p-2.5 font-mono text-[11px] space-y-1">
                <div className={pingOutput.ok ? 'text-emerald-400' : 'text-amber-300'}>
                  PING {pingOutput.resolvedIp ?? pingOutput.targetHost}: {pingOutput.received}/
                  {pingOutput.transmitted} received ({pingOutput.lossPercent}% loss)
                </div>
                {pingOutput.reason && <div className="text-amber-300">{pingOutput.reason}</div>}
                {pingOutput.lines.map((line, idx) => (
                  <div key={`${idx}-${line}`} className="text-slate-300">
                    {line}
                  </div>
                ))}
              </div>
            )}

            {traceOutput && (
              <div className="rounded border border-slate-800 bg-[#080B0F] p-2.5 font-mono text-[11px] space-y-1">
                <div className={traceOutput.ok ? 'text-emerald-400' : 'text-amber-300'}>
                  Traceroute to {traceOutput.resolvedIp ?? traceOutput.targetHost} (
                  {traceOutput.ok ? 'reached' : traceOutput.reason ?? 'stopped'})
                </div>
                {traceOutput.hops.map((h) => (
                  <div key={h.hop} className="text-slate-300">
                    {h.hop}. {h.label} ({h.ip}) — {h.rttMs} ms
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Selected Node Configuration Inspector */}
        <div className="xl:col-span-5 rounded-xl border border-slate-800 bg-[#0D1218] p-3 flex flex-col space-y-3">
          {selectedNode ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
                <div>
                  <div className="flex items-center gap-1.5 font-medium text-sm text-slate-100">
                    <Server className="h-4 w-4 text-emerald-400" />
                    <span>{selectedNode.label}</span>
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono">
                    {selectedNode.kind} · {selectedNode.interfaces.length} iface(s)
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (linkDraftSrc === selectedNode.id) {
                        setLinkDraftSrc('');
                      } else {
                        setLinkDraftSrc(selectedNode.id);
                        setLinkSrcIface(selectedNode.interfaces[0]?.name ?? 'eth0');
                        setNotice(`Select a target node in the canvas to link from ${selectedNode.label}.`);
                      }
                    }}
                    className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] ${
                      linkDraftSrc === selectedNode.id
                        ? 'border-amber-400 bg-amber-500/15 text-amber-200'
                        : 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
                    }`}
                  >
                    <Link2 className="h-3 w-3" />
                    {linkDraftSrc === selectedNode.id ? 'Cancel Link' : 'Connect Link'}
                  </button>
                  {selectedNode.id !== 'node-flipper-one' && (
                    <button
                      type="button"
                      onClick={() => {
                        const res = removeNetworkNode(selectedNode.id);
                        setNotice(res.ok ? `Removed ${selectedNode.label}` : res.error ?? 'Error');
                      }}
                      className="rounded border border-rose-500/40 p-1 text-rose-300 hover:bg-rose-500/10"
                      aria-label={`Delete node ${selectedNode.label}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-1 border-b border-slate-800 pb-2">
                {(['interfaces', 'routing', 'dns', 'firewall', 'links'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setInspectorTab(t)}
                    className={`rounded px-2.5 py-1 text-[11px] capitalize ${
                      inspectorTab === t
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>

              <div className="flex-1 space-y-2.5 overflow-y-auto max-h-[420px]">
                {inspectorTab === 'interfaces' && (
                  <>
                    {selectedNode.interfaces.map((iface) => (
                      <InterfaceEditorCard
                        key={`${selectedNode.id}-${iface.name}-${iface.ipAddress}-${iface.prefixLength}-${iface.gateway}`}
                        iface={iface}
                        onSave={(patch) => {
                          const res = configureNetworkInterface(selectedNode.id, iface.name, patch);
                          setNotice(
                            res.ok
                              ? `Updated ${selectedNode.label}:${iface.name}`
                              : res.error ?? 'Invalid interface configuration',
                          );
                        }}
                        onDhcp={() => {
                          const res = requestDhcpLease(selectedNode.id, iface.name);
                          setNotice(
                            res.ok
                              ? `Leased ${res.assignedIp} on ${iface.name}`
                              : res.error ?? 'DHCP error',
                          );
                        }}
                      />
                    ))}

                    <div className="rounded-lg border border-slate-800 bg-[#0A0F14] p-2.5 space-y-1.5">
                      <div className="text-[11px] font-medium text-slate-300">
                        IPv4 CIDR Subnet Calculator
                      </div>
                      <input
                        type="text"
                        value={cidrCalcInput}
                        onChange={(e) => setCidrCalcInput(e.target.value)}
                        className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-[11px]"
                      />
                      {subnetPreview ? (
                        <div className="font-mono text-[10px] text-slate-400 space-y-0.5 tabular-nums">
                          <div>
                            Network: {subnetPreview.networkAddress}/{subnetPreview.prefixLength} · Mask: {subnetPreview.netmask}
                          </div>
                          <div>
                            Broadcast: {subnetPreview.broadcastAddress} · Usable Hosts: {subnetPreview.usableHostCount}
                          </div>
                        </div>
                      ) : (
                        <div className="text-[10px] text-amber-300">
                          Enter valid IPv4/prefix (e.g. 10.10.0.10/24)
                        </div>
                      )}
                    </div>
                  </>
                )}

                {inspectorTab === 'routing' && (
                  <div className="space-y-2">
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={routeCidr}
                        onChange={(e) => setRouteCidr(e.target.value)}
                        placeholder="CIDR (10.30.0.0/24)"
                        className="w-1/2 rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-[11px]"
                      />
                      <input
                        type="text"
                        value={routeHop}
                        onChange={(e) => setRouteHop(e.target.value)}
                        placeholder="Next Hop"
                        className="w-1/3 rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-[11px]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const res = addNetworkRoute(selectedNode.id, {
                            destinationCidr: routeCidr,
                            nextHop: routeHop,
                            interfaceName:
                              selectedNode.interfaces.find((i) => i.name !== 'lo')?.name ?? 'eth0',
                            metric: 20,
                          });
                          setNotice(res.ok ? `Added route ${routeCidr}` : res.error ?? 'Invalid route');
                        }}
                        className="rounded bg-emerald-600 px-2 py-1 text-[11px] text-white"
                      >
                        Add
                      </button>
                    </div>
                    {selectedNode.routes.map((rt) => (
                      <div
                        key={rt.id}
                        className="flex items-center justify-between rounded border border-slate-800 bg-[#0A0F14] px-2.5 py-1.5 font-mono text-[11px]"
                      >
                        <span>
                          {rt.destinationCidr} via {rt.nextHop} dev {rt.interfaceName}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeNetworkRoute(selectedNode.id, rt.id)}
                          className="text-rose-400 hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {inspectorTab === 'dns' && (
                  <div className="space-y-2">
                    <div className="text-[11px] text-slate-400">
                      Managing records on {dnsServerNode ? dnsServerNode.label : 'No DNS server present'}
                    </div>
                    {dnsServerNode && (
                      <>
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            value={dnsHost}
                            onChange={(e) => setDnsHost(e.target.value)}
                            placeholder="hostname.lab.local"
                            className="flex-1 rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-[11px]"
                          />
                          <input
                            type="text"
                            value={dnsValue}
                            onChange={(e) => setDnsValue(e.target.value)}
                            placeholder="10.10.0.44"
                            className="w-28 rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-[11px]"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const res = addDnsRecord(dnsServerNode.id, {
                                hostname: dnsHost,
                                type: 'A',
                                value: dnsValue,
                                ttlSec: 300,
                              });
                              setNotice(res.ok ? `Added DNS A record ${dnsHost}` : res.error ?? 'DNS error');
                            }}
                            className="rounded bg-emerald-600 px-2 py-1 text-[11px] text-white"
                          >
                            Add A
                          </button>
                        </div>
                        {(dnsServerNode.dnsRecords ?? []).map((rec) => (
                          <div
                            key={rec.id}
                            className="flex items-center justify-between rounded border border-slate-800 bg-[#0A0F14] px-2.5 py-1.5 font-mono text-[11px]"
                          >
                            <span>
                              {rec.hostname} ({rec.type}) → {rec.value}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeDnsRecord(dnsServerNode.id, rec.id)}
                              className="text-rose-400 hover:underline"
                            >
                              Delete
                            </button>
                          </div>
                        ))}
                      </>
                    )}
                  </div>
                )}

                {inspectorTab === 'firewall' && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-1.5">
                      <select
                        value={fwAction}
                        onChange={(e) => setFwAction(e.target.value as 'allow' | 'deny')}
                        className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[11px]"
                      >
                        <option value="allow">ALLOW</option>
                        <option value="deny">DENY</option>
                      </select>
                      <select
                        value={fwProto}
                        onChange={(e) => setFwProto(e.target.value as typeof fwProto)}
                        className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[11px]"
                      >
                        <option value="ICMP">ICMP</option>
                        <option value="TCP">TCP</option>
                        <option value="UDP">UDP</option>
                        <option value="ANY">ANY</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => {
                          addFirewallRule(selectedNode.id, {
                            direction: 'inbound',
                            action: fwAction,
                            protocol: fwProto,
                            srcCidr: '0.0.0.0/0',
                            dstCidr: '0.0.0.0/0',
                            enabled: true,
                            note: `Custom ${fwAction.toUpperCase()} ${fwProto}`,
                          });
                        }}
                        className="rounded bg-emerald-600 px-2.5 py-1 text-[11px] text-white"
                      >
                        Add Rule
                      </button>
                    </div>
                    {selectedNode.firewallRules.length === 0 ? (
                      <div className="text-slate-500">No firewall rules configured on this node.</div>
                    ) : (
                      selectedNode.firewallRules.map((rule) => (
                        <div
                          key={rule.id}
                          className="rounded border border-slate-800 bg-[#0A0F14] p-2 space-y-1"
                        >
                          <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                              <Shield className="h-3 w-3 text-emerald-400" />
                              <span
                                className={
                                  rule.action === 'allow' ? 'text-emerald-400' : 'text-rose-400'
                                }
                              >
                                {rule.action.toUpperCase()}
                              </span>{' '}
                              {rule.protocol} from {rule.srcCidr}
                            </span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => toggleFirewallRule(selectedNode.id, rule.id)}
                                className="rounded border border-slate-700 px-1.5 py-0.5 text-[10px] text-slate-200"
                              >
                                {rule.enabled ? 'Enabled' : 'Disabled'}
                              </button>
                              <button
                                type="button"
                                onClick={() => removeFirewallRule(selectedNode.id, rule.id)}
                                className="text-[10px] text-rose-400 hover:underline"
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                          <div className="text-[10px] text-slate-400">{rule.note}</div>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {inspectorTab === 'links' && (
                  <div className="space-y-1.5">
                    {links.map((l) => {
                      const src = nodes.find((n) => n.id === l.nodeAId)?.label ?? l.nodeAId;
                      const dst = nodes.find((n) => n.id === l.nodeBId)?.label ?? l.nodeBId;
                      return (
                        <div
                          key={l.id}
                          className="flex items-center justify-between rounded border border-slate-800 bg-[#0A0F14] px-2.5 py-1.5 font-mono text-[11px]"
                        >
                          <span>
                            {src}:{l.ifaceAName} ↔ {dst}:{l.ifaceBName}
                          </span>
                          <button
                            type="button"
                            onClick={() => disconnectNetworkLink(l.id)}
                            className="text-rose-400 hover:underline"
                          >
                            Disconnect
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="text-slate-500">Select a topology node to inspect configuration.</div>
          )}
        </div>
      </div>

      {/* Live Packet Analyzer */}
      <PacketAnalyzerPanel />
    </div>
  );
}

function InterfaceEditorCard({
  iface,
  onSave,
  onDhcp,
}: {
  iface: {
    name: string;
    mac: string;
    ipAddress: string;
    prefixLength: number;
    gateway: string;
    up: boolean;
    kind: string;
  };
  onSave: (patch: { ipCidr?: string; gateway?: string; up?: boolean }) => void;
  onDhcp: () => void;
}) {
  const [ip, setIp] = useState(iface.ipAddress);
  const [prefix, setPrefix] = useState(String(iface.prefixLength));
  const [gw, setGw] = useState(iface.gateway);

  return (
    <div className="rounded-lg border border-slate-800 bg-[#0A0F14] p-2.5 space-y-2">
      <div className="flex items-center justify-between">
        <span className="font-mono font-medium text-slate-100">
          {iface.name} ({iface.kind})
        </span>
        <div className="flex items-center gap-1.5">
          {iface.kind !== 'loopback' && (
            <>
              <button
                type="button"
                onClick={onDhcp}
                className="rounded border border-slate-700 px-1.5 py-0.5 text-[10px] text-sky-300 hover:bg-slate-800"
              >
                DHCP
              </button>
              <button
                type="button"
                onClick={() => onSave({ up: !iface.up })}
                className={`rounded px-2 py-0.5 text-[10px] font-medium ${
                  iface.up
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-rose-500/20 text-rose-300'
                }`}
              >
                {iface.up ? 'UP' : 'DOWN'}
              </button>
            </>
          )}
        </div>
      </div>

      {iface.kind !== 'loopback' && (
        <div className="grid grid-cols-12 gap-1.5 font-mono text-[11px]">
          <input
            type="text"
            value={ip}
            onChange={(e) => setIp(e.target.value)}
            placeholder="IPv4"
            aria-label={`${iface.name} IPv4`}
            className="col-span-5 rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-slate-100"
          />
          <input
            type="text"
            value={prefix}
            onChange={(e) => setPrefix(e.target.value)}
            placeholder="/24"
            aria-label={`${iface.name} Prefix`}
            className="col-span-2 rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-slate-100"
          />
          <input
            type="text"
            value={gw}
            onChange={(e) => setGw(e.target.value)}
            placeholder="Gateway"
            aria-label={`${iface.name} Gateway`}
            className="col-span-3 rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-slate-100"
          />
          <button
            type="button"
            onClick={() =>
              onSave({
                ipCidr: `${ip.trim()}/${Number.parseInt(prefix, 10) || 24}`,
                gateway: gw.trim(),
              })
            }
            className="col-span-2 rounded bg-emerald-600 py-1 text-[10px] text-white hover:bg-emerald-500"
          >
            Apply
          </button>
        </div>
      )}
    </div>
  );
}
