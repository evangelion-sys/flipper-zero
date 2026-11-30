import { FsFileType, FsNode, FsOperationResult } from '@/core/filesystem/types';

const INVALID_NAME_PATTERN = /[\\/:*?"<>|]/;
const MAX_NODE_COUNT = 250;
const MAX_FILE_BYTES = 32768;

let nodeSeq = 0;

function generateNodeId(prefix: string): string {
  nodeSeq += 1;
  return `${prefix}-${Date.now().toString(36)}-${nodeSeq}`;
}

export function computeByteSize(text: string): number {
  return new TextEncoder().encode(text).length;
}

export function validateNodeName(rawName: string): { valid: boolean; name: string; error?: string } {
  const trimmed = rawName.trim();
  if (!trimmed) {
    return { valid: false, name: trimmed, error: 'Name cannot be empty.' };
  }
  if (trimmed.length > 64) {
    return { valid: false, name: trimmed, error: 'Name must be 64 characters or fewer.' };
  }
  if (trimmed === '.' || trimmed === '..') {
    return { valid: false, name: trimmed, error: 'Reserved directory names are not allowed.' };
  }
  if (INVALID_NAME_PATTERN.test(trimmed)) {
    return { valid: false, name: trimmed, error: 'Name contains unsupported characters (/ \\ : * ? " < > |).' };
  }
  return { valid: true, name: trimmed };
}

export function inferFileType(filename: string): FsFileType {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.md')) return 'markdown';
  if (lower.endsWith('.cfg') || lower.endsWith('.conf') || lower.endsWith('.json')) return 'config';
  if (lower.endsWith('.log')) return 'log';
  if (lower.endsWith('.sub')) return 'subghz-fixture';
  if (lower.endsWith('.nfc')) return 'nfc-fixture';
  return 'text';
}

export function listDirectory(nodes: FsNode[], parentId: string): FsNode[] {
  return nodes
    .filter((node) => node.parentId === parentId)
    .sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === 'folder' ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
}

export function getBreadcrumbs(nodes: FsNode[], folderId: string): FsNode[] {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const chain: FsNode[] = [];
  let cursor = byId.get(folderId);
  let guard = 0;
  while (cursor && guard < 32) {
    chain.unshift(cursor);
    cursor = cursor.parentId ? byId.get(cursor.parentId) : undefined;
    guard += 1;
  }
  return chain;
}

export function getNodePath(nodes: FsNode[], nodeId: string): string {
  const crumbs = getBreadcrumbs(nodes, nodeId);
  if (crumbs.length === 0) return '/';
  const parts = crumbs.slice(1).map((c) => c.name);
  return `/${parts.join('/')}`;
}

export function searchNodes(nodes: FsNode[], query: string): FsNode[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [];
  return nodes
    .filter((node) => node.id !== 'root' && node.name.toLowerCase().includes(normalized))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function createFolder(
  nodes: FsNode[],
  parentId: string,
  rawName: string,
): FsOperationResult<FsNode[]> {
  if (nodes.length >= MAX_NODE_COUNT) {
    return { ok: false, error: 'Virtual filesystem entry quota reached.' };
  }

  const parent = nodes.find((n) => n.id === parentId && n.kind === 'folder');
  if (!parent) {
    return { ok: false, error: 'Target parent folder does not exist.' };
  }

  const check = validateNodeName(rawName);
  if (!check.valid) {
    return { ok: false, error: check.error };
  }

  const duplicate = nodes.some(
    (n) => n.parentId === parentId && n.name.toLowerCase() === check.name.toLowerCase(),
  );
  if (duplicate) {
    return { ok: false, error: `An item named "${check.name}" already exists in this folder.` };
  }

  const now = new Date().toISOString();
  const folder: FsNode = {
    id: generateNodeId('dir'),
    name: check.name,
    parentId,
    kind: 'folder',
    sizeBytes: 0,
    createdAt: now,
    updatedAt: now,
    readOnly: false,
  };

  return { ok: true, data: [...nodes, folder] };
}

export function createTextFile(
  nodes: FsNode[],
  parentId: string,
  rawName: string,
  content: string,
): FsOperationResult<FsNode[]> {
  if (nodes.length >= MAX_NODE_COUNT) {
    return { ok: false, error: 'Virtual filesystem entry quota reached.' };
  }

  const parent = nodes.find((n) => n.id === parentId && n.kind === 'folder');
  if (!parent) {
    return { ok: false, error: 'Target parent folder does not exist.' };
  }

  const check = validateNodeName(rawName);
  if (!check.valid) {
    return { ok: false, error: check.error };
  }

  const sizeBytes = computeByteSize(content);
  if (sizeBytes > MAX_FILE_BYTES) {
    return { ok: false, error: `File exceeds the ${MAX_FILE_BYTES} byte limit.` };
  }

  const duplicate = nodes.some(
    (n) => n.parentId === parentId && n.name.toLowerCase() === check.name.toLowerCase(),
  );
  if (duplicate) {
    return { ok: false, error: `An item named "${check.name}" already exists in this folder.` };
  }

  const now = new Date().toISOString();
  const file: FsNode = {
    id: generateNodeId('file'),
    name: check.name,
    parentId,
    kind: 'file',
    fileType: inferFileType(check.name),
    content,
    sizeBytes,
    createdAt: now,
    updatedAt: now,
    readOnly: false,
  };

  return { ok: true, data: [...nodes, file] };
}

export function updateFileContent(
  nodes: FsNode[],
  fileId: string,
  content: string,
): FsOperationResult<FsNode[]> {
  const target = nodes.find((n) => n.id === fileId && n.kind === 'file');
  if (!target) {
    return { ok: false, error: 'File not found.' };
  }
  if (target.readOnly) {
    return { ok: false, error: 'This file is marked read-only.' };
  }

  const sizeBytes = computeByteSize(content);
  if (sizeBytes > MAX_FILE_BYTES) {
    return { ok: false, error: `File exceeds the ${MAX_FILE_BYTES} byte limit.` };
  }

  const now = new Date().toISOString();
  return {
    ok: true,
    data: nodes.map((node) =>
      node.id === fileId ? { ...node, content, sizeBytes, updatedAt: now } : node,
    ),
  };
}

export function renameNode(
  nodes: FsNode[],
  nodeId: string,
  rawName: string,
): FsOperationResult<FsNode[]> {
  const target = nodes.find((n) => n.id === nodeId);
  if (!target) {
    return { ok: false, error: 'Entry not found.' };
  }
  if (target.id === 'root' || target.readOnly) {
    return { ok: false, error: 'This item is protected and cannot be renamed.' };
  }

  const check = validateNodeName(rawName);
  if (!check.valid) {
    return { ok: false, error: check.error };
  }

  const duplicate = nodes.some(
    (n) =>
      n.id !== nodeId &&
      n.parentId === target.parentId &&
      n.name.toLowerCase() === check.name.toLowerCase(),
  );
  if (duplicate) {
    return { ok: false, error: `An item named "${check.name}" already exists in this folder.` };
  }

  const now = new Date().toISOString();
  return {
    ok: true,
    data: nodes.map((node) =>
      node.id === nodeId
        ? {
            ...node,
            name: check.name,
            fileType: node.kind === 'file' ? inferFileType(check.name) : undefined,
            updatedAt: now,
          }
        : node,
    ),
  };
}

export function deleteNode(nodes: FsNode[], nodeId: string): FsOperationResult<FsNode[]> {
  const target = nodes.find((n) => n.id === nodeId);
  if (!target) {
    return { ok: false, error: 'Entry not found.' };
  }
  if (target.id === 'root' || target.readOnly) {
    return { ok: false, error: 'This item is protected and cannot be deleted.' };
  }

  const idsToDelete = new Set<string>([nodeId]);
  let expanded = true;
  while (expanded) {
    expanded = false;
    for (const node of nodes) {
      if (node.parentId && idsToDelete.has(node.parentId) && !idsToDelete.has(node.id)) {
        if (node.readOnly) {
          return {
            ok: false,
            error: `Cannot delete folder "${target.name}" because it contains protected file "${node.name}".`,
          };
        }
        idsToDelete.add(node.id);
        expanded = true;
      }
    }
  }

  return {
    ok: true,
    data: nodes.filter((node) => !idsToDelete.has(node.id)),
  };
}

export function getTotalStorageBytes(nodes: FsNode[]): number {
  return nodes.reduce((acc, node) => acc + node.sizeBytes, 0);
}
