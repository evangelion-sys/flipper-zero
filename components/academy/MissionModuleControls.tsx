'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ExternalLink, Play, Radio, Cpu, Server, Network } from 'lucide-react';
import { TerminalApp } from '@/components/virtual-os/apps/TerminalApp';
import { ProcessManagerApp } from '@/components/virtual-os/apps/ProcessManagerApp';
import { FileManagerApp } from '@/components/virtual-os/apps/FileManagerApp';
import { NetworkStudioView } from '@/components/virtual-os/network/NetworkStudioView';
import { SUBGHZ_SAMPLE_SIGNALS } from '@/core/protocol-labs/fixtures/subghzFixtures';
import { NFC_VIRTUAL_TAGS, type SynthesizedNdefRecord } from '@/core/protocol-labs/fixtures/nfcFixtures';
import { RFID_VIRTUAL_TAGS } from '@/core/protocol-labs/fixtures/rfidFixtures';
import { BLE_VIRTUAL_PERIPHERALS } from '@/core/protocol-labs/fixtures/bleFixtures';
import { Button } from '@/components/ui/button';

export interface MissionModuleControlsProps {
  targetKind: 'simulation-module' | 'virtual-os';
  moduleId?: string;
  labType?: string;
  moduleState: Record<string, unknown>;
  triggerModuleAction: (action: string, payload?: Record<string, unknown>) => void;
}

