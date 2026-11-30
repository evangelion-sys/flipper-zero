import { FsNode } from '@/core/filesystem/types';

const BASE_TIMESTAMP = '2026-11-23T12:00:00.000Z';

function makeTextSize(content: string): number {
  return new TextEncoder().encode(content).length;
}

const README_CONTENT = `# FLIPPER LAB Virtual Filesystem

This directory tree contains synthetic educational fixtures and user-created notes.
All files are stored locally in your browser without external database synchronization.
`;

const SAFETY_CHARTER_CONTENT = `FLIPPER LAB Safety Isolation Charter
-------------------------------------
- Synthetic RF, NFC, RFID, and IR fixtures only.
- No real-world access control replay or cloning.
- No host shell execution or unrestricted network scanning.
`;

const SUBGHZ_SAMPLE_CONTENT = `Filetype: Flipper SubGhz Sample (Educational Fixture)
Version: 1
# Synthetic educational placeholder - RF simulation activates in a future phase.
Frequency_Hz: 433920000
Modulation: OOK_650
Note: Reference timing example only.
`;

const NFC_SAMPLE_CONTENT = `Filetype: Flipper NFC Sample (Educational Fixture)
Version: 1
# Synthetic educational placeholder - NFC simulation activates in a future phase.
Protocol: ISO14443-3A
ATQA: 00 04
SAK: 08
`;

const BOOT_LOG_CONTENT = `[00:00.012] sim_kernel: synthetic display initialized
[00:00.048] vfs: mounted local browser virtual filesystem
[00:00.084] safety: isolation mode active (no physical hardware attached)
`;

const CONFIG_SAMPLE_CONTENT = `# Virtual Device Workspace Notes
default_unit=SI
isolation_mode=synthetic_only
`;

export function createSeedFsNodes(): FsNode[] {
  return [
    {
      id: 'root',
      name: 'root',
      parentId: null,
      kind: 'folder',
      sizeBytes: 0,
      createdAt: BASE_TIMESTAMP,
      updatedAt: BASE_TIMESTAMP,
      readOnly: true,
    },
    {
      id: 'dir-docs',
      name: 'docs',
      parentId: 'root',
      kind: 'folder',
      sizeBytes: 0,
      createdAt: BASE_TIMESTAMP,
      updatedAt: BASE_TIMESTAMP,
      readOnly: false,
    },
    {
      id: 'dir-samples',
      name: 'samples',
      parentId: 'root',
      kind: 'folder',
      sizeBytes: 0,
      createdAt: BASE_TIMESTAMP,
      updatedAt: BASE_TIMESTAMP,
      readOnly: false,
    },
    {
      id: 'dir-logs',
      name: 'logs',
      parentId: 'root',
      kind: 'folder',
      sizeBytes: 0,
      createdAt: BASE_TIMESTAMP,
      updatedAt: BASE_TIMESTAMP,
      readOnly: false,
    },
    {
      id: 'dir-notes',
      name: 'notes',
      parentId: 'root',
      kind: 'folder',
      sizeBytes: 0,
      createdAt: BASE_TIMESTAMP,
      updatedAt: BASE_TIMESTAMP,
      readOnly: false,
    },
    {
      id: 'file-readme',
      name: 'README.md',
      parentId: 'dir-docs',
      kind: 'file',
      fileType: 'markdown',
      content: README_CONTENT,
      sizeBytes: makeTextSize(README_CONTENT),
      createdAt: BASE_TIMESTAMP,
      updatedAt: BASE_TIMESTAMP,
      readOnly: false,
    },
    {
      id: 'file-safety',
      name: 'safety_charter.txt',
      parentId: 'dir-docs',
      kind: 'file',
      fileType: 'text',
      content: SAFETY_CHARTER_CONTENT,
      sizeBytes: makeTextSize(SAFETY_CHARTER_CONTENT),
      createdAt: BASE_TIMESTAMP,
      updatedAt: BASE_TIMESTAMP,
      readOnly: true,
    },
    {
      id: 'file-subghz-demo',
      name: 'ook_433_fixture.sub',
      parentId: 'dir-samples',
      kind: 'file',
      fileType: 'subghz-fixture',
      content: SUBGHZ_SAMPLE_CONTENT,
      sizeBytes: makeTextSize(SUBGHZ_SAMPLE_CONTENT),
      createdAt: BASE_TIMESTAMP,
      updatedAt: BASE_TIMESTAMP,
      readOnly: false,
    },
    {
      id: 'file-nfc-demo',
      name: 'iso14443a_fixture.nfc',
      parentId: 'dir-samples',
      kind: 'file',
      fileType: 'nfc-fixture',
      content: NFC_SAMPLE_CONTENT,
      sizeBytes: makeTextSize(NFC_SAMPLE_CONTENT),
      createdAt: BASE_TIMESTAMP,
      updatedAt: BASE_TIMESTAMP,
      readOnly: false,
    },
    {
      id: 'file-boot-log',
      name: 'boot_notes.log',
      parentId: 'dir-logs',
      kind: 'file',
      fileType: 'log',
      content: BOOT_LOG_CONTENT,
      sizeBytes: makeTextSize(BOOT_LOG_CONTENT),
      createdAt: BASE_TIMESTAMP,
      updatedAt: BASE_TIMESTAMP,
      readOnly: false,
    },
    {
      id: 'file-lab-cfg',
      name: 'workspace.cfg',
      parentId: 'root',
      kind: 'file',
      fileType: 'config',
      content: CONFIG_SAMPLE_CONTENT,
      sizeBytes: makeTextSize(CONFIG_SAMPLE_CONTENT),
      createdAt: BASE_TIMESTAMP,
      updatedAt: BASE_TIMESTAMP,
      readOnly: false,
    },
  ];
}
