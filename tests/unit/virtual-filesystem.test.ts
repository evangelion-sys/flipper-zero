import { describe, it, expect, beforeEach } from 'vitest';
import { createSeedFsNodes } from '@/core/filesystem/seedData';
import {
  createFolder,
  createTextFile,
  deleteNode,
  getBreadcrumbs,
  getNodePath,
  getTotalStorageBytes,
  listDirectory,
  renameNode,
  searchNodes,
  updateFileContent,
  validateNodeName,
} from '@/core/filesystem/vfsService';
import { useFilesystemStore } from '@/stores/useFilesystemStore';

describe('Virtual Filesystem Service & Store', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useFilesystemStore.getState().resetFilesystem();
  });

  it('lists seed directories and computes breadcrumbs and paths cleanly', () => {
    const seed = createSeedFsNodes();
    const rootItems = listDirectory(seed, 'root');
    expect(rootItems.map((n) => n.name)).toEqual(['docs', 'logs', 'notes', 'samples', 'workspace.cfg']);

    const breadcrumbs = getBreadcrumbs(seed, 'dir-samples');
    expect(breadcrumbs.map((b) => b.name)).toEqual(['root', 'samples']);
    expect(getNodePath(seed, 'file-subghz-demo')).toBe('/samples/ook_433_fixture.sub');
    expect(getTotalStorageBytes(seed)).toBeGreaterThan(0);
  });

  it('validates entry names and rejects duplicates, reserved names, and illegal characters', () => {
    expect(validateNodeName('   ').valid).toBe(false);
    expect(validateNodeName('..').valid).toBe(false);
    expect(validateNodeName('bad/name').valid).toBe(false);
    expect(validateNodeName('good_notes.txt').valid).toBe(true);

    const seed = createSeedFsNodes();
    const dup = createFolder(seed, 'root', 'docs');
    expect(dup.ok).toBe(false);
    expect(dup.error).toMatch(/already exists/i);
  });

  it('creates folders and text files, updates file content, renames, searches, and deletes', () => {
    let nodes = createSeedFsNodes();

    const folderRes = createFolder(nodes, 'root', 'captures');
    expect(folderRes.ok).toBe(true);
    nodes = folderRes.data!;

    const captures = nodes.find((n) => n.name === 'captures' && n.kind === 'folder')!;
    const fileRes = createTextFile(nodes, captures.id, 'session_01.txt', 'hello lab');
    expect(fileRes.ok).toBe(true);
    nodes = fileRes.data!;

    const file = nodes.find((n) => n.name === 'session_01.txt')!;
    expect(file.sizeBytes).toBe(9);

    const updateRes = updateFileContent(nodes, file.id, 'updated lab content');
    expect(updateRes.ok).toBe(true);
    nodes = updateRes.data!;
    expect(nodes.find((n) => n.id === file.id)?.sizeBytes).toBe(19);

    const renameRes = renameNode(nodes, file.id, 'session_01.md');
    expect(renameRes.ok).toBe(true);
    nodes = renameRes.data!;
    expect(nodes.find((n) => n.id === file.id)?.fileType).toBe('markdown');

    const matches = searchNodes(nodes, 'session_01');
    expect(matches).toHaveLength(1);

    const delFolderRes = deleteNode(nodes, captures.id);
    expect(delFolderRes.ok).toBe(true);
    expect(delFolderRes.data!.some((n) => n.id === file.id)).toBe(false);
  });

  it('protects read-only files and folders containing protected files', () => {
    const seed = createSeedFsNodes();
    const deleteCharter = deleteNode(seed, 'file-safety');
    expect(deleteCharter.ok).toBe(false);

    const editCharter = updateFileContent(seed, 'file-safety', 'tampered');
    expect(editCharter.ok).toBe(false);

    const deleteDocs = deleteNode(seed, 'dir-docs');
    expect(deleteDocs.ok).toBe(false);
    expect(deleteDocs.error).toMatch(/protected file/i);
  });

  it('persists virtual filesystem changes across simulated browser reload via Zustand store', () => {
    const store = useFilesystemStore.getState();
    const createRes = store.createFolder('root', 'persisted-dir');
    expect(createRes.ok).toBe(true);

    const dir = useFilesystemStore.getState().nodes.find((n) => n.name === 'persisted-dir')!;
    const fileRes = useFilesystemStore
      .getState()
      .createFile(dir.id, 'persisted.txt', 'stored locally');
    expect(fileRes.ok).toBe(true);

    // Simulate clearing in-memory nodes and hydrating back from localStorage
    useFilesystemStore.setState({ nodes: createSeedFsNodes(), hydrated: false });
    expect(useFilesystemStore.getState().nodes.some((n) => n.name === 'persisted-dir')).toBe(false);

    useFilesystemStore.getState().hydrateFromStorage();
    const hydratedNodes = useFilesystemStore.getState().nodes;
    expect(hydratedNodes.some((n) => n.name === 'persisted-dir')).toBe(true);
    expect(hydratedNodes.some((n) => n.name === 'persisted.txt')).toBe(true);
  });
});
