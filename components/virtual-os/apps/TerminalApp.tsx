'use client';

import React, { useRef, useState } from 'react';
import { CornerDownLeft, RotateCcw, Terminal as TerminalIcon } from 'lucide-react';
import { getSharedVirtualOSKernel, useVirtualOSStore } from '@/stores/useVirtualOSStore';

const QUICK_COMMANDS = [
  'help',
  'ls -la /',
  'ls /mnt/flipper-vfs',
  'cat /etc/os-release',
  'ps aux',
  'systemctl list',
  'ip addr',
  'ping fileserver.lab.local',
];

export function TerminalApp() {
  const revision = useVirtualOSStore((s) => s.revision);
  const executeCommand = useVirtualOSStore((s) => s.executeCommand);

  const kernel = getSharedVirtualOSKernel();
  void revision;
  const transcript = kernel.shell.getTranscript();
  const cmdHistory = kernel.shell.getCommandHistory();
  const cwd = kernel.getCwd();
  const user = kernel.getActiveUser();
  const hostname = kernel.getSettings().hostname;

  const [input, setInput] = useState('');
  const [historyCursor, setHistoryCursor] = useState<number>(-1);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const runCmd = (line: string) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    executeCommand(trimmed);
    setInput('');
    setHistoryCursor(-1);
    setSuggestions([]);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      runCmd(input);
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (cmdHistory.length === 0) return;
      const nextIdx = Math.min(cmdHistory.length - 1, historyCursor + 1);
      setHistoryCursor(nextIdx);
      setInput(cmdHistory[nextIdx] ?? '');
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyCursor <= 0) {
        setHistoryCursor(-1);
        setInput('');
      } else {
        const nextIdx = historyCursor - 1;
        setHistoryCursor(nextIdx);
        setInput(cmdHistory[nextIdx] ?? '');
      }
      return;
    }

    if (e.key === 'Tab') {
      e.preventDefault();
      const matches = kernel.shell.autocomplete(input, kernel);
      if (matches.length === 1) {
        setInput(matches[0]);
        setSuggestions([]);
      } else if (matches.length > 1) {
        setSuggestions(matches.slice(0, 8));
      }
    }
  };

  return (
    <div
      className="flex h-full flex-col bg-[#080B0F] text-slate-100 font-mono text-xs"
      onClick={() => inputRef.current?.focus()}
    >
      {/* Quick-Run Command Bar */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-800 bg-[#0F141B] px-3 py-2">
        <TerminalIcon className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
        <span className="text-[11px] text-slate-400 mr-1">Quick run:</span>
        {QUICK_COMMANDS.map((cmd) => (
          <button
            key={cmd}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              runCmd(cmd);
            }}
            className="rounded border border-slate-700 bg-slate-900 px-2 py-0.5 text-[11px] text-slate-200 hover:border-emerald-500/60 hover:text-emerald-300"
          >
            {cmd}
          </button>
        ))}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            executeCommand('clear');
          }}
          className="ml-auto inline-flex items-center gap-1 rounded border border-slate-700 px-2 py-0.5 text-[11px] text-slate-400 hover:text-white"
        >
          <RotateCcw className="h-3 w-3" />
          Clear
        </button>
      </div>

      {/* Transcript Scrollback */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5 leading-relaxed">
        {transcript.map((item) => (
          <div key={item.id} className="space-y-1">
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="text-emerald-400">{item.prompt}</span>
              <span className="text-white font-semibold">{item.command}</span>
            </div>
            {item.output && (
              <pre
                className={`whitespace-pre-wrap break-words pl-1 ${
                  item.exitCode !== 0 ? 'text-amber-300' : 'text-slate-300'
                }`}
              >
                {item.output}
              </pre>
            )}
          </div>
        ))}
      </div>

      {suggestions.length > 0 && (
        <div className="border-t border-slate-800 bg-[#0F141B] px-3 py-1.5 flex flex-wrap gap-2 text-[11px] text-sky-300">
          <span>Completions:</span>
          {suggestions.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                setInput(s);
                setSuggestions([]);
              }}
              className="hover:underline"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Command Prompt Input */}
      <div className="flex items-center gap-2 border-t border-slate-800 bg-[#0D1218] px-3 py-2">
        <span className="text-emerald-400 shrink-0">
          {user}@{hostname}:{cwd}$
        </span>
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          aria-label="Virtual terminal command input"
          placeholder="Enter allowlisted command (e.g. help, ip addr, ping fileserver.lab.local)..."
          className="flex-1 bg-transparent text-slate-100 outline-none placeholder:text-slate-600"
        />
        <button
          type="button"
          onClick={() => runCmd(input)}
          aria-label="Execute terminal command"
          className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-sans font-medium text-white hover:bg-emerald-500"
        >
          <CornerDownLeft className="h-3 w-3" />
          Run
        </button>
      </div>
    </div>
  );
}
