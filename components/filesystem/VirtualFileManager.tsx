'use client';

import React, { useMemo, useState } from 'react';
import {
  Folder,
  FileText,
  FileCode,
  FileSpreadsheet,
  FolderPlus,
  FilePlus,
  Search,
  Pencil,
  Trash2,
  ChevronRight,
  ArrowLeft,
  Save,
  Lock,
} from 'lucide-react';
import { FsNode } from '@/core/filesystem/types';
import {
  getBreadcrumbs,
  getNodePath,
  listDirectory,
  searchNodes,
} from '@/core/filesystem/vfsService';
import { useFilesystemStore } from '@/stores/useFilesystemStore';
import { formatBytes } from '@/components/devices/shared/formatters';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

function FileIcon({ node }: { node: FsNode }) {
  if (node.kind === 'folder') {
    return <Folder className="h-4 w-4 text-emerald-400 shrink-0" />;
  }
  if (node.fileType === 'config' || node.fileType === 'subghz-fixture' || node.fileType === 'nfc-fixture') {
    return <FileCode className="h-4 w-4 text-amber-400 shrink-0" />;
  }
  if (node.fileType === 'log') {
    return <FileSpreadsheet className="h-4 w-4 text-sky-400 shrink-0" />;
  }
  return <FileText className="h-4 w-4 text-muted-foreground shrink-0" />;
}

interface VirtualFileManagerProps {
  compact?: boolean;
  onExit?: () => void;
}

