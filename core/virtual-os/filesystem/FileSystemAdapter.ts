import type { FsNode } from '@/core/filesystem/types';
import { createSeedFsNodes } from '@/core/filesystem/seedData';
import {
  createFolder as vfsCreateFolder,
  createTextFile as vfsCreateTextFile,
  deleteNode as vfsDeleteNode,
  updateFileContent as vfsUpdateFileContent,
} from '@/core/filesystem/vfsService';
import type { VirtualUserName, VirtualVfsBridge } from '@/core/virtual-os/core/types';
import {
  joinPosixPath,
  resolvePosixPath,
  splitParentAndName,
} from '@/core/virtual-os/filesystem/PathResolver';
import {
  canPerformAccess,
  parseChmodMode,
} from '@/core/virtual-os/filesystem/Permissions';

export const VFS_MOUNT_PATH = '/mnt/flipper-vfs';
const MAX_POSIX_CONTENT_BYTES = 32768;
const MAX_POSIX_NODES = 300;

export interface PosixFsEntry {
  path: string;
  name: string;
  kind: 'dir' | 'file';
  owner: VirtualUserName;
  group: string;
  mode: number;
  sizeBytes: number;
  updatedAt: string;
  content?: string;
  readOnlySystem?: boolean;
  mountBacked?: boolean;
  vfsNodeId?: string;
}

export interface PosixOpResult<T = PosixFsEntry> {
  ok: boolean;
  data?: T;
  error?: string;
}

export class FileSystemAdapter {
  private entries = new Map<string, PosixFsEntry>();
  private vfsBridge: VirtualVfsBridge | null;
  private bootTimestampIso: string;

  constructor(vfsBridge?: VirtualVfsBridge) {
    this.vfsBridge = vfsBridge ?? null;
    this.bootTimestampIso = '2026-11-24T12:00:00.000Z';
    this.resetTree();
  }

  public setVfsBridge(bridge: VirtualVfsBridge | null): void {
    this.vfsBridge = bridge;
  }

  public resetTree(): void {
    this.entries.clear();
    const t = this.bootTimestampIso;

    const dirs: Array<[string, VirtualUserName, number, boolean?]> = [
      ['/', 'root', 0o755],
      ['/home', 'root', 0o755],
      ['/home/user', 'user', 0o755],
      ['/home/user/notes', 'user', 0o755],
      ['/etc', 'root', 0o755],
      ['/etc/network', 'root', 0o755],
      ['/var', 'root', 0o755],
      ['/var/log', 'root', 0o755],
      ['/tmp', 'user', 0o777],
      ['/usr', 'root', 0o755],
      ['/usr/bin', 'root', 0o755],
      ['/mnt', 'root', 0o755],
      [VFS_MOUNT_PATH, 'user', 0o755],
      ['/root', 'root', 0o700],
      ['/proc', 'root', 0o555, true],
      ['/sys', 'root', 0o555, true],
    ];

    for (const [path, owner, mode, readOnlySystem] of dirs) {
      const { name } = splitParentAndName(path);
      this.entries.set(path, {
        path,
        name: name || '/',
        kind: 'dir',
        owner,
        group: owner,
        mode,
        sizeBytes: 0,
        updatedAt: t,
        readOnlySystem: Boolean(readOnlySystem),
      });
    }

    const files: Array<[string, string, VirtualUserName, number, boolean?]> = [
      [
        '/etc/os-release',
        'NAME="FlipperLab-SimOS"\nVERSION="1.0-EDU"\nID=flipperlab\nPRETTY_NAME="Flipper One-Inspired Virtual Computing Environment"\nISOLATION_MODE="browser-isolated-synthetic"\n',
        'root',
        0o644,
      ],
      ['/etc/hostname', 'flipper-one-sim\n', 'root', 0o644],
      [
        '/etc/hosts',
        '127.0.0.1 localhost flipper-one-sim\n10.10.0.10 flipper-one-sim\n10.10.0.1 router.lab.local\n10.10.0.20 fileserver.lab.local\n10.10.0.53 dns.lab.local\n',
        'root',
        0o644,
      ],
      [
        '/etc/resolv.conf',
        '# Synthetic Virtual Resolver Configuration\nnameserver 10.10.0.53\nsearch lab.local\n',
        'root',
        0o644,
      ],
      [
        '/etc/network/interfaces',
        'auto lo\niface lo inet loopback\n\nauto eth0\niface eth0 inet static\n  address 10.10.0.10/24\n  gateway 10.10.0.1\n',
        'root',
        0o644,
      ],
      [
        '/var/log/syslog',
        '[00:00.001] sim-kernel: Flipper One virtual Linux kernel 6.1.0-edu initialized\n[00:00.015] systemd-sim: Started Virtual Networking & Firewall services\n[00:00.022] vfs-bridge: Mounted Phase 2 storage at /mnt/flipper-vfs\n',
        'root',
        0o644,
      ],
      [
        '/home/user/README.txt',
        'Welcome to Flipper One Virtual OS (Browser-Isolated Educational Lab).\nYour Phase 2 Virtual Filesystem is mounted at /mnt/flipper-vfs.\nRun `help` for allowlisted commands or launch Network Studio to configure topologies.\n',
        'user',
        0o644,
      ],
      [
        '/home/user/notes/lab-checklist.md',
        '# Phase 7 Lab Checklist\n1. Inspect /mnt/flipper-vfs\n2. Check interfaces with `ip addr`\n3. Ping fileserver.lab.local\n',
        'user',
        0o644,
      ],
      [
        '/root/admin-policy.txt',
        'Root-restricted educational file for testing chmod/chown and privilege denial errors.\n',
        'root',
        0o600,
      ],
      [
        '/proc/cpuinfo',
        'processor\t: 0..3\nmodel name\t: Provisional ARM64 Educational Virtual CPU\nFeatures\t: sim_neon sim_virt_os\nCertainty\t: provisional\n',
        'root',
        0o444,
        true,
      ],
      [
        '/proc/meminfo',
        'MemTotal:       2097152 kB\nMemFree:        1420800 kB\nIsolation:      Browser-Virtual-Quota\n',
        'root',
        0o444,
        true,
      ],
      [
        '/usr/bin/whoami',
        '#!/usr/bin/env sim-builtin\n# Allowlisted shell command: whoami\n',
        'root',
        0o755,
      ],
      [
        '/usr/bin/ip',
        '#!/usr/bin/env sim-builtin\n# Allowlisted synthetic network inspection tool\n',
        'root',
        0o755,
      ],
    ];

    for (const [path, content, owner, mode, roSys] of files) {
      const { name } = splitParentAndName(path);
      this.entries.set(path, {
        path,
        name,
        kind: 'file',
        owner,
        group: owner,
        mode,
        sizeBytes: new TextEncoder().encode(content).length,
        updatedAt: t,
        content,
        readOnlySystem: Boolean(roSys),
      });
    }
  }

