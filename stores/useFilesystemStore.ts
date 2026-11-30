'use client';

import { create } from 'zustand';
import { FsNode, FsOperationResult, VirtualFsSnapshotSchema } from '@/core/filesystem/types';
import { createSeedFsNodes } from '@/core/filesystem/seedData';
import {
  createFolder,
  createTextFile,
  deleteNode,
  renameNode,
  updateFileContent,
} from '@/core/filesystem/vfsService';
import { readPersistedJson, writePersistedJson } from '@/core/storage/localPersistence';

const STORAGE_KEY = 'flipper_lab_vfs_v1';

function loadInitialNodes(): FsNode[] {
  const fallback = { version: 1 as const, nodes: createSeedFsNodes() };
  const snapshot = readPersistedJson(STORAGE_KEY, VirtualFsSnapshotSchema, fallback);
  return snapshot.nodes;
}

function persistNodes(nodes: FsNode[]): void {
  writePersistedJson(STORAGE_KEY, VirtualFsSnapshotSchema, {
    version: 1,
    nodes,
  });
}

export interface FilesystemStoreState {
  nodes: FsNode[];
  hydrated: boolean;
  hydrateFromStorage: () => void;
  createFolder: (parentId: string, name: string) => FsOperationResult<FsNode[]>;
  createFile: (parentId: string, name: string, content: string) => FsOperationResult<FsNode[]>;
  saveFileContent: (fileId: string, content: string) => FsOperationResult<FsNode[]>;
  renameEntry: (nodeId: string, newName: string) => FsOperationResult<FsNode[]>;
  deleteEntry: (nodeId: string) => FsOperationResult<FsNode[]>;
  replaceNodes: (nodes: FsNode[]) => void;
  resetFilesystem: () => void;
}

export const useFilesystemStore = create<FilesystemStoreState>((set, get) => ({
  nodes: createSeedFsNodes(),
  hydrated: false,

  hydrateFromStorage: () => {
    const loaded = loadInitialNodes();
    set({ nodes: loaded, hydrated: true });
  },

  createFolder: (parentId, name) => {
    const result = createFolder(get().nodes, parentId, name);
    if (result.ok && result.data) {
      persistNodes(result.data);
      set({ nodes: result.data });
    }
    return result;
  },

  createFile: (parentId, name, content) => {
    const result = createTextFile(get().nodes, parentId, name, content);
    if (result.ok && result.data) {
      persistNodes(result.data);
      set({ nodes: result.data });
    }
    return result;
  },

  saveFileContent: (fileId, content) => {
    const result = updateFileContent(get().nodes, fileId, content);
    if (result.ok && result.data) {
      persistNodes(result.data);
      set({ nodes: result.data });
    }
    return result;
  },

  renameEntry: (nodeId, newName) => {
    const result = renameNode(get().nodes, nodeId, newName);
    if (result.ok && result.data) {
      persistNodes(result.data);
      set({ nodes: result.data });
    }
    return result;
  },

  deleteEntry: (nodeId) => {
    const result = deleteNode(get().nodes, nodeId);
    if (result.ok && result.data) {
      persistNodes(result.data);
      set({ nodes: result.data });
    }
    return result;
  },

  replaceNodes: (nodes) => {
    persistNodes(nodes);
    set({ nodes });
  },

  resetFilesystem: () => {
    const seed = createSeedFsNodes();
    persistNodes(seed);
    set({ nodes: seed });
  },
}));
