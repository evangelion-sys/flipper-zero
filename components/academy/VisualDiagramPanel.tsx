'use client';

import React, { useState } from 'react';
import type { VisualDiagramKind } from '@/core/academy/types';
import { cn } from '@/lib/utils';

interface DiagramNodeSpec {
  id: string;
  label: string;
  sublabel: string;
  x: number;
  y: number;
  w: number;
  h: number;
  detail: string;
}

const DIAGRAM_SPECS: Record<
  VisualDiagramKind,
  {
    title: string;
    nodes: DiagramNodeSpec[];
    edges: Array<{ x1: number; y1: number; x2: number; y2: number; label?: string }>;
  }
> = {
  'mcu-bus-architecture': {
    title: 'Dual-Core MCU & Peripheral Bus Topology',
    nodes: [
      { id: 'cpu', label: 'Cortex-M4 Core', sublabel: 'Main Execution', x: 24, y: 26, w: 148, h: 58, detail: 'Executes RTOS tasks, UI framebuffer updates, and memory-mapped I/O writes.' },
      { id: 'bus', label: 'AHB / APB Bus', sublabel: 'Register Matrix', x: 218, y: 26, w: 148, h: 58, detail: 'Arbitrates memory transfers across SRAM, Flash, GPIO ports, and serial peripherals.' },
      { id: 'gpio', label: '3.3V GPIO / Buses', sublabel: 'UART · SPI · I2C', x: 412, y: 26, w: 164, h: 58, detail: 'Pin mux maps physical header pins safely within clamped 3.3 V logic tolerances.' },
      { id: 'radio', label: 'Radio Co-Processor', sublabel: 'Sub-GHz / BLE', x: 218, y: 122, w: 148, h: 56, detail: 'Handles deterministic RF bursts, CC1101 registers, and GAP/GATT baseband events.' },
      { id: 'mem', label: 'Flash + VFS Storage', sublabel: 'Persistent Data', x: 24, y: 122, w: 148, h: 56, detail: 'Separates firmware flash from synthetic capture storage mounted on VFS/SD.' },
    ],
    edges: [
      { x1: 172, y1: 55, x2: 218, y2: 55 },
      { x1: 366, y1: 55, x2: 412, y2: 55 },
      { x1: 98, y1: 84, x2: 98, y2: 122 },
      { x1: 292, y1: 84, x2: 292, y2: 122 },
    ],
  },
  'subghz-ask-fsk': {
    title: 'Sub-GHz ASK/OOK vs. 2-FSK Signal Encoding',
    nodes: [
      { id: 'ook', label: 'ASK / OOK Burst', sublabel: '1 = Full · 0 = Off', x: 24, y: 26, w: 168, h: 64, detail: 'Carrier envelope turns ON for binary 1 and drops to zero carrier power for binary 0.' },
      { id: 'fsk', label: '2-FSK Frequency Shift', sublabel: 'f0 - dev / f0 + dev', x: 222, y: 26, w: 168, h: 64, detail: 'Maintains constant envelope while shifting carrier between two mark/space tones.' },
      { id: 'fft', label: 'FFT Spectrum Lobes', sublabel: 'Center vs. Twin Peaks', x: 420, y: 26, w: 156, h: 64, detail: 'ASK centers power at f0; 2-FSK reveals twin symmetric spectral lobes around f0.' },
      { id: 'sec', label: 'Rolling Counter Sync', sublabel: 'Replay Resistance', x: 222, y: 118, w: 220, h: 58, detail: 'Encrypted incrementing sequence numbers ensure captured replays cannot re-trigger receivers.' },
    ],
    edges: [
      { x1: 192, y1: 58, x2: 222, y2: 58 },
      { x1: 390, y1: 58, x2: 420, y2: 58 },
      { x1: 306, y1: 90, x2: 306, y2: 118 },
    ],
  },
  'nfc-ndef-frames': {
    title: '13.56 MHz Contactless Anti-Collision & NDEF Sequence',
    nodes: [
      { id: 'rf', label: '13.56 MHz Field', sublabel: 'REQA / WUPA Wake', x: 20, y: 36, w: 124, h: 62, detail: 'Reader RF coil inductively energizes passive tag LC resonator and transmits poll frames.' },
      { id: 'uid', label: 'ATQA & UID', sublabel: 'Anti-Collision', x: 164, y: 36, w: 124, h: 62, detail: 'Tag responds with ATQA capability flags and unique 4/7-byte UID over load modulation.' },
      { id: 'sak', label: 'SELECT & SAK', sublabel: 'Protocol Class', x: 308, y: 36, w: 124, h: 62, detail: 'Reader selects single UID; SAK confirms NTAG/Ultralight vs. ISO-DEP smartcard.' },
      { id: 'ndef', label: 'TLV NDEF Pages', sublabel: 'URI / Text Payload', x: 452, y: 36, w: 126, h: 62, detail: 'Structured NDEF record bytes store interoperable URIs, MIME objects, or UTF-8 text.' },
    ],
    edges: [
      { x1: 144, y1: 67, x2: 164, y2: 67 },
      { x1: 288, y1: 67, x2: 308, y2: 67 },
      { x1: 432, y1: 67, x2: 452, y2: 67 },
    ],
  },
  'spi-cpol-cpha': {
    title: 'Clocked Serial Timing: UART / SPI / I2C Verification',
    nodes: [
      { id: 'uart', label: 'UART Async Frame', sublabel: 'Start · D0-D7 · Stop', x: 20, y: 26, w: 168, h: 60, detail: 'Clockless TX/RX requires exact shared baud rate to avoid stop-bit framing errors.' },
      { id: 'spi', label: 'SPI Full-Duplex', sublabel: 'CS · SCLK · MOSI/MISO', x: 214, y: 26, w: 172, h: 60, detail: 'CPOL selects idle clock polarity; CPHA selects leading vs. trailing sampling edge.' },
      { id: 'i2c', label: 'I2C Two-Wire', sublabel: 'START · 7b+R/W · ACK', x: 412, y: 26, w: 166, h: 60, detail: 'Open-drain SDA pulls LOW on 9th clock for ACK or floats HIGH for unaddressed NACK.' },
      { id: 'la', label: 'Logic Decoder', sublabel: 'Edge-to-Byte Trace', x: 184, y: 118, w: 232, h: 58, detail: 'Samples wire transitions at >4x clock rate to reconstruct framed bytes reliably.' },
    ],
    edges: [
      { x1: 104, y1: 86, x2: 240, y2: 118 },
      { x1: 300, y1: 86, x2: 300, y2: 118 },
      { x1: 495, y1: 86, x2: 360, y2: 118 },
    ],
  },
  'linux-process-tree': {
    title: 'Virtual OS POSIX Tree, PID Hierarchy & Daemons',
    nodes: [
      { id: 'init', label: 'PID 1 · systemd-sim', sublabel: 'Protected Root Init', x: 24, y: 26, w: 168, h: 60, detail: 'Supervises system boot, service lifecycles, and prevents accidental termination.' },
      { id: 'svc', label: 'Service Daemons', sublabel: 'syslog · dns · net', x: 222, y: 26, w: 168, h: 60, detail: 'Background infrastructure units managed cleanly via start, stop, and restart.' },
      { id: 'usr', label: 'User Space PIDs', sublabel: 'Shell · Monitor · Apps', x: 420, y: 26, w: 158, h: 60, detail: 'Unprivileged apps and runaway test jobs inspected via `ps` and safely signal-stopped.' },
      { id: 'vfs', label: 'POSIX VFS Tree', sublabel: '/etc · /var/log · /home', x: 150, y: 118, w: 300, h: 58, detail: 'Unified path hierarchy separating immutable system configs from user notes and /mnt.' },
    ],
    edges: [
      { x1: 192, y1: 56, x2: 222, y2: 56 },
      { x1: 390, y1: 56, x2: 420, y2: 56 },
      { x1: 300, y1: 86, x2: 300, y2: 118 },
    ],
  },
  'tcpip-subnet-routing': {
    title: 'IPv4 CIDR Subnets, Routing, DNS & Packet Inspection',
    nodes: [
      { id: 'host', label: 'Flipper One eth0', sublabel: '10.10.0.10/24', x: 20, y: 34, w: 126, h: 62, detail: 'Interface IP and /24 mask define on-link peers vs. packets forwarded to default gateway.' },
      { id: 'rtr', label: 'Lab Router GW', sublabel: '10.10.0.1 -> .20.1', x: 168, y: 34, w: 126, h: 62, detail: 'Forwards cross-subnet traffic matching 0.0.0.0/0 or explicit static routes.' },
      { id: 'fw', label: 'Inbound Firewall', sublabel: 'ALLOW / DENY Filter', x: 316, y: 34, w: 126, h: 62, detail: 'Evaluates protocol, source CIDR, and rule state to permit or drop inbound frames.' },
      { id: 'dns', label: 'DNS & Server', sublabel: 'A Record -> .20', x: 464, y: 34, w: 116, h: 62, detail: 'Resolves hostnames such as fileserver.lab.local cleanly to destination IPv4.' },
    ],
    edges: [
      { x1: 146, y1: 65, x2: 168, y2: 65 },
      { x1: 294, y1: 65, x2: 316, y2: 65 },
      { x1: 442, y1: 65, x2: 464, y2: 65 },
    ],
  },
};