  public readVfsNodes(): FsNode[] {
    return this.vfsBridge ? this.vfsBridge.readNodes() : createSeedFsNodes();
  }

  private resolveVfsPath(posixPath: string): { isMount: boolean; node: FsNode | null; parentNode: FsNode | null; leafName: string } {
    const clean = resolvePosixPath('/', posixPath);
    if (clean !== VFS_MOUNT_PATH && !clean.startsWith(`${VFS_MOUNT_PATH}/`)) {
      return { isMount: false, node: null, parentNode: null, leafName: '' };
    }
    const nodes = this.readVfsNodes();
    const rel = clean === VFS_MOUNT_PATH ? '' : clean.slice(VFS_MOUNT_PATH.length + 1);
    const parts = rel ? rel.split('/').filter(Boolean) : [];
    const rootNode = nodes.find((n) => n.id === 'root') ?? null;
    if (parts.length === 0) {
      return { isMount: true, node: rootNode, parentNode: null, leafName: 'flipper-vfs' };
    }

    let cursor: FsNode | null = rootNode;
    let parent: FsNode | null = null;
    for (let i = 0; i < parts.length; i += 1) {
      const seg = parts[i];
      parent = cursor;
      cursor = cursor
        ? nodes.find((n) => n.parentId === cursor!.id && n.name === seg) ?? null
        : null;
      if (!cursor && i < parts.length - 1) {
        return { isMount: true, node: null, parentNode: null, leafName: parts[parts.length - 1] };
      }
    }

    return {
      isMount: true,
      node: cursor,
      parentNode: parent,
      leafName: parts[parts.length - 1],
    };
  }

  private vfsNodeToEntry(node: FsNode, posixPath: string): PosixFsEntry {
    return {
      path: posixPath,
      name: node.id === 'root' ? 'flipper-vfs' : node.name,
      kind: node.kind === 'folder' ? 'dir' : 'file',
      owner: 'user',
      group: 'user',
      mode: node.kind === 'folder' ? 0o755 : node.readOnly ? 0o444 : 0o644,
      sizeBytes: node.sizeBytes,
      updatedAt: node.updatedAt,
      content: node.content,
      readOnlySystem: node.readOnly,
      mountBacked: true,
      vfsNodeId: node.id,
    };
  }

