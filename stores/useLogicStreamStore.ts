'use client';

import { create } from 'zustand';
import { getSharedSimulationEngine } from '@/core/simulation/adapters/ReactIntegration';
import {
  analyzeDigitalEdges,
  decodeI2cFromLogicSamples,
  decodeSpiFromLogicSamples,
  decodeUartFromLogicSamples,
  type EdgeStatistics,
} from '@/core/electronics/logicDecoders';
import type { LogicChannelState, LogicDecodedItem } from '@/core/electronics/types';
import type { SpiMode } from '@/core/electronics/serialProtocols';

const MAX_BUFFER_SAMPLES = 2048;

export type StreamDecoderSelection = 'auto' | 'none' | 'uart' | 'spi' | 'i2c';

export interface LogicStreamStoreState {
  paused: boolean;
  appendMode: boolean;
  sourceLab: 'workbench' | 'gpio' | 'uart' | 'spi' | 'i2c' | null;
  protocolHint: 'digital' | 'uart' | 'spi' | 'i2c';
  decoderOverride: StreamDecoderSelection;
  summary: string;
  sampleRateHz: number;
  timeStepUs: number;
  zoomLevel: number;
  panOffset: number;
  cursorIndex: number;
  channels: LogicChannelState[];
  edgeStats: Record<string, EdgeStatistics>;
  decodedItems: LogicDecodedItem[];
  meta: Record<string, unknown>;
  frameCount: number;

  retainStream: () => () => void;
  setPaused: (paused: boolean) => void;
  setAppendMode: (append: boolean) => void;
  setDecoderOverride: (decoder: StreamDecoderSelection) => void;
  toggleChannelVisible: (channelId: string) => void;
  setChannelColor: (channelId: string, color: string) => void;
  setZoomLevel: (zoom: number) => void;
  setPanOffset: (pan: number) => void;
  setCursorIndex: (idx: number) => void;
  clearBuffer: () => void;
}

const DEFAULT_CHANNELS: LogicChannelState[] = [
  { id: 'CH0', name: 'CH0', visible: true, color: '#10b981', samples: [] },
  { id: 'CH1', name: 'CH1', visible: true, color: '#38bdf8', samples: [] },
  { id: 'CH2', name: 'CH2', visible: true, color: '#f59e0b', samples: [] },
  { id: 'CH3', name: 'CH3', visible: true, color: '#a78bfa', samples: [] },
];

function capBuffer(samples: ReadonlyArray<0 | 1>): Array<0 | 1> {
  if (samples.length <= MAX_BUFFER_SAMPLES) return [...samples];
  return samples.slice(samples.length - MAX_BUFFER_SAMPLES);
}

function computeStatsAndDecode(params: {
  channels: LogicChannelState[];
  protocolHint: 'digital' | 'uart' | 'spi' | 'i2c';
  decoderOverride: StreamDecoderSelection;
  meta: Record<string, unknown>;
}): { edgeStats: Record<string, EdgeStatistics>; decodedItems: LogicDecodedItem[] } {
  const edgeStats: Record<string, EdgeStatistics> = {};
  for (const ch of params.channels) {
    edgeStats[ch.id] = analyzeDigitalEdges(ch.samples);
  }

  const target =
    params.decoderOverride === 'auto' ? params.protocolHint : params.decoderOverride;

  let decodedItems: LogicDecodedItem[] = [];
  if (target === 'uart') {
    const txCfg = params.meta.txConfig as
      | { dataBits?: 7 | 8; parity?: 'none' | 'even' | 'odd'; stopBits?: 1 | 2 }
      | undefined;
    decodedItems = decodeUartFromLogicSamples(params.channels[0]?.samples ?? [], {
      samplesPerBit: typeof params.meta.samplesPerBit === 'number' ? params.meta.samplesPerBit : 4,
      dataBits: txCfg?.dataBits ?? 8,
      parity: txCfg?.parity ?? 'none',
      stopBits: txCfg?.stopBits ?? 1,
    });
  } else if (target === 'spi') {
    const spiMode =
      typeof params.meta.mode === 'number' ? (params.meta.mode as SpiMode) : 0;
    decodedItems = decodeSpiFromLogicSamples({
      sclk: params.channels[0]?.samples ?? [],
      mosi: params.channels[1]?.samples ?? [],
      miso: params.channels[2]?.samples ?? [],
      cs: params.channels[3]?.samples ?? [],
      mode: spiMode,
      csActiveLow: typeof params.meta.csActiveLow === 'boolean' ? params.meta.csActiveLow : true,
    });
  } else if (target === 'i2c') {
    decodedItems = decodeI2cFromLogicSamples(
      params.channels[0]?.samples ?? [],
      params.channels[1]?.samples ?? [],
    );
  }

  return { edgeStats, decodedItems };
}