export function MissionModuleControls({
  targetKind,
  moduleId,
  labType,
  moduleState,
  triggerModuleAction,
}: MissionModuleControlsProps) {
  const [osTab, setOsTab] = useState<'terminal' | 'processes' | 'files' | 'network'>(
    labType === 'virtual-os-network' ? 'network' : 'terminal',
  );
  const [ndefText, setNdefText] = useState('https://flipperlab.edu/academy');
  const [uartRxBaud, setUartRxBaud] = useState<number>(115200);
  const [spiHexInput, setSpiHexInput] = useState<string>('9F 01');
  const [i2cAddrInput, setI2cAddrInput] = useState<number>(0x48);

  if (targetKind === 'virtual-os') {
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'terminal', label: 'Virtual Terminal', Icon: Server },
                { id: 'processes', label: 'Processes & Services', Icon: Cpu },
                { id: 'files', label: 'POSIX Files', Icon: Server },
                { id: 'network', label: 'Network Studio & Packets', Icon: Network },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setOsTab(id)}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
                  osTab === id
                    ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                    : 'border-border bg-background text-muted-foreground hover:text-foreground'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>
          <Link
            href="/network-lab"
            className="inline-flex items-center gap-1 text-xs text-emerald-400 hover:underline"
          >
            <span>Open Full Virtual OS</span>
            <ExternalLink className="h-3 w-3" />
          </Link>
        </div>

        <div className="rounded-lg border border-border bg-[#0b0f14] overflow-hidden min-h-[380px]">
          {osTab === 'terminal' && <TerminalApp />}
          {osTab === 'processes' && <ProcessManagerApp />}
          {osTab === 'files' && <FileManagerApp />}
          {osTab === 'network' && (
            <div className="p-3">
              <NetworkStudioView />
            </div>
          )}
        </div>
      </div>
    );
  }

  // SimulationSession-bound modules
  return (
    <div className="rounded-lg border border-border bg-card p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
        <div className="flex items-center gap-2 text-xs">
          <Radio className="h-4 w-4 text-emerald-400" />
          <span className="font-mono text-foreground">Live Simulation Module: {moduleId}</span>
        </div>
        {labType && (
          <Link
            href={
              ['workbench', 'gpio', 'uart', 'spi', 'i2c', 'usb', 'logic-analyzer'].includes(labType)
                ? `/electronics-lab/${labType}`
                : `/protocol-lab/${labType}`
            }
            className="inline-flex items-center gap-1 text-xs text-emerald-400 hover:underline"
          >
            <span>Open Standalone Lab</span>
            <ExternalLink className="h-3 w-3" />
          </Link>
        )}
      </div>

      {moduleId === 'protocol-subghz' && (
        <div className="space-y-3 text-xs">
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="space-y-1">
              <span className="text-muted-foreground block">Carrier Frequency (MHz)</span>
              <select
                aria-label="Sub-GHz Carrier Frequency"
                value={String(moduleState.frequencyMhz ?? 433.92)}
                onChange={(e) =>
                  triggerModuleAction('configure', { frequencyMhz: Number(e.target.value) })
                }
                className="w-full rounded border border-border bg-background px-2.5 py-1.5 font-mono text-foreground"
              >
                <option value="315">315.00 MHz</option>
                <option value="433.92">433.92 MHz</option>
                <option value="868.35">868.35 MHz</option>
                <option value="915">915.00 MHz</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-muted-foreground block">Modulation</span>
              <select
                aria-label="Sub-GHz Modulation"
                value={String(moduleState.modulation ?? 'ASK_OOK')}
                onChange={(e) =>
                  triggerModuleAction('configure', { modulation: e.target.value })
                }
                className="w-full rounded border border-border bg-background px-2.5 py-1.5 font-mono text-foreground"
              >
                <option value="ASK_OOK">ASK_OOK</option>
                <option value="FSK_2">FSK_2</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-muted-foreground block">Comparison Sample</span>
              <select
                aria-label="Sub-GHz Comparison Sample"
                value={String(moduleState.compareSampleId ?? '')}
                onChange={(e) =>
                  triggerModuleAction('configure', {
                    compareSampleId: e.target.value || null,
                  })
                }
                className="w-full rounded border border-border bg-background px-2.5 py-1.5 font-mono text-foreground"
              >
                <option value="">None</option>
                {SUBGHZ_SAMPLE_SIGNALS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-mono text-muted-foreground tabular-nums">
              Generated: {String(moduleState.generationCount ?? 0)} · SNR:{' '}
              {String(moduleState.snrDbEstimate ?? '--')} dB
            </div>
            <Button size="sm" onClick={() => triggerModuleAction('generate')}>
              <Play className="h-3.5 w-3.5" />
              <span>Generate Signal</span>
            </Button>
          </div>
        </div>
      )}

      {moduleId === 'protocol-nfc' && (
        <div className="space-y-3 text-xs">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1">
              <span className="text-muted-foreground block">Virtual NFC Tag</span>
              <select
                aria-label="Virtual NFC Tag"
                value={String(moduleState.selectedTagId ?? '')}
                onChange={(e) => triggerModuleAction('select-tag', { tagId: e.target.value })}
                className="w-full rounded border border-border bg-background px-2.5 py-1.5 font-mono text-foreground"
              >
                {NFC_VIRTUAL_TAGS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.fictionalUid})
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-muted-foreground block">NDEF URI / Text Payload</span>
              <input
                aria-label="NDEF Payload Text"
                value={ndefText}
                onChange={(e) => setNdefText(e.target.value)}
                className="w-full rounded border border-border bg-background px-2.5 py-1.5 font-mono text-foreground"
              />
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" onClick={() => triggerModuleAction('detect-tag')}>
              <span>Detect Tag (13.56 MHz)</span>
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() =>
                triggerModuleAction('write-ndef', { recordType: 'U', text: ndefText })
              }
            >
              <span>Write Synthetic NDEF Record</span>
            </Button>
            <span className="font-mono text-muted-foreground">
              Detected: {moduleState.tagDetected ? 'YES' : 'NO'} · Last NDEF:{' '}
              {(moduleState.lastNdefRecord as SynthesizedNdefRecord | null)?.textPayload ?? 'none'}
            </span>
          </div>
        </div>
      )}

      {moduleId === 'protocol-rfid' && (
        <div className="space-y-3 text-xs">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1">
              <span className="text-muted-foreground block">Primary 125 kHz Tag</span>
              <select
                aria-label="Primary RFID Tag"
                value={String(moduleState.selectedTagId ?? '')}
                onChange={(e) => triggerModuleAction('select-tag', { tagId: e.target.value })}
                className="w-full rounded border border-border bg-background px-2.5 py-1.5 font-mono text-foreground"
              >
                {RFID_VIRTUAL_TAGS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.formatLabel})
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-muted-foreground block">Comparison Format Tag</span>
              <select
                aria-label="Comparison RFID Tag"
                value={String(moduleState.compareTagId ?? '')}
                onChange={(e) =>
                  triggerModuleAction('set-compare', { tagId: e.target.value || null })
                }
                className="w-full rounded border border-border bg-background px-2.5 py-1.5 font-mono text-foreground"
              >
                <option value="">None</option>
                {RFID_VIRTUAL_TAGS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.formatLabel})
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button size="sm" onClick={() => triggerModuleAction('scan-tag')}>
              <span>Scan 125 kHz Tag</span>
            </Button>
            <span className="font-mono text-muted-foreground tabular-nums">
              Scans: {String(moduleState.scanCount ?? 0)} · Detected:{' '}
              {moduleState.tagDetected ? 'YES' : 'NO'}
            </span>
          </div>
        </div>
      )}

      {moduleId === 'protocol-infrared' && (
        <div className="space-y-3 text-xs">
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="space-y-1">
              <span className="text-muted-foreground block">IR Protocol</span>
              <select
                aria-label="IR Protocol"
                value={String(moduleState.protocolId ?? 'NEC_EDU')}
                onChange={(e) =>
                  triggerModuleAction('configure', {
                    protocolId: e.target.value,
                    carrierKhz: e.target.value === 'RC5_EDU' ? 36 : e.target.value === 'SIRC_EDU' ? 40 : 38,
                  })
                }
                className="w-full rounded border border-border bg-background px-2.5 py-1.5 font-mono text-foreground"
              >
                <option value="NEC_EDU">NEC_EDU (38 kHz)</option>
                <option value="RC5_EDU">RC5_EDU (36 kHz)</option>
                <option value="SIRC_EDU">SIRC_EDU (40 kHz)</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-muted-foreground block">Comparison Protocol</span>
              <select
                aria-label="IR Comparison Protocol"
                value={String(moduleState.compareProtocolId ?? '')}
                onChange={(e) =>
                  triggerModuleAction('configure', {
                    compareProtocolId: e.target.value || null,
                  })
                }
                className="w-full rounded border border-border bg-background px-2.5 py-1.5 font-mono text-foreground"
              >
                <option value="">None</option>
                <option value="NEC_EDU">NEC_EDU</option>
                <option value="RC5_EDU">RC5_EDU</option>
                <option value="SIRC_EDU">SIRC_EDU</option>
              </select>
            </label>
            <div className="flex items-end">
              <Button
                size="sm"
                onClick={() => triggerModuleAction('configure', {})}
                className="w-full"
              >
                <span>Synthesize IR Frame</span>
              </Button>
            </div>
          </div>
          <div className="font-mono text-muted-foreground">
            {String(moduleState.decodedSummary ?? '')} · Frames: {String(moduleState.framesGenerated ?? 0)}
          </div>
        </div>
      )}

      {moduleId === 'protocol-ble' && (
        <div className="space-y-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="BLE Virtual Peripheral"
              value={String(moduleState.selectedPeripheralId ?? '')}
              onChange={(e) =>
                triggerModuleAction('select-peripheral', { peripheralId: e.target.value })
              }
              className="rounded border border-border bg-background px-2.5 py-1.5 font-mono text-foreground"
            >
              {BLE_VIRTUAL_PERIPHERALS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.localName} ({p.rssiDbm} dBm)
                </option>
              ))}
            </select>
            <Button size="sm" variant="secondary" onClick={() => triggerModuleAction('scan')}>
              <span>Scan</span>
            </Button>
            {moduleState.connectionState === 'connected' ? (
              <Button size="sm" variant="outline" onClick={() => triggerModuleAction('disconnect')}>
                <span>Disconnect</span>
              </Button>
            ) : (
              <Button size="sm" onClick={() => triggerModuleAction('connect')}>
                <span>Connect GATT</span>
              </Button>
            )}
            <Button
              size="sm"
              variant="secondary"
              disabled={moduleState.connectionState !== 'connected'}
              onClick={() =>
                triggerModuleAction('toggle-notifications', {
                  enabled: !moduleState.notificationsEnabled,
                })
              }
            >
              <span>
                {moduleState.notificationsEnabled ? 'Disable CCCD Notify' : 'Enable CCCD Notify'}
              </span>
            </Button>
          </div>
          <div className="font-mono text-muted-foreground tabular-nums">
            Link: {String(moduleState.connectionState ?? 'disconnected').toUpperCase()} · Notifications:{' '}
            {moduleState.notificationsEnabled ? 'ON' : 'OFF'} (count:{' '}
            {String(moduleState.notificationCount ?? 0)})
          </div>
        </div>
      )}

      {moduleId === 'electronics-workbench' && (
        <div className="space-y-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() =>
                triggerModuleAction('load-starter', { presetId: 'switch-circuit' })
              }
            >
              <span>Load Switch-LED Starter</span>
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => triggerModuleAction('load-starter', { presetId: 'led-basic' })}
            >
              <span>Load Basic LED Starter</span>
            </Button>
            {Array.isArray(moduleState.components) &&
              (moduleState.components as Array<{ id: string; type: string; label: string; closed?: boolean; pressed?: boolean }>)
                .filter((c) => c.type === 'switch' || c.type === 'push-button')
                .map((sw) => (
                  <Button
                    key={sw.id}
                    size="sm"
                    onClick={() => triggerModuleAction('toggle-component', { id: sw.id })}
                  >
                    <span>
                      Toggle {sw.label} ({sw.closed || sw.pressed ? 'CLOSED' : 'OPEN'})
                    </span>
                  </Button>
                ))}
          </div>
          {(() => {
            const evalRes = moduleState.evaluation as
              | { valid?: boolean; ledLitCount?: number; totalEstimatedMa?: number }
              | undefined;
            return (
              <div className="font-mono text-muted-foreground tabular-nums">
                Valid: {evalRes?.valid ? 'YES' : 'FAULT'} · Lit LEDs: {evalRes?.ledLitCount ?? 0} ·
                Current: {(evalRes?.totalEstimatedMa ?? 0).toFixed(2)} mA
              </div>
            );
          })()}
        </div>
      )}

      {moduleId === 'electronics-gpio' && (
        <div className="space-y-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            {(['PA7', 'PB2', 'PB3'] as const).map((pin) => (
              <Button
                key={pin}
                size="sm"
                variant={moduleState.selectedPinId === pin ? 'default' : 'secondary'}
                onClick={() => triggerModuleAction('select-pin', { pinId: pin })}
              >
                <span>Select {pin}</span>
              </Button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() =>
                triggerModuleAction('set-mode', {
                  pinId: moduleState.selectedPinId ?? 'PA7',
                  mode: 'output',
                })
              }
            >
              <span>Set {String(moduleState.selectedPinId ?? 'PA7')} OUTPUT</span>
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() =>
                triggerModuleAction('set-mode', {
                  pinId: moduleState.selectedPinId ?? 'PA7',
                  mode: 'input',
                })
              }
            >
              <span>Set {String(moduleState.selectedPinId ?? 'PA7')} INPUT</span>
            </Button>
            <Button
              size="sm"
              onClick={() =>
                triggerModuleAction('write-level', {
                  pinId: moduleState.selectedPinId ?? 'PA7',
                  level: 'HIGH',
                })
              }
            >
              <span>Write HIGH</span>
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() =>
                triggerModuleAction('write-level', {
                  pinId: moduleState.selectedPinId ?? 'PA7',
                  level: 'LOW',
                })
              }
            >
              <span>Write LOW</span>
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() =>
                triggerModuleAction('attach-led', {
                  pinId: moduleState.selectedPinId ?? 'PA7',
                })
              }
            >
              <span>Attach LED to {String(moduleState.selectedPinId ?? 'PA7')}</span>
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() =>
                triggerModuleAction('simulate-external-button', {
                  pinId: moduleState.selectedPinId ?? 'PB3',
                  high: true,
                })
              }
            >
              <span>Simulate External Button HIGH</span>
            </Button>
          </div>
          <div className="font-mono text-muted-foreground tabular-nums">
            Selected: {String(moduleState.selectedPinId ?? 'PA7')} · LED Pin:{' '}
            {String(moduleState.ledPinId ?? 'none')} · External Inputs:{' '}
            {String(moduleState.externalInputsSimulated ?? 0)}
          </div>
        </div>
      )}

      {moduleId === 'electronics-uart' && (
        <div className="space-y-3 text-xs">
          <div className="flex flex-wrap items-end gap-3">
            <label className="space-y-1">
              <span className="text-muted-foreground block">RX Baud Rate (bps)</span>
              <select
                aria-label="UART RX Baud Rate"
                value={String(uartRxBaud)}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setUartRxBaud(val);
                  triggerModuleAction('configure', { rxBaudRate: val });
                }}
                className="rounded border border-border bg-background px-2.5 py-1.5 font-mono text-foreground"
              >
                <option value="9600">9600 bps</option>
                <option value="38400">38400 bps</option>
                <option value="57600">57600 bps</option>
                <option value="115200">115200 bps</option>
              </select>
            </label>
            <Button size="sm" onClick={() => triggerModuleAction('transmit')}>
              <span>Transmit Frame</span>
            </Button>
          </div>
          <div className="font-mono text-muted-foreground tabular-nums">
            RX Decoded: &quot;{String(moduleState.rxDecodedText ?? '')}&quot; · Baud Mismatch:{' '}
            {moduleState.baudMismatch ? 'YES' : 'NO'} · Framing Errors:{' '}
            {String(moduleState.framingErrorCount ?? 0)} · Transmits:{' '}
            {String(moduleState.transmitCount ?? 0)}
          </div>
        </div>
      )}

      {moduleId === 'electronics-spi' && (
        <div className="space-y-3 text-xs">
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="space-y-1">
              <span className="text-muted-foreground block">SPI Mode (CPOL/CPHA)</span>
              <select
                aria-label="SPI Mode"
                value={String(moduleState.mode ?? 0)}
                onChange={(e) =>
                  triggerModuleAction('configure', { mode: Number(e.target.value) })
                }
                className="w-full rounded border border-border bg-background px-2.5 py-1.5 font-mono text-foreground"
              >
                <option value="0">Mode 0 (CPOL=0, CPHA=0)</option>
                <option value="1">Mode 1 (CPOL=0, CPHA=1)</option>
                <option value="2">Mode 2 (CPOL=1, CPHA=0)</option>
                <option value="3">Mode 3 (CPOL=1, CPHA=1)</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-muted-foreground block">MOSI Hex Bytes</span>
              <input
                aria-label="SPI MOSI Hex"
                value={spiHexInput}
                onChange={(e) => {
                  setSpiHexInput(e.target.value);
                  triggerModuleAction('configure', { mosiHexInput: e.target.value });
                }}
                className="w-full rounded border border-border bg-background px-2.5 py-1.5 font-mono text-foreground"
              />
            </label>
            <div className="flex items-end">
              <Button
                size="sm"
                className="w-full"
                onClick={() => triggerModuleAction('transfer', { mosiHexInput: spiHexInput })}
              >
                <span>Execute SPI Transfer</span>
              </Button>
            </div>
          </div>
          <div className="font-mono text-muted-foreground tabular-nums">
            Mode {String(moduleState.mode ?? 0)} · Transfers: {String(moduleState.transferCount ?? 0)}
          </div>
        </div>
      )}

      {moduleId === 'electronics-i2c' && (
        <div className="space-y-3 text-xs">
          <div className="flex flex-wrap items-end gap-2">
            <Button size="sm" variant="secondary" onClick={() => triggerModuleAction('scan')}>
              <span>Scan I²C Bus</span>
            </Button>
            <label className="space-y-1">
              <span className="text-muted-foreground block">7-Bit Target Address</span>
              <select
                aria-label="I2C Target Address"
                value={String(i2cAddrInput)}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setI2cAddrInput(val);
                  triggerModuleAction('select-target', { address7Bit: val });
                }}
                className="rounded border border-border bg-background px-2.5 py-1.5 font-mono text-foreground"
              >
                <option value={0x48}>0x48 (TMP102 Sensor)</option>
                <option value={0x76}>0x76 (BME280 Environmental)</option>
                <option value={0x50}>0x50 (AT24C32 EEPROM)</option>
                <option value={0x55}>0x55 (Unattached / NACK)</option>
              </select>
            </label>
            <Button
              size="sm"
              onClick={() =>
                triggerModuleAction('execute', { address7Bit: i2cAddrInput, operation: 'read' })
              }
            >
              <span>Execute I²C Read</span>
            </Button>
          </div>
          {(() => {
            const last = moduleState.lastResult as
              | { acknowledged?: boolean; addressHex?: string; dataHex?: string }
              | null
              | undefined;
            return (
              <div className="font-mono text-muted-foreground tabular-nums">
                Scanned: {Array.isArray(moduleState.scannedAddresses) ? (moduleState.scannedAddresses as string[]).join(', ') || 'none' : 'none'} ·
                Last Result: {last ? `${last.addressHex} -> ${last.acknowledged ? 'ACK' : 'NACK'} (${last.dataHex})` : 'none'}
              </div>
            );
          })()}
        </div>
      )}

      {moduleId === 'electronics-logic-analyzer' && (
        <div className="space-y-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => triggerModuleAction('capture-source', { source: 'spi' })}
            >
              <span>Capture SPI Trace</span>
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => triggerModuleAction('capture-source', { source: 'i2c' })}
            >
              <span>Capture I²C Trace</span>
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => triggerModuleAction('capture-source', { source: 'uart' })}
            >
              <span>Capture UART Trace</span>
            </Button>
            <Button
              size="sm"
              onClick={() => triggerModuleAction('decode-protocol', { decoder: 'spi' })}
            >
              <span>Decode SPI</span>
            </Button>
            <Button
              size="sm"
              onClick={() => triggerModuleAction('decode-protocol', { decoder: 'i2c' })}
            >
              <span>Decode I²C</span>
            </Button>
          </div>
          <div className="font-mono text-muted-foreground tabular-nums">
            Decoder: {String(moduleState.activeDecoder ?? 'none')} · Decoded Frames:{' '}
            {Array.isArray(moduleState.decodedItems) ? moduleState.decodedItems.length : 0}
          </div>
        </div>
      )}
    </div>
  );
}