export function VirtualFileManager({ compact = false, onExit }: VirtualFileManagerProps) {
  const nodes = useFilesystemStore((state) => state.nodes);
  const createFolder = useFilesystemStore((state) => state.createFolder);
  const createFile = useFilesystemStore((state) => state.createFile);
  const saveFileContent = useFilesystemStore((state) => state.saveFileContent);
  const renameEntry = useFilesystemStore((state) => state.renameEntry);
  const deleteEntry = useFilesystemStore((state) => state.deleteEntry);

  const [currentFolderId, setCurrentFolderId] = useState<string>('root');
  const [selectedFileId, setSelectedFileId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Dialog states
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  const [newFileOpen, setNewFileOpen] = useState(false);
  const [newFileName, setNewFileName] = useState('');
  const [newFileContent, setNewFileContent] = useState('');

  const [renameTarget, setRenameTarget] = useState<FsNode | null>(null);
  const [renameValue, setRenameValue] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<FsNode | null>(null);

  const [draftContent, setDraftContent] = useState<string>('');
  const [editingFileId, setEditingFileId] = useState<string | null>(null);

  const isSearching = searchQuery.trim().length > 0;
  const breadcrumbs = useMemo(
    () => getBreadcrumbs(nodes, currentFolderId),
    [nodes, currentFolderId],
  );

  const visibleEntries = useMemo(() => {
    if (isSearching) {
      return searchNodes(nodes, searchQuery);
    }
    return listDirectory(nodes, currentFolderId);
  }, [nodes, currentFolderId, isSearching, searchQuery]);

  const openedFile = useMemo(
    () => nodes.find((n) => n.id === selectedFileId && n.kind === 'file') ?? null,
    [nodes, selectedFileId],
  );

  const handleOpenNode = (node: FsNode) => {
    setErrorMsg(null);
    if (node.kind === 'folder') {
      setCurrentFolderId(node.id);
      setSearchQuery('');
      setSelectedFileId(null);
      setEditingFileId(null);
    } else {
      setSelectedFileId(node.id);
      setDraftContent(node.content ?? '');
      setEditingFileId(null);
    }
  };

  const handleCreateFolder = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createFolder(currentFolderId, newFolderName);
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Could not create folder.');
      return;
    }
    setErrorMsg(null);
    setNewFolderName('');
    setNewFolderOpen(false);
  };

  const handleCreateFile = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createFile(currentFolderId, newFileName, newFileContent);
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Could not create file.');
      return;
    }
    setErrorMsg(null);
    setNewFileName('');
    setNewFileContent('');
    setNewFileOpen(false);
  };

  const handleRenameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameTarget) return;
    const res = renameEntry(renameTarget.id, renameValue);
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Could not rename item.');
      return;
    }
    setErrorMsg(null);
    setRenameTarget(null);
    setRenameValue('');
  };

  const handleDeleteConfirm = () => {
    if (!deleteTarget) return;
    const res = deleteEntry(deleteTarget.id);
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Could not delete item.');
      setDeleteTarget(null);
      return;
    }
    if (selectedFileId === deleteTarget.id) {
      setSelectedFileId(null);
      setEditingFileId(null);
    }
    setErrorMsg(null);
    setDeleteTarget(null);
  };

  const handleSaveFile = () => {
    if (!openedFile) return;
    const res = saveFileContent(openedFile.id, draftContent);
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Failed to save file.');
      return;
    }
    setErrorMsg(null);
    setEditingFileId(null);
  };

  return (
    <div className={cn('flex flex-col h-full gap-3', compact ? 'text-xs' : 'text-sm')}>
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
        <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
          {onExit && (
            <button
              type="button"
              onClick={onExit}
              aria-label="Exit file manager"
              className="inline-flex items-center gap-1 rounded border border-border bg-secondary px-2 py-1 text-xs text-foreground hover:bg-accent cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back</span>
            </button>
          )}
          <nav aria-label="File path breadcrumbs" className="flex items-center gap-1 flex-wrap text-xs">
            {breadcrumbs.map((crumb, idx) => (
              <React.Fragment key={crumb.id}>
                {idx > 0 && <ChevronRight className="h-3 w-3 text-muted-foreground" />}
                <button
                  type="button"
                  onClick={() => {
                    setCurrentFolderId(crumb.id);
                    setSearchQuery('');
                    setSelectedFileId(null);
                  }}
                  className={cn(
                    'px-1.5 py-0.5 rounded hover:bg-secondary cursor-pointer font-mono',
                    idx === breadcrumbs.length - 1
                      ? 'text-emerald-400 font-medium'
                      : 'text-muted-foreground',
                  )}
                >
                  {crumb.id === 'root' ? '/' : crumb.name}
                </button>
              </React.Fragment>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              setErrorMsg(null);
              setNewFolderOpen(true);
            }}
          >
            <FolderPlus className="h-3.5 w-3.5" />
            <span>New Folder</span>
          </Button>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => {
              setErrorMsg(null);
              setNewFileOpen(true);
            }}
          >
            <FilePlus className="h-3.5 w-3.5" />
            <span>New File</span>
          </Button>
        </div>
      </div>

      {/* Search bar */}
      <div className="relative">
        <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search files and folders..."
          aria-label="Search virtual files"
          className="w-full rounded-md border border-border bg-background pl-8 pr-3 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-md border border-red-500/50 bg-red-950/30 px-3 py-2 text-xs text-red-300 flex items-center justify-between gap-2"
        >
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="text-red-200 underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main split: file list + file viewer */}
      <div className={cn('grid gap-3 flex-1 min-h-0', openedFile && !compact ? 'lg:grid-cols-12' : 'grid-cols-1')}>
        <div
          className={cn(
            'rounded-md border border-border bg-background/50 overflow-y-auto divide-y divide-border',
            openedFile && !compact ? 'lg:col-span-6' : '',
            compact ? 'max-h-56' : 'min-h-[240px] max-h-[340px]',
          )}
        >
          {visibleEntries.length > 0 ? (
            visibleEntries.map((node) => {
              const isSelected = selectedFileId === node.id;
              return (
                <div
                  key={node.id}
                  className={cn(
                    'px-3 py-2 flex items-center justify-between gap-2 transition-colors',
                    isSelected ? 'bg-secondary' : 'hover:bg-secondary/40',
                  )}
                >
                  <button
                    type="button"
                    onClick={() => handleOpenNode(node)}
                    className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                  >
                    <FileIcon node={node} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-xs text-foreground truncate">
                          {node.name}
                        </span>
                        {node.readOnly && <Lock className="h-3 w-3 text-muted-foreground shrink-0" />}
                      </div>
                      <div className="text-[11px] text-muted-foreground font-mono truncate">
                        {node.kind === 'folder'
                          ? 'Folder'
                          : `${node.fileType ?? 'text'} · ${formatBytes(node.sizeBytes)}`}
                        {isSearching ? ` · ${getNodePath(nodes, node.id)}` : ''}
                      </div>
                    </div>
                  </button>

                  {!node.readOnly && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        aria-label={`Rename ${node.name}`}
                        onClick={() => {
                          setErrorMsg(null);
                          setRenameTarget(node);
                          setRenameValue(node.name);
                        }}
                        className="p-1.5 rounded text-muted-foreground hover:bg-secondary hover:text-foreground cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${node.name}`}
                        onClick={() => {
                          setErrorMsg(null);
                          setDeleteTarget(node);
                        }}
                        className="p-1.5 rounded text-muted-foreground hover:bg-red-950/60 hover:text-red-300 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            <div className="px-4 py-10 text-center space-y-1">
              <div className="text-xs font-medium text-foreground">
                {isSearching ? 'No matching files or folders' : 'This folder is empty'}
              </div>
              <p className="text-[11px] text-muted-foreground">
                {isSearching
                  ? 'Try a different filename keyword.'
                  : 'Use New Folder or New File to create synthetic entries.'}
              </p>
            </div>
          )}
        </div>

        {openedFile && (
          <div
            className={cn(
              'rounded-md border border-border bg-background/70 p-3 flex flex-col gap-2.5',
              !compact ? 'lg:col-span-6' : '',
            )}
          >
            <div className="flex items-start justify-between gap-2 border-b border-border pb-2">
              <div className="min-w-0">
                <div className="font-mono text-xs font-semibold text-foreground truncate">
                  {openedFile.name}
                </div>
                <div className="font-mono text-[11px] text-muted-foreground">
                  {getNodePath(nodes, openedFile.id)} · {formatBytes(openedFile.sizeBytes)} ·{' '}
                  {openedFile.fileType ?? 'text'}
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {!openedFile.readOnly && (
                  editingFileId === openedFile.id ? (
                    <Button type="button" size="sm" onClick={handleSaveFile}>
                      <Save className="h-3.5 w-3.5" />
                      <span>Save</span>
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setDraftContent(openedFile.content ?? '');
                        setEditingFileId(openedFile.id);
                      }}
                    >
                      Edit
                    </Button>
                  )
                )}
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setSelectedFileId(null);
                    setEditingFileId(null);
                  }}
                >
                  Close
                </Button>
              </div>
            </div>

            {editingFileId === openedFile.id ? (
              <textarea
                value={draftContent}
                onChange={(e) => setDraftContent(e.target.value)}
                aria-label={`Edit ${openedFile.name}`}
                rows={compact ? 5 : 9}
                className="w-full rounded border border-border bg-card p-2.5 font-mono text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            ) : (
              <pre className="flex-1 overflow-auto rounded border border-border bg-card p-2.5 font-mono text-xs text-foreground whitespace-pre-wrap max-h-56">
                {openedFile.content || '(Empty file)'}
              </pre>
            )}
          </div>
        )}
      </div>

      {/* Create Folder Dialog */}
      <Dialog open={newFolderOpen} onOpenChange={setNewFolderOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Virtual Folder</DialogTitle>
            <DialogDescription>Add a new folder inside the current directory.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateFolder} className="space-y-4">
            <input
              type="text"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="e.g. captures"
              aria-label="Folder name"
              autoFocus
              className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm font-mono text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setNewFolderOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Create Folder</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Create File Dialog */}
      <Dialog open={newFileOpen} onOpenChange={setNewFileOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Text File</DialogTitle>
            <DialogDescription>
              Create a synthetic text, markdown, config, or log file in the current directory.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateFile} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="new-file-name" className="text-xs font-medium text-foreground">
                Filename
              </label>
              <input
                id="new-file-name"
                type="text"
                value={newFileName}
                onChange={(e) => setNewFileName(e.target.value)}
                placeholder="e.g. experiment_notes.txt"
                autoFocus
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm font-mono text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="new-file-content" className="text-xs font-medium text-foreground">
                Content
              </label>
              <textarea
                id="new-file-content"
                rows={5}
                value={newFileContent}
                onChange={(e) => setNewFileContent(e.target.value)}
                placeholder="Enter text content..."
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-mono text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setNewFileOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Create File</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Rename Dialog */}
      <Dialog open={Boolean(renameTarget)} onOpenChange={(open) => !open && setRenameTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename Entry</DialogTitle>
            <DialogDescription>Enter a new name for {renameTarget?.name}.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleRenameSubmit} className="space-y-4">
            <input
              type="text"
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              aria-label="New name"
              autoFocus
              className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm font-mono text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setRenameTarget(null)}>
                Cancel
              </Button>
              <Button type="submit">Save Name</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete {deleteTarget?.kind === 'folder' ? 'Folder' : 'File'}</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete &ldquo;{deleteTarget?.name}&rdquo;
              {deleteTarget?.kind === 'folder' ? ' and its contents' : ''}? This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" onClick={handleDeleteConfirm}>
              Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