export function VisualDiagramPanel({
  kind,
  caption,
  highlights,
}: {
  kind: VisualDiagramKind;
  caption: string;
  highlights: string[];
}) {
  const spec = DIAGRAM_SPECS[kind];
  const [selectedId, setSelectedId] = useState<string>(spec.nodes[0]?.id ?? '');
  const selectedNode = spec.nodes.find((n) => n.id === selectedId) ?? spec.nodes[0];

  return (
    <div className="rounded-lg border border-border bg-background/70 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-mono text-emerald-400">{spec.title}</span>
        <span className="text-muted-foreground">Select a block to inspect signal flow</span>
      </div>

      <div className="overflow-x-auto">
        <svg
          viewBox="0 0 600 195"
          className="w-full min-w-[460px] h-auto select-none"
          role="img"
          aria-label={spec.title}
        >
          <defs>
            <marker
              id={`arrow-${kind}`}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 8 5 L 0 9 z" fill="#334155" />
            </marker>
          </defs>

          {spec.edges.map((edge, idx) => (
            <line
              key={idx}
              x1={edge.x1}
              y1={edge.y1}
              x2={edge.x2}
              y2={edge.y2}
              stroke="#334155"
              strokeWidth="2"
              markerEnd={`url(#arrow-${kind})`}
            />
          ))}

          {spec.nodes.map((node) => {
            const isSelected = node.id === selectedNode?.id;
            return (
              <g
                key={node.id}
                onClick={() => setSelectedId(node.id)}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedId(node.id);
                  }
                }}
              >
                <rect
                  x={node.x}
                  y={node.y}
                  width={node.w}
                  height={node.h}
                  rx="6"
                  fill={isSelected ? '#0f2922' : '#0e1218'}
                  stroke={isSelected ? '#10b981' : '#1e2631'}
                  strokeWidth={isSelected ? '2' : '1.25'}
                />
                <text
                  x={node.x + node.w / 2}
                  y={node.y + 24}
                  textAnchor="middle"
                  fill={isSelected ? '#6ee7b7' : '#f1f5f9'}
                  fontSize="11.5"
                  fontWeight="600"
                  fontFamily="var(--font-mono), monospace"
                >
                  {node.label}
                </text>
                <text
                  x={node.x + node.w / 2}
                  y={node.y + 42}
                  textAnchor="middle"
                  fill="#94a3b8"
                  fontSize="9.5"
                >
                  {node.sublabel}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {selectedNode && (
        <div className="rounded-md border border-emerald-500/30 bg-emerald-500/5 px-3 py-2 text-xs text-slate-200">
          <span className="font-mono text-emerald-400">{selectedNode.label}:</span>{' '}
          {selectedNode.detail}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5 text-[11px] text-muted-foreground">
        <span>{caption}</span>
        <span className={cn('font-mono text-slate-400')}>
          {highlights.join(' · ')}
        </span>
      </div>
    </div>
  );
}
