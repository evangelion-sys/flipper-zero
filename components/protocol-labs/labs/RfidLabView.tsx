'use client';

import React from 'react';
import { RFID_VIRTUAL_TAGS } from '@/core/protocol-labs/fixtures/rfidFixtures';
import type { RfidLabState } from '@/core/simulation/modules/protocols/RfidLabModule';
import { useProtocolLabSession } from '@/hooks/useProtocolLabSession';
import { LabWorkspace } from '@/components/protocol-labs/shared/LabWorkspace';
import { SignalVisualizer } from '@/components/protocol-labs/shared/SignalVisualizer';
import { DataInspector, ProtocolInspector } from '@/components/protocol-labs/shared/ProtocolInspector';

export function RfidLabView() {
  const {
    labMeta,
    deviceId,
    seed,
    setSeed,
    selectDevice,
    compatibility,
    sessionSnapshot,
    moduleState,
    sessionLogs,
    lastError,
    runAction,
    handleStart,
    handlePause,
    handleResume,
    handleStop,
    handleReset,
    handleRepeatWithSeed,
    logChallengeValidation,
  } = useProtocolLabSession<RfidLabState>('rfid');

  const selectedTagId = moduleState?.selectedTagId ?? RFID_VIRTUAL_TAGS[0].id;
  const compareTagId = moduleState?.compareTagId ?? null;
  const tagDetected = moduleState?.tagDetected ?? false;
  const activeTag = RFID_VIRTUAL_TAGS.find((t) => t.id === selectedTagId) ?? RFID_VIRTUAL_TAGS[0];
  const compareTag = compareTagId
    ? RFID_VIRTUAL_TAGS.find((t) => t.id === compareTagId) ?? null
    : null;

  const controlsPanel = (
    <div className="rounded-lg border border-border bg-card p-4 space-y-4 text-xs">
      <div className="font-display text-sm font-semibold text-foreground border-b border-border pb-2">
        125 kHz LF Coil &amp; Transponder Controls
      </div>

      <div className="space-y-1.5">
        <label htmlFor="rfid-tag-select" className="font-medium text-foreground block">
          Fictional 125 kHz Virtual Tag
        </label>
        <select
          id="rfid-tag-select"
          value={selectedTagId}
          onChange={(e) =>
            void runAction(
              'select-tag',
              { tagId: e.target.value },
              `Selected virtual RFID transponder ${e.target.value}`,
            )
          }
          className="w-full h-9 rounded border border-border bg-background px-2.5 text-xs text-foreground"
        >
          {RFID_VIRTUAL_TAGS.map((tag) => (
            <option key={tag.id} value={tag.id}>
              {tag.name}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="rfid-compare-select" className="font-medium text-foreground block">
          Compare Encoding Format
        </label>
        <select
          id="rfid-compare-select"
          value={compareTagId ?? ''}
          onChange={(e) =>
            void runAction('set-compare', { tagId: e.target.value || null })
          }
          className="w-full h-9 rounded border border-border bg-background px-2.5 text-xs text-foreground"
        >
          <option value="">None</option>
          {RFID_VIRTUAL_TAGS.map((tag) => (
            <option key={tag.id} value={tag.id}>
              {tag.name} ({tag.encoding})
            </option>
          ))}
        </select>
      </div>
    </div>
  );

  const visualizationStage = (
    <div className="space-y-4">
      <SignalVisualizer
        title={`125 kHz ${activeTag.encoding} Bit-Cell Timing`}
        subtitle={`${activeTag.formatLabel} · ${activeTag.dataRateBps} bps`}
        xAxisLabel="Half-Bit Slot (µs)"
        yAxisLabel="Coil Load State"
        waveform={moduleState?.waveform ?? []}
        compareWaveform={moduleState?.compareWaveform ?? []}
        compareLabel={compareTag ? `${compareTag.encoding} (${compareTag.name})` : undefined}
        mode="digital"
      />

      <div className="rounded-lg border border-border bg-card p-4 space-y-3">
        <div className="flex items-center justify-between border-b border-border pb-2">
          <h3 className="font-display text-sm font-semibold text-foreground">
            Inductive Coupling &amp; Demodulation Timeline
          </h3>
          <span className="font-mono text-xs text-emerald-400">
            {tagDetected ? `DECODED · ${activeTag.fictionalIdHex}` : 'COIL STANDBY'}
          </span>
        </div>
        {(moduleState?.timeline ?? []).length === 0 ? (
          <div className="py-6 text-center text-xs font-mono text-muted-foreground">
            Click &quot;Simulate Reader Scan&quot; to energize the virtual 125 kHz coil.
          </div>
        ) : (
          <div className="divide-y divide-border text-xs">
            {(moduleState?.timeline ?? []).map((item) => (
              <div key={item.step} className="py-2 flex items-center justify-between gap-2">
                <div>
                  <div className="font-mono text-emerald-400">
                    {item.step}. {item.actor} — {item.label}
                  </div>
                  <div className="text-muted-foreground">{item.detail}</div>
                </div>
                <span className="font-mono text-[11px] text-muted-foreground shrink-0">
                  +{item.timeUs} µs
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <DataInspector
        title="125 kHz LF RFID vs 13.56 MHz NFC Comparison"
        columns={['Property', '125 kHz LF RFID', '13.56 MHz HF NFC']}
        rows={[
          { id: 'coupling', cells: ['Coupling', 'Inductive (long LF coil)', 'Inductive (HF loop)'], accent: true },
          { id: 'anticol', cells: ['Anti-Collision', 'Generally absent (continuous broadcast)', 'ISO 14443 binary tree anti-collision'] },
          { id: 'rate', cells: ['Typical Bitrate', '~1.9 – 3.9 kbps', '106 – 424 kbps'] },
          { id: 'mem', cells: ['Structured Memory', 'Fixed read-only / tiny blocks', 'NDEF & APDU file systems'] },
        ]}
      />
    </div>
  );

  const inspectorPanel = (
    <ProtocolInspector
      title="Virtual LF Tag Metadata"
      subtitle="Fictional identifiers — not derived from physical badges"
      rows={[
        { label: 'Scan Status', value: tagDetected ? 'Decoded' : 'Standby', highlight: tagDetected },
        { label: 'Fictional ID Hex', value: activeTag.fictionalIdHex },
        { label: 'Format Model', value: activeTag.formatLabel },
        { label: 'Encoding', value: activeTag.encoding },
        { label: 'Carrier', value: '125 kHz (Virtual)' },
        { label: 'Bitrate', value: `${activeTag.dataRateBps} bps` },
        { label: 'Demo Facility / Card', value: `FC ${activeTag.facilityCodeDemo} · #${activeTag.cardNumberDemo}` },
      ]}
    />
  );

  return (
    <LabWorkspace
      lab={labMeta}
      deviceId={deviceId}
      seed={seed}
      compatibility={compatibility}
      sessionSnapshot={sessionSnapshot}
      moduleState={moduleState}
      logs={sessionLogs}
      lastError={lastError}
      primaryActionLabel="Simulate Reader Scan"
      onPrimaryAction={() =>
        void runAction('scan-tag', {}, `Scanned virtual 125 kHz RFID tag ${selectedTagId}`)
      }
      onSelectDevice={selectDevice}
      onChangeSeed={setSeed}
      onStart={() => void handleStart()}
      onPause={() => void handlePause()}
      onResume={() => void handleResume()}
      onStop={() => void handleStop()}
      onReset={() => void handleReset()}
      onRepeatSeed={(s) => void handleRepeatWithSeed(s)}
      onChallengeValidated={logChallengeValidation}
      controlsPanel={controlsPanel}
      visualizationStage={visualizationStage}
      inspectorPanel={inspectorPanel}
    />
  );
}
