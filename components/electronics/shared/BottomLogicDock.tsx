'use client';

import React from 'react';
import Link from 'next/link';
import { Pause, Play, Trash2, ArrowUpRight } from 'lucide-react';
import { useLogicStreamStore, type StreamDecoderSelection } from '@/stores/useLogicStreamStore';
import { LogicAnalyzerViewCore } from '@/components/electronics/shared/LogicAnalyzerViewCore';
import { Button } from '@/components/ui/button';

export function BottomLogicDock() {
  const paused = useLogicStreamStore((s) => s.paused);
  const appendMode = useLogicStreamStore((s) => s.appendMode);
  const decoderOverride = useLogicStreamStore((s) => s.decoderOverride);
  const summary = useLogicStreamStore((s) => s.summary);
  const sampleRateHz = useLogicStreamStore((s) => s.sampleRateHz);
  const timeStepUs = useLogicStreamStore((s) => s.timeStepUs);
  const zoomLevel = useLogicStreamStore((s) => s.zoomLevel);
  const panOffset = useLogicStreamStore((s) => s.panOffset);
  const cursorIndex = useLogicStreamStore((s) => s.cursorIndex);
  const channels = useLogicStreamStore((s) => s.channels);
  const edgeStats = useLogicStreamStore((s) => s.edgeStats);
  const decodedItems = useLogicStreamStore((s) => s.decodedItems);

  const setPaused = useLogicStreamStore((s) => s.setPaused);
  const setAppendMode = useLogicStreamStore((s) => s.setAppendMode);
  const setDecoderOverride = useLogicStreamStore((s) => s.setDecoderOverride);
  const toggleChannelVisible = useLogicStreamStore((s) => s.toggleChannelVisible);
  const setZoomLevel = useLogicStreamStore((s) => s.setZoomLevel);
  const setPanOffset = useLogicStreamStore((s) => s.setPanOffset);
  const setCursorIndex = useLogicStreamStore((s) => s.setCursorIndex);
  const clearBuffer = useLogicStreamStore((s) => s.clearBuffer);

  return (
    <LogicAnalyzerViewCore
      title="Live Logic Analyzer Dock"
      sourceLabel={summary}
      sampleRateHz={sampleRateHz}
      timeStepUs={timeStepUs}
      channels={channels}
      edgeStats={edgeStats}
      decodedItems={decodedItems}
      zoomLevel={zoomLevel}
      panOffset={panOffset}
      cursorIndex={cursorIndex}
      compact
      onToggleChannel={toggleChannelVisible}
      onSetZoom={setZoomLevel}
      onSetPan={setPanOffset}
      onSetCursor={setCursorIndex}
      toolbarExtra={
        <div className="flex flex-wrap items-center gap-1.5">
          <select
            aria-label="Live Logic Dock Decoder"
            value={decoderOverride}
            onChange={(e) => setDecoderOverride(e.target.value as StreamDecoderSelection)}
            className="h-8 rounded border border-border bg-background px-2 font-mono text-[11px] text-foreground"
          >
            <option value="auto">Decoder: Auto</option>
            <option value="none">Decoder: Raw</option>
            <option value="uart">Decoder: UART</option>
            <option value="spi">Decoder: SPI</option>
            <option value="i2c">Decoder: I²C</option>
          </select>

          <Button
            type="button"
            size="sm"
            variant={appendMode ? 'secondary' : 'outline'}
            onClick={() => setAppendMode(!appendMode)}
          >
            <span>{appendMode ? 'Append: ON' : 'Append: OFF'}</span>
          </Button>

          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setPaused(!paused)}
          >
            {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            <span>{paused ? 'Resume' : 'Pause'}</span>
          </Button>

          <Button type="button" size="sm" variant="outline" onClick={clearBuffer}>
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear</span>
          </Button>

          <Button asChild size="sm" variant="ghost">
            <Link href="/electronics-lab/logic-analyzer">
              <span>Full Analyzer</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      }
    />
  );
}
