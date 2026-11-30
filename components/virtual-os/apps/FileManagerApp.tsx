'use client';

import React, { useState } from 'react';
import {
  FileText,
  Folder,
  FolderPlus,
  Lock,
  Plus,
  Shield,
  Trash2,
} from 'lucide-react';
import { VFS_MOUNT_PATH } from '@/core/virtual-os/filesystem/FileSystemAdapter';
import { joinPosixPath } from '@/core/virtual-os/filesystem/PathResolver';
import {
  formatOctalMode,
  formatRwxString,
  PERMISSION_SIMPLIFICATIONS_NOTE,
} from '@/core/virtual-os/filesystem/Permissions';
import { getSharedVirtualOSKernel, useVirtualOSStore } from '@/stores/useVirtualOSStore';

const BOOKMARK_DIRS = [
  '/',
  '/home/user',
  '/etc',
  '/var/log',
  '/proc',
  '/root',
  VFS_MOUNT_PATH,
];

export function FileManagerApp() {
  const revision = useVirtualOSStore((s) => s.revision);
  const writePosixFile = useVirtualOSStore((s) => s.writePosixFile);
  const createPosixDir = useVirtualOSStore((s) => s.createPosixDir);
  const deletePosixEntry = useVirtualOSStore((s) => s.deletePosixEntry);
  const chmodPosixEntry = useVirtualOSStore((s) => s.chmodPosixEntry);

  const kernel = getSharedVirtualOSKernel();
  void revision;
  const activeUser = kernel.getActiveUser();

  const [currentDir, setCurrentDir] = useState<string>('/home/user');
  const [selectedPath, setSelectedPath] = useState<string>('/home/user/README.txt');
  const [newName, setNewName] = useState('');
  const [editorDraft, setEditorDraft] = useState<string | null>(null);
  const [modeInput, setModeInput] = useState('644');
  const [feedback, setFeedback] = useState<string | null>(null);

  const dirResult = kernel.fs.listDirectory(currentDir, activeUser);
  const entries = dirResult.ok && dirResult.data ? dirResult.data : [];

  const selectedEntry = kernel.fs.getEntry(selectedPath);

  const selectedFileRead =
    selectedEntry && selectedEntry.kind === 'file'
      ? kernel.fs.readFile(selectedEntry.path, activeUser)
      : null;

  const handleOpenEntry = (path: string, kind: 'dir' | 'file') => {
    setFeedback(null);
    setEditorDraft(null);
    if (kind === 'dir') {
      setCurrentDir(path);
      return;
    }
    setSelectedPath(path);
    const entry = kernel.fs.getEntry(path);
    if (entry) {
      setModeInput(formatOctalMode(entry.mode).slice(1));
    }
  };

  const handleCreateDir = () => {
    const clean = newName.trim();
    if (!clean) return;
    const target = joinPosixPath(currentDir, clean);
    const res = createPosixDir(target);
    setFeedback(res.ok ? `Created directory ${target}` : res.error ?? 'Error');
    if (res.ok) setNewName('');
  };

  const handleCreateFile = () => {
    const clean = newName.trim();
    if (!clean) return;
    const target = joinPosixPath(currentDir, clean);
    const res = writePosixFile(target, '# New virtual note\n');
    setFeedback(res.ok ? `Created file ${target}` : res.error ?? 'Error');
    if (res.ok) {
      setSelectedPath(target);
      setNewName('');
    }
  };

  return (
    <div className="flex h-full flex-col bg-[#0D1218] text-slate-100 text-xs">
      {/* Navigation & Bookmarks */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-800 bg-[#111720] px-3 py-2">
        {BOOKMARK_DIRS.map((dir) => (
          <button
            key={dir}
            type="button"
            onClick={() => {
              setCurrentDir(dir);
              setFeedback(null);
            }}
            className={`rounded px-2 py-1 font-mono text-[11px] transition ${
              currentDir === dir
                ? 'bg-emerald-600 text-white'
                : 'border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
            }`}
          >
            {dir === VFS_MOUNT_PATH ? '/mnt/flipper-vfs' : dir}
          </button>
        ))}
      </div>

      {/* Create & Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-3 py-2 bg-[#0B0F14]">
        <div className="font-mono text-emerald-400">
          cwd: {currentDir} (actor: {activeUser})
        </div>
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="new file or dir..."
            aria-label="New file or directory name"
            className="w-36 rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono text-[11px] text-slate-100"
          />
          <button
            type="button"
            onClick={handleCreateFile}
            className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-800 px-2 py-1 hover:bg-slate-700"
          >
            <Plus className="h-3 w-3" />
            File
          </button>
          <button
            type="button"
            onClick={handleCreateDir}
            className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-800 px-2 py-1 hover:bg-slate-700"
          >
            <FolderPlus className="h-3 w-3" />
            Folder
          </button>
        </div>
      </div>

      {feedback && (
        <div className="border-b border-slate-800 bg-slate-900/90 px-3 py-1.5 text-[11px] text-amber-300">
          {feedback}
        </div>
      )}

      {/* Directory Listing + Inspector Split */}
      <div className="grid flex-1 min-h-0 grid-cols-1 md:grid-cols-12">
        <div className="md:col-span-5 border-b md:border-b-0 md:border-r border-slate-800 overflow-y-auto p-2 space-y-1">
          {!dirResult.ok ? (
            <div className="rounded border border-amber-500/40 bg-amber-500/10 p-2 text-amber-300">
              {dirResult.error}
            </div>
          ) : entries.length === 0 ? (
            <div className="p-4 text-center text-slate-500">Directory is empty</div>
          ) : (
            entries.map((entry) => {
              const active = entry.path === selectedPath;
              return (
                <div
                  key={entry.path}
                  className={`flex items-center justify-between gap-2 rounded px-2 py-1.5 ${
                    active ? 'bg-emerald-500/15 border border-emerald-500/40' : 'hover:bg-slate-800/60'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleOpenEntry(entry.path, entry.kind)}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  >
                    {entry.kind === 'dir' ? (
                      <Folder className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                    ) : (
                      <FileText className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                    )}
                    <span className="truncate font-mono">{entry.name}</span>
                    {entry.mountBacked && (
                      <span className="rounded bg-emerald-500/15 px-1 text-[10px] text-emerald-300">
                        VFS
                      </span>
                    )}
                  </button>
                  <span className="font-mono text-[10px] text-slate-500 shrink-0">
                    {formatRwxString(entry.mode, entry.kind)}
                  </span>
                </div>
              );
            })
          )}
        </div>

        {/* File Inspector & Permission Editor */}
        <div className="md:col-span-7 flex flex-col min-h-0 p-3 space-y-2 overflow-y-auto">
          {selectedEntry ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
                <div>
                  <div className="font-mono font-medium text-slate-100">{selectedEntry.path}</div>
                  <div className="text-[11px] text-slate-400 font-mono">
                    {formatRwxString(selectedEntry.mode, selectedEntry.kind)} · owner: {selectedEntry.owner} · {selectedEntry.sizeBytes} bytes
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {!selectedEntry.mountBacked && (
                    <div className="flex items-center gap-1">
                      <Lock className="h-3 w-3 text-slate-400" />
                      <input
                        type="text"
                        value={modeInput}
                        onChange={(e) => setModeInput(e.target.value)}
                        aria-label="POSIX chmod octal mode"
                        className="w-12 rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 font-mono text-[11px]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const res = chmodPosixEntry(selectedEntry.path, modeInput);
                          setFeedback(
                            res.ok
                              ? `Updated permissions to ${modeInput}`
                              : res.error ?? 'chmod error',
                          );
                        }}
                        className="rounded border border-slate-700 bg-slate-800 px-2 py-0.5 text-[11px] hover:bg-slate-700"
                      >
                        chmod
                      </button>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      const res = deletePosixEntry(selectedEntry.path);
                      setFeedback(res.ok ? `Removed ${selectedEntry.path}` : res.error ?? 'Error');
                    }}
                    className="inline-flex items-center gap-1 rounded border border-rose-500/40 bg-rose-500/10 px-2 py-0.5 text-[11px] text-rose-300 hover:bg-rose-500/20"
                  >
                    <Trash2 className="h-3 w-3" />
                    Delete
                  </button>
                </div>
              </div>

              {selectedFileRead && !selectedFileRead.ok ? (
                <div className="rounded border border-amber-500/40 bg-amber-500/10 p-3 text-amber-300">
                  {selectedFileRead.error}
                </div>
              ) : (
                <div className="flex flex-1 flex-col space-y-2">
                  <textarea
                    value={editorDraft ?? selectedFileRead?.data ?? ''}
                    onChange={(e) => setEditorDraft(e.target.value)}
                    aria-label="File content editor"
                    className="min-h-[150px] flex-1 w-full rounded border border-slate-800 bg-[#080B0F] p-2.5 font-mono text-[11px] text-slate-200 outline-none focus:border-emerald-500/60"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-[10px] text-slate-500">
                      <Shield className="h-3 w-3 text-emerald-400 shrink-0" />
                      {PERMISSION_SIMPLIFICATIONS_NOTE}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const content = editorDraft ?? selectedFileRead?.data ?? '';
                        const res = writePosixFile(selectedEntry.path, content);
                        setFeedback(
                          res.ok
                            ? `Saved ${selectedEntry.path}`
                            : res.error ?? 'Save failed',
                        );
                        if (res.ok) setEditorDraft(null);
                      }}
                      className="rounded bg-emerald-600 px-3 py-1 text-[11px] font-medium text-white hover:bg-emerald-500 shrink-0"
                    >
                      Save File
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="p-4 text-slate-500">Select a file from the left tree to inspect or edit.</div>
          )}
        </div>
      </div>
    </div>
  );
}