  public getEntry(posixPath: string): PosixFsEntry | null {
    const clean = resolvePosixPath('/', posixPath);
    const mount = this.resolveVfsPath(clean);
    if (mount.isMount) {
      return mount.node ? this.vfsNodeToEntry(mount.node, clean) : null;
    }
    return this.entries.get(clean) ?? null;
  }

  public listDirectory(posixPath: string, actor: VirtualUserName): PosixOpResult<PosixFsEntry[]> {
    const clean = resolvePosixPath('/', posixPath);
    const mount = this.resolveVfsPath(clean);
    if (mount.isMount) {
      if (!mount.node || mount.node.kind !== 'folder') {
        return { ok: false, error: `ls: cannot access '${clean}': Not a directory` };
      }
      const nodes = this.readVfsNodes();
      const children = nodes
        .filter((n) => n.parentId === mount.node!.id)
        .map((n) => this.vfsNodeToEntry(n, joinPosixPath(clean, n.name)))
        .sort((a, b) => (a.kind === b.kind ? a.name.localeCompare(b.name) : a.kind === 'dir' ? -1 : 1));
      return { ok: true, data: children };
    }

    const target = this.entries.get(clean);
    if (!target) {
      return { ok: false, error: `ls: cannot access '${clean}': No such file or directory` };
    }
    if (!canPerformAccess(target, actor, 'read')) {
      return { ok: false, error: `ls: cannot open directory '${clean}': Permission denied` };
    }
    if (target.kind !== 'dir') {
      return { ok: true, data: [target] };
    }

    const prefix = clean === '/' ? '/' : `${clean}/`;
    const children = Array.from(this.entries.values())
      .filter((entry) => {
        if (entry.path === clean || !entry.path.startsWith(prefix)) return false;
        const remainder = entry.path.slice(prefix.length);
        return remainder.length > 0 && !remainder.includes('/');
      })
      .sort((a, b) => (a.kind === b.kind ? a.name.localeCompare(b.name) : a.kind === 'dir' ? -1 : 1));

    return { ok: true, data: children };
  }

  public readFile(posixPath: string, actor: VirtualUserName): PosixOpResult<string> {
    const clean = resolvePosixPath('/', posixPath);
    const entry = this.getEntry(clean);
    if (!entry) {
      return { ok: false, error: `cat: ${clean}: No such file or directory` };
    }
    if (entry.kind === 'dir') {
      return { ok: false, error: `cat: ${clean}: Is a directory` };
    }
    if (!canPerformAccess(entry, actor, 'read')) {
      return { ok: false, error: `cat: ${clean}: Permission denied` };
    }
    return { ok: true, data: entry.content ?? '' };
  }

  public writeFile(
    posixPath: string,
    content: string,
    actor: VirtualUserName,
    append = false,
  ): PosixOpResult<PosixFsEntry> {
    const clean = resolvePosixPath('/', posixPath);
    const byteLen = new TextEncoder().encode(content).length;
    if (byteLen > MAX_POSIX_CONTENT_BYTES) {
      return { ok: false, error: `File exceeds ${MAX_POSIX_CONTENT_BYTES} byte virtual quota.` };
    }

    const mount = this.resolveVfsPath(clean);
    if (mount.isMount) {
      if (!this.vfsBridge) {
        return { ok: false, error: 'Phase 2 VFS bridge unavailable.' };
      }
      const nodes = this.readVfsNodes();
      if (mount.node) {
        if (mount.node.kind === 'folder') {
          return { ok: false, error: `Cannot write to directory '${clean}'.` };
        }
        const nextText = append ? `${mount.node.content ?? ''}${content}` : content;
        const res = vfsUpdateFileContent(nodes, mount.node.id, nextText);
        if (!res.ok || !res.data) return { ok: false, error: res.error };
        this.vfsBridge.writeNodes(res.data);
        const updated = res.data.find((n) => n.id === mount.node!.id)!;
        return { ok: true, data: this.vfsNodeToEntry(updated, clean) };
      }

      if (!mount.parentNode || mount.parentNode.kind !== 'folder') {
        return { ok: false, error: `Parent directory does not exist for '${clean}'.` };
      }
      const res = vfsCreateTextFile(nodes, mount.parentNode.id, mount.leafName, content);
      if (!res.ok || !res.data) return { ok: false, error: res.error };
      this.vfsBridge.writeNodes(res.data);
      const created = res.data.find(
        (n) => n.parentId === mount.parentNode!.id && n.name === mount.leafName,
      )!;
      return { ok: true, data: this.vfsNodeToEntry(created, clean) };
    }

    const existing = this.entries.get(clean);
    if (existing) {
      if (existing.kind === 'dir') {
        return { ok: false, error: `Cannot overwrite directory '${clean}'.` };
      }
      if (!canPerformAccess(existing, actor, 'write')) {
        return { ok: false, error: `Permission denied writing '${clean}'.` };
      }
      const nextContent = append ? `${existing.content ?? ''}${content}` : content;
      const updated: PosixFsEntry = {
        ...existing,
        content: nextContent,
        sizeBytes: new TextEncoder().encode(nextContent).length,
        updatedAt: new Date().toISOString(),
      };
      this.entries.set(clean, updated);
      return { ok: true, data: updated };
    }

    if (this.entries.size >= MAX_POSIX_NODES) {
      return { ok: false, error: 'Virtual root filesystem entry quota reached.' };
    }

    const { parent, name } = splitParentAndName(clean);
    const parentEntry = this.entries.get(parent);
    if (!parentEntry || parentEntry.kind !== 'dir') {
      return { ok: false, error: `Parent directory '${parent}' does not exist.` };
    }
    if (!canPerformAccess(parentEntry, actor, 'write')) {
      return { ok: false, error: `Permission denied in directory '${parent}'.` };
    }

    const created: PosixFsEntry = {
      path: clean,
      name,
      kind: 'file',
      owner: actor,
      group: actor,
      mode: 0o644,
      sizeBytes: byteLen,
      updatedAt: new Date().toISOString(),
      content,
    };
    this.entries.set(clean, created);
    return { ok: true, data: created };
  }

