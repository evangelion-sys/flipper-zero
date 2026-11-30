'use client';

import React from 'react';

export interface InspectorRow {
  label: string;
  value: string;
  highlight?: boolean;
}

export function ProtocolInspector({
  title,
  subtitle,
  rows,
}: {
  title: string;
  subtitle?: string;
  rows: InspectorRow[];
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-4 space-y-3">
      <div className="border-b border-border pb-2">
        <h3 className="font-display text-sm font-semibold text-foreground">{title}</h3>
        {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
      </div>
      <div className="divide-y divide-border text-xs">
        {rows.map((row) => (
          <div key={row.label} className="py-2 flex items-center justify-between gap-3">
            <span className="text-muted-foreground">{row.label}</span>
            <span
              className={
                row.highlight
                  ? 'font-mono text-emerald-400 text-right break-all'
                  : 'font-mono text-foreground text-right break-all'
              }
            >
              {row.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DataInspector({
  title,
  columns,
  rows,
}: {
  title: string;
  columns: string[];
  rows: Array<{ id: string; cells: string[]; accent?: boolean }>;
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-4 space-y-3">
      <h3 className="font-display text-sm font-semibold text-foreground border-b border-border pb-2">
        {title}
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs font-mono">
          <thead>
            <tr className="border-b border-border text-muted-foreground">
              {columns.map((col) => (
                <th key={col} className="py-1.5 pr-3 font-medium">
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((row) => (
              <tr key={row.id}>
                {row.cells.map((cell, idx) => (
                  <td
                    key={idx}
                    className={
                      idx === 0 && row.accent
                        ? 'py-1.5 pr-3 text-emerald-400'
                        : 'py-1.5 pr-3 text-foreground'
                    }
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
