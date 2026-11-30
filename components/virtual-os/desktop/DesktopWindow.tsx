'use client';

import React, { useRef } from 'react';
import { Maximize2, Minimize2, Minus, X } from 'lucide-react';
import type { VirtualOSWindowState } from '@/core/virtual-os/core/types';

export function DesktopWindow({
  win,
  isFocused,
  onFocus,
  onMinimize,
  onToggleMaximize,
  onClose,
  onMove,
  onResize,
  children,
}: {
  win: VirtualOSWindowState;
  isFocused: boolean;
  onFocus: () => void;
  onMinimize: () => void;
  onToggleMaximize: () => void;
  onClose: () => void;
  onMove: (x: number, y: number) => void;
  onResize: (width: number, height: number) => void;
  children: React.ReactNode;
}) {
  const dragOriginRef = useRef<{ startX: number; startY: number; winX: number; winY: number } | null>(
    null,
  );
  const resizeOriginRef = useRef<{
    startX: number;
    startY: number;
    width: number;
    height: number;
  } | null>(null);

  if (win.minimized) return null;

  const handleHeaderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (win.maximized) return;
    if ((e.target as HTMLElement).closest('button')) return;
    onFocus();
    dragOriginRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      winX: win.x,
      winY: win.y,
    };

    const handleMove = (ev: PointerEvent) => {
      if (!dragOriginRef.current) return;
      const dx = ev.clientX - dragOriginRef.current.startX;
      const dy = ev.clientY - dragOriginRef.current.startY;
      onMove(dragOriginRef.current.winX + dx, dragOriginRef.current.winY + dy);
    };

    const handleUp = () => {
      dragOriginRef.current = null;
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
  };

  const handleResizePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (win.maximized) return;
    e.stopPropagation();
    onFocus();
    resizeOriginRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      width: win.width,
      height: win.height,
    };

    const handleMove = (ev: PointerEvent) => {
      if (!resizeOriginRef.current) return;
      const dx = ev.clientX - resizeOriginRef.current.startX;
      const dy = ev.clientY - resizeOriginRef.current.startY;
      onResize(resizeOriginRef.current.width + dx, resizeOriginRef.current.height + dy);
    };

    const handleUp = () => {
      resizeOriginRef.current = null;
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
  };

  const containerStyle: React.CSSProperties = win.maximized
    ? {
        left: 0,
        top: 0,
        width: '100%',
        height: '100%',
        zIndex: win.zIndex,
      }
    : {
        left: `${win.x}px`,
        top: `${win.y}px`,
        width: `${win.width}px`,
        height: `${win.height}px`,
        zIndex: win.zIndex,
      };

  return (
    <div
      role="dialog"
      aria-label={`${win.title} window`}
      style={containerStyle}
      onPointerDown={onFocus}
      className={`absolute flex flex-col overflow-hidden rounded-lg border shadow-2xl transition-shadow ${
        isFocused
          ? 'border-emerald-500/60 ring-1 ring-emerald-500/30 shadow-black/70'
          : 'border-slate-700/80 shadow-black/50'
      } bg-[#0D1218]`}
    >
      <div
        onPointerDown={handleHeaderPointerDown}
        onDoubleClick={onToggleMaximize}
        className={`flex h-9 shrink-0 select-none items-center justify-between border-b px-3 ${
          isFocused
            ? 'border-slate-700 bg-[#151D27] text-slate-100'
            : 'border-slate-800 bg-[#10151D] text-slate-400'
        } ${win.maximized ? 'cursor-default' : 'cursor-move'}`}
      >
        <span className="truncate text-xs font-medium">{win.title}</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label={`Minimize ${win.title}`}
            onClick={onMinimize}
            className="rounded p-1 text-slate-400 hover:bg-slate-700/70 hover:text-slate-100"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            aria-label={win.maximized ? `Restore ${win.title}` : `Maximize ${win.title}`}
            onClick={onToggleMaximize}
            className="rounded p-1 text-slate-400 hover:bg-slate-700/70 hover:text-slate-100"
          >
            {win.maximized ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </button>
          <button
            type="button"
            aria-label={`Close ${win.title}`}
            onClick={onClose}
            className="rounded p-1 text-slate-400 hover:bg-rose-600/80 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-hidden">{children}</div>

      {!win.maximized && (
        <button
          type="button"
          aria-label={`Resize ${win.title}`}
          onPointerDown={handleResizePointerDown}
          className="absolute bottom-0 right-0 h-3.5 w-3.5 cursor-nwse-resize bg-transparent"
        >
          <span className="block h-full w-full border-b-2 border-r-2 border-slate-600/70 rounded-br" />
        </button>
      )}
    </div>
  );
}