  public createDirectory(posixPath: string, actor: VirtualUserName): PosixOpResult<PosixFsEntry> {
    const clean = resolvePosixPath('/', posixPath);
    if (clean === '/' || clean === VFS_MOUNT_PATH) {
      return { ok: false, error: `mkdir: cannot create directory '${clean}': File exists` };
    }

    const mount = this.resolveVfsPath(clean);
    if (mount.isMount) {
      if (!this.vfsBridge) return { ok: false, error: 'VFS bridge unavailable.' };
      if (mount.node) return { ok: false, error: `mkdir: '${clean}': File exists` };
      if (!mount.parentNode || mount.parentNode.kind !== 'folder') {
        return { ok: false, error: `mkdir: parent does not exist for '${clean}'` };
      }
      const res = vfsCreateFolder(this.readVfsNodes(), mount.parentNode.id, mount.leafName);
      if (!res.ok || !res.data) return { ok: false, error: res.error };
      this.vfsBridge.writeNodes(res.data);
      const created = res.data.find(
        (n) => n.parentId === mount.parentNode!.id && n.name === mount.leafName,
      )!;
      return { ok: true, data: this.vfsNodeToEntry(created, clean) };
    }

    if (this.entries.has(clean)) {
      return { ok: false, error: `mkdir: cannot create directory '${clean}': File exists` };
    }
    const { parent, name } = splitParentAndName(clean);
    const parentEntry = this.entries.get(parent);
    if (!parentEntry || parentEntry.kind !== 'dir') {
      return { ok: false, error: `mkdir: cannot create '${clean}': No such file or directory` };
    }
    if (!canPerformAccess(parentEntry, actor, 'write')) {
      return { ok: false, error: `mkdir: cannot create directory '${clean}': Permission denied` };
    }

    const dirEntry: PosixFsEntry = {
      path: clean,
      name,
      kind: 'dir',
      owner: actor,
      group: actor,
      mode: 0o755,
      sizeBytes: 0,
      updatedAt: new Date().toISOString(),
    };
    this.entries.set(clean, dirEntry);
    return { ok: true, data: dirEntry };
  }