let logicUnsubscribe: (() => void) | null = null;
let logicRetainers = 0;

export const useLogicStreamStore = create<LogicStreamStoreState>((set, get) => ({
  paused: false,
  appendMode: false,
  sourceLab: null,
  protocolHint: 'digital',
  decoderOverride: 'auto',
  summary: 'Run any Electronics experiment to stream live digital samples.',
  sampleRateHz: 100_000,
  timeStepUs: 10,
  zoomLevel: 1,
  panOffset: 0,
  cursorIndex: 0,
  channels: DEFAULT_CHANNELS,
  edgeStats: {},
  decodedItems: [],
  meta: {},
  frameCount: 0,

  retainStream: () => {
    const engine = getSharedSimulationEngine();
    logicRetainers += 1;
    if (!logicUnsubscribe) {
      logicUnsubscribe = engine.subscribe('logic:signal-frame', (event) => {
        const state = get();
        if (state.paused) return;

        const incoming = event.payload.channels;
        const nextChannels = state.channels.map((ch, idx) => {
          const src = incoming[idx];
          if (!src) {
            return state.appendMode ? ch : { ...ch, name: `CH${idx}`, samples: [] };
          }
          const combined = state.appendMode ? [...ch.samples, ...src.samples] : src.samples;
          return {
            ...ch,
            name: src.name || `CH${idx}`,
            samples: capBuffer(combined),
          };
        });

        const nextMeta = event.payload.meta ?? {};
        const { edgeStats, decodedItems } = computeStatsAndDecode({
          channels: nextChannels,
          protocolHint: event.payload.protocolHint,
          decoderOverride: state.decoderOverride,
          meta: nextMeta,
        });

        const maxIdx = Math.max(0, (nextChannels[0]?.samples.length ?? 1) - 1);
        set({
          sourceLab: event.payload.sourceLab,
          protocolHint: event.payload.protocolHint,
          summary: event.payload.summary,
          sampleRateHz: event.payload.sampleRateHz,
          timeStepUs: event.payload.timeStepUs,
          channels: nextChannels,
          meta: nextMeta,
          edgeStats,
          decodedItems,
          cursorIndex: Math.min(state.cursorIndex, maxIdx),
          frameCount: state.frameCount + 1,
        });
      });
    }

    let released = false;
    return () => {
      if (released) return;
      released = true;
      logicRetainers = Math.max(0, logicRetainers - 1);
      if (logicRetainers === 0 && logicUnsubscribe) {
        logicUnsubscribe();
        logicUnsubscribe = null;
      }
    };
  },

  setPaused: (paused) => set({ paused }),

  setAppendMode: (appendMode) => set({ appendMode }),

  setDecoderOverride: (decoderOverride) => {
    const state = get();
    const { edgeStats, decodedItems } = computeStatsAndDecode({
      channels: state.channels,
      protocolHint: state.protocolHint,
      decoderOverride,
      meta: state.meta,
    });
    set({ decoderOverride, edgeStats, decodedItems });
  },

  toggleChannelVisible: (channelId) => {
    const nextChannels = get().channels.map((ch) =>
      ch.id === channelId ? { ...ch, visible: !ch.visible } : ch,
    );
    set({ channels: nextChannels });
  },

  setChannelColor: (channelId, color) => {
    const nextChannels = get().channels.map((ch) =>
      ch.id === channelId ? { ...ch, color } : ch,
    );
    set({ channels: nextChannels });
  },

  setZoomLevel: (zoom) =>
    set({ zoomLevel: Math.max(1, Math.min(8, Number(zoom.toFixed(1)))) }),

  setPanOffset: (pan) => set({ panOffset: Math.max(0, Math.round(pan)) }),

  setCursorIndex: (idx) => {
    const maxIdx = Math.max(0, (get().channels[0]?.samples.length ?? 1) - 1);
    set({ cursorIndex: Math.max(0, Math.min(maxIdx, Math.round(idx))) });
  },

  clearBuffer: () =>
    set({
      channels: get().channels.map((ch) => ({ ...ch, samples: [] })),
      edgeStats: {},
      decodedItems: [],
      cursorIndex: 0,
      panOffset: 0,
      summary: 'Logic trace buffer cleared.',
    }),
}));
