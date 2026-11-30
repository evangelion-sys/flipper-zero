'use client';

import React, { useState } from 'react';
import { NFC_VIRTUAL_TAGS } from '@/core/protocol-labs/fixtures/nfcFixtures';
import type { NfcLabState } from '@/core/simulation/modules/protocols/NfcLabModule';
import { useProtocolLabSession } from '@/hooks/useProtocolLabSession';
import { LabWorkspace } from '@/components/protocol-labs/shared/LabWorkspace';
import { DataInspector, ProtocolInspector } from '@/components/protocol-labs/shared/ProtocolInspector';
import { Button } from '@/components/ui/button';

export function NfcLabView() {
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
  } = useProtocolLabSession<NfcLabState>('nfc');

  const [ndefType, setNdefType] = useState<'T' | 'U'>('T');
  const [ndefText, setNdefText] = useState<string>('EDU-CATALOG:EMBEDDED-101');

  const selectedTagId = moduleState?.selectedTagId ?? NFC_VIRTUAL_TAGS[0].id;
  const compareTagId = moduleState?.compareTagId ?? null;
  const tagDetected = moduleState?.tagDetected ?? false;
  const activeTag = NFC_VIRTUAL_TAGS.find((t) => t.id === selectedTagId) ?? NFC_VIRTUAL_TAGS[0];
  const compareTag = compareTagId
    ? NFC_VIRTUAL_TAGS.find((t) => t.id === compareTagId) ?? null
    : null;

  const controlsPanel = (
    <div className="rounded-lg border border-border bg-card p-4 space-y-4 text-xs">
      <div className="font-display text-sm font-semibold text-foreground border-b border-border pb-2">
        Virtual NFC Reader &amp; NDEF Controls
      </div>

      <div className="space-y-1.5">
        <label htmlFor="nfc-tag-select" className="font-medium text-foreground block">
          Fictional Virtual Tag
        </label>
        <select
          id="nfc-tag-select"
          value={selectedTagId}
          onChange={(e) =>
            void runAction(
              'select-tag',
              { tagId: e.target.value },
              `Selected virtual NFC tag ${e.target.value}`,
            )
          }
          className="w-full h-9 rounded border border-border bg-background px-2.5 text-xs text-foreground"
        >
          {NFC_VIRTUAL_TAGS.map((tag) => (
            <option key={tag.id} value={tag.id}>
              {tag.name}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="nfc-compare-select" className="font-medium text-foreground block">
          Compare With Tag Profile
        </label>
        <select
          id="nfc-compare-select"
          value={compareTagId ?? ''}
          onChange={(e) =>
            void runAction('set-compare', { tagId: e.target.value || null })
          }
          className="w-full h-9 rounded border border-border bg-background px-2.5 text-xs text-foreground"
        >
          <option value="">None</option>
          {NFC_VIRTUAL_TAGS.map((tag) => (
            <option key={tag.id} value={tag.id}>
              {tag.name}
            </option>
          ))}
        </select>
      </div>

      <div className="border-t border-border pt-3 space-y-2.5">
        <div className="font-medium text-foreground">Create Sample NDEF Record</div>
        <div className="grid grid-cols-2 gap-2">
          {(['T', 'U'] as const).map((type) => (
            <Button
              key={type}
              type="button"
              size="sm"
              variant={ndefType === type ? 'default' : 'outline'}
              onClick={() => setNdefType(type)}
            >
              {type === 'T' ? 'Text ("T")' : 'URI ("U")'}
            </Button>
          ))}
        </div>
        <input
          type="text"
          aria-label="NDEF record payload"
          value={ndefText}
          onChange={(e) => setNdefText(e.target.value)}
          placeholder="Enter fictional text or https:// URI..."
          className="w-full h-9 rounded border border-border bg-background px-2.5 font-mono text-xs text-foreground"
        />
        <Button
          type="button"
          size="sm"
          variant="secondary"
          className="w-full"
          onClick={() =>
            void runAction(
              'write-ndef',
              { recordType: ndefType, text: ndefText },
              `Synthesized NDEF ${ndefType} record`,
            )
          }
        >
          Write Synthetic NDEF Record
        </Button>
      </div>
    </div>
  );

  const visualizationStage = (
    <div className="space-y-4">
      {/* Virtual Communication Sequence */}
      <div className="rounded-lg border border-border bg-card p-4 space-y-3">
        <div className="flex items-center justify-between border-b border-border pb-2">
          <h3 className="font-display text-sm font-semibold text-foreground">
            13.56 MHz Virtual Reader ↔ Tag Exchange Sequence
          </h3>
          <span className="font-mono text-xs text-emerald-400">
            {tagDetected ? `DETECTED · ${activeTag.fictionalUid}` : 'POLLING READY'}
          </span>
        </div>

        {(moduleState?.timeline ?? []).length === 0 ? (
          <div className="py-8 text-center text-xs text-muted-foreground font-mono">
            Click &quot;Simulate Tag Detection&quot; to step through REQA, ATQA, Anti-Collision, and NDEF Read.
          </div>
        ) : (
          <div className="divide-y divide-border text-xs">
            {(moduleState?.timeline ?? []).map((item) => (
              <div key={item.step} className="py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="font-mono text-emerald-400">
                    Step {item.step} · {item.actor} · {item.label}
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

      {/* Synthetic Memory Map */}
      <DataInspector
        title={`Synthetic Memory Map (${activeTag.tagStandard})`}
        columns={['Block', 'Hex Bytes', 'Role', 'Description']}
        rows={activeTag.memoryMap.map((blk) => ({
          id: blk.label,
          cells: [blk.label, blk.hexBytes, blk.accessRole, blk.note],
          accent: blk.accessRole === 'capability-container',
        }))}
      />

      {/* Profile Comparison */}
      {compareTag && (
        <DataInspector
          title="Tag Profile Comparison"
          columns={['Attribute', activeTag.name, compareTag.name]}
          rows={[
            { id: 'std', cells: ['Standard', activeTag.tagStandard, compareTag.tagStandard], accent: true },
            { id: 'uid', cells: ['Fictional UID', activeTag.fictionalUid, compareTag.fictionalUid] },
            { id: 'atqa', cells: ['ATQA / SAK', `${activeTag.atqa} / ${activeTag.sak}`, `${compareTag.atqa} / ${compareTag.sak}`] },
            { id: 'mem', cells: ['Memory Size', `${activeTag.memoryBytesTotal} B`, `${compareTag.memoryBytesTotal} B`] },
          ]}
        />
      )}
    </div>
  );

  const inspectorPanel = (
    <div className="space-y-4">
      <ProtocolInspector
        title="Virtual Tag & NDEF Inspector"
        subtitle={activeTag.description}
        rows={[
          { label: 'Detection State', value: tagDetected ? 'Tag Detected' : 'Awaiting Poll', highlight: tagDetected },
          { label: 'Fictional UID', value: activeTag.fictionalUid },
          { label: 'Tag Standard', value: activeTag.tagStandard },
          { label: 'ATQA / SAK', value: `${activeTag.atqa} / ${activeTag.sak}` },
          { label: 'Total Memory', value: `${activeTag.memoryBytesTotal} bytes` },
          {
            label: 'Synthesized NDEF',
            value: moduleState?.lastNdefRecord
              ? `${moduleState.lastNdefRecord.recordType}: ${moduleState.lastNdefRecord.textPayload}`
              : 'None',
          },
          {
            label: 'NDEF Raw Hex',
            value: moduleState?.lastNdefRecord?.hexPreview ?? '--',
          },
        ]}
      />
    </div>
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
      primaryActionLabel="Simulate Tag Detection"
      onPrimaryAction={() =>
        void runAction('detect-tag', {}, `Simulated virtual NFC detection (${selectedTagId})`)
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