  public deleteEntry(posixPath: string, actor: VirtualUserName): PosixOpResult<string> {
    const clean = resolvePosixPath('/', posixPath);
    if (clean === '/' || clean === VFS_MOUNT_PATH || clean === '/home' || clean === '/home/user') {
      return { ok: false, error: `rm: refusing to delete protected directory '${clean}'.` };
    }

    const mount = this.resolveVfsPath(clean);
    if (mount.isMount) {
      if (!this.vfsBridge || !mount.node) {
        return { ok: false, error: `rm: cannot remove '${clean}': No such file or directory` };
      }
      const res = vfsDeleteNode(this.readVfsNodes(), mount.node.id);
      if (!res.ok || !res.data) return { ok: false, error: res.error };
      this.vfsBridge.writeNodes(res.data);
      return { ok: true, data: clean };
    }

    const target = this.entries.get(clean);
    if (!target) {
      return { ok: false, error: `rm: cannot remove '${clean}': No such file or directory` };
    }
    const { parent } = splitParentAndName(clean);
    const parentEntry = this.entries.get(parent);
    if (!canPerformAccess(target, actor, 'write') || (parentEntry && !canPerformAccess(parentEntry, actor, 'write'))) {
      return { ok: false, error: `rm: cannot remove '${clean}': Permission denied` };
    }

    const prefix = `${clean}/`;
    for (const key of Array.from(this.entries.keys())) {
      if (key === clean || key.startsWith(prefix)) {
        this.entries.delete(key);
      }
    }
    return { ok: true, data: clean };
  }

  public chmod(posixPath: string, modeSpec: string, actor: VirtualUserName): PosixOpResult<PosixFsEntry> {
    const clean = resolvePosixPath('/', posixPath);
    if (clean.startsWith(VFS_MOUNT_PATH)) {
      return { ok: false, error: 'chmod: Phase 2 VFS mount uses simplified read-only flag instead of POSIX mode bits.' };
    }
    const entry = this.entries.get(clean);
    if (!entry) {
      return { ok: false, error: `chmod: cannot access '${clean}': No such file or directory` };
    }
    if (actor !== 'root' && entry.owner !== actor) {
      return { ok: false, error: `chmod: changing permissions of '${clean}': Operation not permitted` };
    }
    const nextMode = parseChmodMode(modeSpec, entry.mode);
    if (nextMode === null) {
      return { ok: false, error: `chmod: invalid mode '${modeSpec}'` };
    }
    const updated: PosixFsEntry = { ...entry, mode: nextMode };
    this.entries.set(clean, updated);
    return { ok: true, data: updated };
  }

  public chown(posixPath: string, nextOwner: VirtualUserName, actor: VirtualUserName): PosixOpResult<PosixFsEntry> {
    const clean = resolvePosixPath('/', posixPath);
    if (actor !== 'root') {
      return { ok: false, error: `chown: changing ownership of '${clean}': Operation not permitted (requires root)` };
    }
    const entry = this.entries.get(clean);
    if (!entry) {
      return { ok: false, error: `chown: cannot access '${clean}': No such file or directory` };
    }
    const updated: PosixFsEntry = { ...entry, owner: nextOwner, group: nextOwner };
    this.entries.set(clean, updated);
    return { ok: true, data: updated };
  }

  public grepInFile(posixPath: string, pattern: string, actor: VirtualUserName): PosixOpResult<string[]> {
    const readRes = this.readFile(posixPath, actor);
    if (!readRes.ok || readRes.data === undefined) {
      return { ok: false, error: readRes.error };
    }
    const q = pattern.toLowerCase();
    const lines = readRes.data
      .split('\n')
      .map((line, i) => ({ line, num: i + 1 }))
      .filter((item) => item.line.toLowerCase().includes(q))
      .map((item) => `${item.num}: ${item.line}`);
    return { ok: true, data: lines };
  }

  public setEntryPermissions(
    posixPath: string,
    mode: number,
    owner?: VirtualUserName,
  ): PosixOpResult<PosixFsEntry> {
    const clean = resolvePosixPath('/', posixPath);
    const existing = this.entries.get(clean);
    if (!existing) {
      return { ok: false, error: `Entry '${clean}' does not exist.` };
    }
    const updated: PosixFsEntry = {
      ...existing,
      mode,
      owner: owner ?? existing.owner,
      group: owner ?? existing.group,
    };
    this.entries.set(clean, updated);
    return { ok: true, data: { ...updated } };
  }

  public exportEntriesSnapshot(): PosixFsEntry[] {
    return Array.from(this.entries.values()).map((entry) => ({ ...entry }));
  }

  public importEntriesSnapshot(entries: PosixFsEntry[]): void {
    this.entries.clear();
    for (const entry of entries) {
      this.entries.set(entry.path, { ...entry });
    }
  }

  public getStorageUsage(): { usedBytes: number; totalBytes: number; entryCount: number } {
    let used = 0;
    for (const entry of this.entries.values()) {
      used += entry.sizeBytes;
    }
    for (const vfsNode of this.readVfsNodes()) {
      used += vfsNode.sizeBytes;
    }
    return {
      usedBytes: used,
      totalBytes: 64 * 1024 * 1024,
      entryCount: this.entries.size + this.readVfsNodes().length,
    };
  }
}
