import type { VirtualUserName } from '@/core/virtual-os/core/types';

export const PERMISSION_SIMPLIFICATIONS_NOTE =
  'Simplified POSIX educational model: supports owner/group/other rwx octal bits and user vs. root privilege checks; ignores sticky/setuid/ACL/SELinux attributes.';

export interface PosixEntryMeta {
  owner: VirtualUserName;
  group: string;
  mode: number; // e.g. 0o755, 0o644
  readOnlySystem?: boolean;
}

export function canPerformAccess(
  entry: PosixEntryMeta,
  actor: VirtualUserName,
  access: 'read' | 'write' | 'execute',
): boolean {
  if (entry.readOnlySystem && access === 'write') {
    return false;
  }
  if (actor === 'root') {
    return true;
  }
  const bitMask = access === 'read' ? 4 : access === 'write' ? 2 : 1;
  const shift = entry.owner === actor ? 6 : 0;
  const triad = (entry.mode >> shift) & 7;
  return (triad & bitMask) === bitMask;
}

export function parseChmodMode(rawMode: string, currentMode: number): number | null {
  const trimmed = rawMode.trim();
  if (/^[0-7]{3,4}$/.test(trimmed)) {
    const parsed = Number.parseInt(trimmed.slice(-3), 8);
    return Number.isNaN(parsed) ? null : parsed;
  }

  const symbolic = trimmed.match(/^([ugoa]*)([+-=])([rwx]+)$/);
  if (!symbolic) return null;

  const target = symbolic[1] || 'a';
  const op = symbolic[2];
  const perms = symbolic[3];

  let bits = 0;
  if (perms.includes('r')) bits |= 4;
  if (perms.includes('w')) bits |= 2;
  if (perms.includes('x')) bits |= 1;

  let next = currentMode & 0o777;
  const applyClass = (shift: number) => {
    const mask = 7 << shift;
    const val = bits << shift;
    if (op === '+') next |= val;
    else if (op === '-') next &= ~val;
    else next = (next & ~mask) | val;
  };

  if (target.includes('u') || target.includes('a')) applyClass(6);
  if (target.includes('g') || target.includes('a')) applyClass(3);
  if (target.includes('o') || target.includes('a')) applyClass(0);

  return next & 0o777;
}

export function formatOctalMode(mode: number): string {
  return `0${(mode & 0o777).toString(8).padStart(3, '0')}`;
}

export function formatRwxString(mode: number, kind: 'dir' | 'file'): string {
  const triad = (shift: number) => {
    const val = (mode >> shift) & 7;
    return `${val & 4 ? 'r' : '-'}${val & 2 ? 'w' : '-'}${val & 1 ? 'x' : '-'}`;
  };
  return `${kind === 'dir' ? 'd' : '-'}${triad(6)}${triad(3)}${triad(0)}`;
}
