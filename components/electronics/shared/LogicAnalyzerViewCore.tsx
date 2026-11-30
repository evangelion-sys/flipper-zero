'use client';

import React, { useMemo } from 'react';
import { Activity, Eye, EyeOff, ZoomIn, ZoomOut, ChevronLeft, ChevronRight } from 'lucide-react';
import type { LogicChannelState, LogicDecodedItem, LogicEventMarker } from '@/core/electronics/types';
import type { EdgeStatistics } from '@/core/electronics/logicDecoders';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface LogicAnalyzerViewCoreProps {
  title?: string;
  sourceLabel: string;
  sampleRateHz: number;
  timeStepUs: number;
  channels: LogicChannelState[];
  edgeStats: Record<string, EdgeStatistics>;
  decodedItems: LogicDecodedItem[];
  markers?: LogicEventMarker[];
  zoomLevel: number;
  panOffset: number;
  cursorIndex: number;
  compact?: boolean;
  onToggleChannel: (channelId: string) => void;
  onSetZoom: (zoom: number) => void;
  onSetPan: (pan: number) => void;
  onSetCursor: (idx: number) => void;
  toolbarExtra?: React.ReactNode;
}

export function LogicAnalyzerViewCore({
  title = 'Digital Logic Trace Viewer',
  sourceLabel,
  sampleRateHz,
  timeStepUs,
  channels,
  edgeStats,
  decodedItems,
  markers = [],
  zoomLevel,
  panOffset,
  cursorIndex,
  compact = false,
  onToggleChannel,
  onSetZoom,
  onSetPan,
  onSetCursor,
  toolbarExtra,
}: LogicAnalyzerViewCoreProps) {
  const totalSamples = Math.max(0, ...channels.map((c) => c.samples.length));
  const visibleChannels = useMemo(() => channels.filter((c) => c.visible), [channels]);

  const windowCount = Math.max(
    16,
    Math.round((totalSamples || 32) / Math.max(1, zoomLevel)),
  );
  const maxPan = Math.max(0, totalSamples - windowCount);
  const startIdx = Math.min(panOffset, maxPan);
  const endIdx = Math.min(totalSamples, startIdx + windowCount);

  const svgWidth = 760;
  const rowHeight = compact ? 38 : 48;
  const labelWidth = 110;
  const plotWidth = svgWidth - labelWidth - 16;
  const svgHeight = Math.max(1, visibleChannels.length) * rowHeight + 24;

  const sampleToX = (idx: number): number => {
    const span = Math.max(1, endIdx - startIdx - 1);
    const ratio = (idx - startIdx) / span;
    return labelWidth + Math.max(0, Math.min(1, ratio)) * plotWidth;
  };

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (totalSamples === 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * svgWidth - labelWidth;
    if (relX < 0) return;
    const ratio = Math.max(0, Math.min(1, relX / plotWidth));
    const idx = Math.round(startIdx + ratio * Math.max(1, endIdx - startIdx - 1));
    onSetCursor(idx);
  };

  const cursorTimeUs = Number((cursorIndex * timeStepUs).toFixed(2));

  return (
    <div className="rounded-lg border border-border bg-card p-4 space-y-3">
      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-2.5">
        <div className="min-w-0 space-y-0.5">
          <div className="flex items-center gap-2 text-xs font-medium text-foreground">
            <Activity className="h-4 w-4 text-emerald-400 shrink-0" />
            <span>{title}</span>
            <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
              {totalSamples} / 2048 smpl · {(sampleRateHz / 1000).toFixed(1)} kHz
            </span>
          </div>
          <div className="font-mono text-[11px] text-muted-foreground truncate">{sourceLabel}</div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {toolbarExtra}
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => onSetZoom(Math.max(1, zoomLevel / 1.5))}
            disabled={zoomLevel <= 1}
            aria-label="Zoom out trace"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </Button>
          <span className="font-mono text-[11px] text-foreground tabular-nums px-1">
            {zoomLevel.toFixed(1)}x
          </span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => onSetZoom(Math.min(8, zoomLevel * 1.5))}
            disabled={zoomLevel >= 8 || totalSamples === 0}
            aria-label="Zoom in trace"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => onSetPan(Math.max(0, startIdx - Math.ceil(windowCount * 0.25)))}
            disabled={startIdx <= 0}
            aria-label="Pan trace left"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => onSetPan(Math.min(maxPan, startIdx + Math.ceil(windowCount * 0.25)))}
            disabled={startIdx >= maxPan}
            aria-label="Pan trace right"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Channel toggles + edge stats */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {channels.map((ch) => {
            const stats = edgeStats[ch.id];
            const valAtCursor = ch.samples[cursorIndex] ?? 0;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => onToggleChannel(ch.id)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded border px-2 py-1 font-mono text-[11px] cursor-pointer transition-colors whitespace-nowrap',
                  ch.visible
                    ? 'border-border bg-background text-foreground'
                    : 'border-border/50 bg-background/40 text-muted-foreground opacity-60',
                )}
              >
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{ backgroundColor: ch.color }}
                />
                <span>{ch.name}</span>
                {ch.samples.length > 0 && (
                  <span className="text-muted-foreground tabular-nums">
                    ={valAtCursor} · {stats ? `${stats.risingEdges}↑/${stats.fallingEdges}↓` : ''}
                  </span>
                )}
                {ch.visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 font-mono text-[11px] text-muted-foreground tabular-nums">
          <span>
            Cursor #{cursorIndex} ({cursorTimeUs} µs)
          </span>
          {totalSamples > 1 && (
            <input
              type="range"
              aria-label="Logic analyzer sample cursor"
              min={0}
              max={totalSamples - 1}
              value={cursorIndex}
              onChange={(e) => onSetCursor(Number(e.target.value))}
              className="w-24 accent-emerald-400"
            />
          )}
        </div>
      </div>

      {/* Digital waveform canvas */}
      {totalSamples === 0 ? (
        <div className="rounded border border-dashed border-border bg-background/40 py-8 text-center text-xs text-muted-foreground font-mono">
          No captured digital samples yet. Start a UART, SPI, I²C, GPIO, or Workbench action to inspect traces.
        </div>
      ) : (
        <div className="overflow-hidden rounded border border-border bg-background/80">
          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="w-full h-auto cursor-crosshair select-none"
            role="img"
            aria-label="Multi-channel digital logic timing diagram"
            onClick={handleSvgClick}
          >
            {/* Subtle vertical grid lines */}
            {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
              const gx = labelWidth + frac * plotWidth;
              return (
                <line
                  key={frac}
                  x1={gx}
                  y1={8}
                  x2={gx}
                  y2={svgHeight - 12}
                  stroke="#1e293b"
                  strokeDasharray="3 3"
                  strokeWidth={1}
                />
              );
            })}

            {/* Event markers */}
            {markers
              .filter((m) => m.sampleIndex >= startIdx && m.sampleIndex <= endIdx)
              .slice(0, 8)
              .map((m) => {
                const mx = sampleToX(m.sampleIndex);
                return (
                  <g key={`${m.sampleIndex}-${m.label}`}>
                    <line
                      x1={mx}
                      y1={14}
                      x2={mx}
                      y2={svgHeight - 10}
                      stroke="#334155"
                      strokeDasharray="2 2"
                    />
                    <text x={mx + 3} y={12} fill="#94a3b8" fontSize="9" fontFamily="monospace">
                      {m.label.slice(0, 12)}
                    </text>
                  </g>
                );
              })}

            {/* Channels */}
            {visibleChannels.map((ch, rowIdx) => {
              const yTop = 22 + rowIdx * rowHeight;
              const yHigh = yTop + 4;
              const yLow = yTop + rowHeight - 10;

              let pathD = '';
              for (let i = startIdx; i < endIdx; i += 1) {
                const val = ch.samples[i] ?? 0;
                const y = val === 1 ? yHigh : yLow;
                const x = sampleToX(i);
                const xNext = i + 1 < endIdx ? sampleToX(i + 1) : x + Math.max(4, plotWidth / Math.max(1, endIdx - startIdx));
                if (i === startIdx) {
                  pathD += `M ${x.toFixed(1)} ${y.toFixed(1)} L ${xNext.toFixed(1)} ${y.toFixed(1)}`;
                } else {
                  const prevVal = ch.samples[i - 1] ?? 0;
                  const prevY = prevVal === 1 ? yHigh : yLow;
                  if (prevY !== y) {
                    pathD += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
                  }
                  pathD += ` L ${xNext.toFixed(1)} ${y.toFixed(1)}`;
                }
              }

              return (
                <g key={ch.id}>
                  <rect
                    x={4}
                    y={yTop}
                    width={labelWidth - 12}
                    height={rowHeight - 6}
                    rx={4}
                    fill="#0f172a"
                    stroke="#1e293b"
                  />
                  <text
                    x={12}
                    y={yTop + (rowHeight - 6) / 2 + 4}
                    fill={ch.color}
                    fontSize="11"
                    fontFamily="monospace"
                    fontWeight="600"
                  >
                    {ch.name.slice(0, 11)}
                  </text>
                  <line
                    x1={labelWidth}
                    y1={yLow}
                    x2={labelWidth + plotWidth}
                    y2={yLow}
                    stroke="#1e293b"
                    strokeWidth={0.75}
                  />
                  {pathD && (
                    <path
                      d={pathD}
                      fill="none"
                      stroke={ch.color}
                      strokeWidth={2}
                      strokeLinejoin="miter"
                    />
                  )}
                </g>
              );
            })}

            {/* Interactive Cursor */}
            {cursorIndex >= startIdx && cursorIndex <= endIdx && (
              <line
                x1={sampleToX(cursorIndex)}
                y1={14}
                x2={sampleToX(cursorIndex)}
                y2={svgHeight - 6}
                stroke="#f8fafc"
                strokeWidth={1.25}
                strokeDasharray="4 2"
              />
            )}
          </svg>
        </div>
      )}

      {/* Decoded Protocol Items Strip */}
      {decodedItems.length > 0 && (
        <div className="space-y-1.5">
          <div className="font-mono text-[11px] uppercase text-muted-foreground">
            Algorithmic Protocol Decoder Output ({decodedItems.length} frames)
          </div>
          <div className="flex flex-wrap gap-1.5">
            {decodedItems.slice(0, 20).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSetCursor(item.startSample)}
                title={item.detail}
                className={cn(
                  'rounded border px-2 py-1 text-[11px] font-mono cursor-pointer transition-colors whitespace-nowrap',
                  item.status === 'framing-error' || item.status === 'nack'
                    ? 'border-amber-500/50 bg-amber-950/30 text-amber-300'
                    : item.status === 'ok'
                      ? 'border-emerald-500/40 bg-emerald-950/25 text-emerald-300'
                      : 'border-border bg-background text-muted-foreground',
                )}
              >
                {item.label} <span className="opacity-70">@{item.startSample}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
