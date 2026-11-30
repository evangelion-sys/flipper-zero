'use client';

import React, { useState } from 'react';
import { Play, RotateCw, Square, Terminal } from 'lucide-react';
import { getSharedVirtualOSKernel, useVirtualOSStore } from '@/stores/useVirtualOSStore';

export function ProcessManagerApp() {
  const revision = useVirtualOSStore((s) => s.revision);
  const stopProcess = useVirtualOSStore((s) => s.stopProcess);
  const controlService = useVirtualOSStore((s) => s.controlService);

  const kernel = getSharedVirtualOSKernel();
  void revision;
  const processes = kernel.processes.listProcesses();
  const services = kernel.services.listServices();
  const [feedback, setFeedback] = useState<string | null>(null);

  return (
    <div className="h-full overflow-y-auto bg-[#0D1218] p-4 text-slate-100 space-y-4 text-xs">
      {feedback && (
        <div className="rounded border border-slate-700 bg-slate-900 px-3 py-1.5 text-[11px] text-amber-300">
          {feedback}
        </div>
      )}

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium">Virtual Process Table</h3>
          <span className="text-[11px] text-slate-400 tabular-nums">
            {processes.length} active entries
          </span>
        </div>
        <div className="overflow-x-auto rounded-lg border border-slate-800 bg-[#10161D]">
          <table className="w-full text-left font-mono text-[11px]">
            <thead className="border-b border-slate-800 text-slate-400">
              <tr>
                <th className="px-2.5 py-2">PID</th>
                <th className="px-2.5 py-2">Name</th>
                <th className="px-2.5 py-2">User</th>
                <th className="px-2.5 py-2">State</th>
                <th className="px-2.5 py-2 text-right">%CPU</th>
                <th className="px-2.5 py-2 text-right">Mem</th>
                <th className="px-2.5 py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 tabular-nums">
              {processes.map((proc) => (
                <tr key={proc.pid} className="hover:bg-slate-800/30">
                  <td className="px-2.5 py-1.5 text-emerald-300">{proc.pid}</td>
                  <td className="px-2.5 py-1.5 text-slate-100">{proc.name}</td>
                  <td className="px-2.5 py-1.5 text-slate-400">{proc.user}</td>
                  <td className="px-2.5 py-1.5 text-slate-300">{proc.status}</td>
                  <td className="px-2.5 py-1.5 text-right">{proc.cpuPercent.toFixed(1)}</td>
                  <td className="px-2.5 py-1.5 text-right">{proc.memoryMb}M</td>
                  <td className="px-2.5 py-1.5 text-right">
                    {proc.protectedSystem ? (
                      <span className="text-[10px] text-slate-500">protected</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          const res = stopProcess(proc.pid);
                          setFeedback(
                            res.ok
                              ? `Stopped process PID ${proc.pid} (${proc.name})`
                              : res.error ?? 'Failed',
                          );
                        }}
                        className="rounded border border-rose-500/40 px-2 py-0.5 text-[10px] text-rose-300 hover:bg-rose-500/10"
                      >
                        Stop
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center gap-1.5 text-sm font-medium">
          <Terminal className="h-4 w-4 text-emerald-400" />
          <span>Service Manager (systemctl)</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {services.map((svc) => (
            <div
              key={svc.name}
              className="rounded-lg border border-slate-800 bg-[#121821] p-3 flex flex-col justify-between gap-2"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono font-medium text-slate-100">
                    {svc.name}.service
                  </span>
                  <span
                    className={`font-mono text-[11px] ${
                      svc.status === 'active' ? 'text-emerald-400' : 'text-amber-300'
                    }`}
                  >
                    {svc.status}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-400">{svc.description}</p>
              </div>

              <div className="flex items-center gap-1.5 pt-1">
                {svc.status !== 'active' ? (
                  <button
                    type="button"
                    onClick={() => {
                      const res = controlService(svc.name, 'start');
                      setFeedback(res.ok ? `Started ${svc.name}` : res.error ?? 'Failed');
                    }}
                    className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2 py-1 text-[10px] text-white"
                  >
                    <Play className="h-2.5 w-2.5" />
                    Start
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      const res = controlService(svc.name, 'stop');
                      setFeedback(res.ok ? `Stopped ${svc.name}` : res.error ?? 'Failed');
                    }}
                    className="inline-flex items-center gap-1 rounded border border-slate-700 px-2 py-1 text-[10px] text-slate-300 hover:bg-slate-800"
                  >
                    <Square className="h-2.5 w-2.5" />
                    Stop
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const res = controlService(svc.name, 'restart');
                    setFeedback(res.ok ? `Restarted ${svc.name}` : res.error ?? 'Failed');
                  }}
                  className="inline-flex items-center gap-1 rounded border border-slate-700 px-2 py-1 text-[10px] text-slate-300 hover:bg-slate-800"
                >
                  <RotateCw className="h-2.5 w-2.5" />
                  Restart
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
