'use client';

import React from 'react';
import type { WaveformPoint } from '@/core/protocol-labs/types';
import type { SpectrumBin } from '@/core/protocol-labs/fixtures/subghzFixtures';

interface SignalVisualizerProps {
  title: string;
  subtitle?: string;
  xAxisLabel?: string;
  yAxisLabel?: string;
  waveform: WaveformPoint[];
  compareWaveform?: WaveformPoint[];
  compareLabel?: string;
  spectrum?: SpectrumBin[];
  mode?: 'analog' | 'digital';
}

function buildPolylinePoints(
  points: WaveformPoint[],
  width: number,
  height: number,
  padding: number,
  mode: 'analog' | 'digital',
): string {
  if (points.length === 0) return '';
  const plotW = width - padding * 2;
  const plotH = height - padding * 2;
  const coords: string[] = [];

  for (let i = 0; i < points.length; i += 1) {
    const x = padding + (points.length === 1 ? plotW / 2 : (i / (points.length - 1)) * plotW);
    const normY = (1.2 - points[i].amplitude) / 2.4;
    const clampedY = padding + Math.max(0, Math.min(1, normY)) * plotH;

    if (mode === 'digital' && i > 0) {
      const prevNormY = (1.2 - points[i - 1].amplitude) / 2.4;
      const prevY = padding + Math.max(0, Math.min(1, prevNormY)) * plotH;
      coords.push(`${x.toFixed(1)},${prevY.toFixed(1)}`);
    }
    coords.push(`${x.toFixed(1)},${clampedY.toFixed(1)}`);
  }

  return coords.join(' ');
}

export function SignalVisualizer({
  title,
  subtitle,
  xAxisLabel = 'Time (µs)',
  yAxisLabel = 'Normalized Amplitude',
  waveform,
  compareWaveform,
  compareLabel,
  spectrum,
  mode = 'analog',
}: SignalVisualizerProps) {
  const svgW = 640;
  const svgH = 190;
  const pad = 22;

  const primaryPoints = buildPolylinePoints(waveform, svgW, svgH, pad, mode);
  const secondaryPoints =
    compareWaveform && compareWaveform.length > 0
      ? buildPolylinePoints(compareWaveform, svgW, svgH, pad, mode)
      : '';

  const maxTimeUs = waveform.length > 0 ? waveform[waveform.length - 1].timeUs : 0;

  return (
    <div className="rounded-lg border border-border bg-card p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
        <div>
          <h3 className="font-display text-sm font-semibold text-foreground">{title}</h3>
          {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-3 font-mono text-[11px] text-muted-foreground">
          <span className="text-emerald-400">● Primary Signal</span>
          {secondaryPoints && (
            <span className="text-amber-400">● {compareLabel ?? 'Comparison'}</span>
          )}
        </div>
      </div>

      <div className="rounded-md border border-border bg-[#0A0F14] p-2">
        {waveform.length === 0 ? (
          <div className="h-[190px] flex items-center justify-center text-xs font-mono text-muted-foreground">
            Awaiting synthetic waveform data...
          </div>
        ) : (
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            role="img"
            aria-label={`${title} waveform plot`}
            className="w-full h-44 sm:h-48 overflow-visible"
          >
            {/* Reference gridlines */}
            {[0.2, 0.5, 0.8].map((ratio) => {
              const y = pad + ratio * (svgH - pad * 2);
              return (
                <line
                  key={ratio}
                  x1={pad}
                  x2={svgW - pad}
                  y1={y}
                  y2={y}
                  stroke="#1E293B"
                  strokeDasharray={ratio === 0.5 ? undefined : '4 4'}
                  strokeWidth={1}
                />
              );
            })}
            <line
              x1={pad}
              x2={pad}
              y1={pad}
              y2={svgH - pad}
              stroke="#334155"
              strokeWidth={1}
            />
            <line
              x1={pad}
              x2={svgW - pad}
              y1={svgH - pad}
              y2={svgH - pad}
              stroke="#334155"
              strokeWidth={1}
            />

            {secondaryPoints && (
              <polyline
                fill="none"
                stroke="#F59E0B"
                strokeOpacity={0.75}
                strokeWidth={1.75}
                points={secondaryPoints}
              />
            )}

            <polyline
              fill="none"
              stroke="#34D399"
              strokeWidth={2}
              points={primaryPoints}
            />

            <text x={pad} y={13} fill="#94A3B8" fontSize="10" fontFamily="monospace">
              {yAxisLabel}
            </text>
            <text
              x={svgW - pad}
              y={svgH - 5}
              textAnchor="end"
              fill="#94A3B8"
              fontSize="10"
              fontFamily="monospace"
            >
              {xAxisLabel} (0 – {maxTimeUs} µs)
            </text>
          </svg>
        )}
      </div>

      {/* Optional Spectrum Analyzer View (used in Sub-GHz lab) */}
      {spectrum && spectrum.length > 0 && (
        <div className="space-y-2 border-t border-border pt-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-foreground">Synthetic Frequency Spectrum</span>
            <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
              {spectrum[0].frequencyMhz} MHz — {spectrum[spectrum.length - 1].frequencyMhz} MHz
            </span>
          </div>
          <div
            className="rounded-md border border-border bg-[#0A0F14] p-3 h-28 flex items-end gap-1"
            role="img"
            aria-label="Synthetic RF spectrum distribution"
          >
            {spectrum.map((bin) => {
              const heightPct = Math.max(8, Math.min(100, ((bin.powerDbm + 110) / 92) * 100));
              return (
                <div
                  key={bin.frequencyMhz}
                  title={`${bin.frequencyMhz} MHz: ${bin.powerDbm} dBm`}
                  className="flex-1 flex flex-col items-center justify-end h-full"
                >
                  <div
                    style={{ height: `${heightPct}%` }}
                    className={
                      bin.isCarrierPeak
                        ? 'w-full rounded-t-xs bg-emerald-400'
                        : 'w-full rounded-t-xs bg-slate-600'
                    }
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
