import type { ShellTranscriptEntry } from '@/core/virtual-os/core/types';
import { resolvePosixPath } from '@/core/virtual-os/filesystem/PathResolver';
import { parseShellCommand } from '@/core/virtual-os/terminal/CommandParser';
import {
  COMMAND_DEFINITIONS,
  listCommandNames,
} from '@/core/virtual-os/terminal/CommandRegistry';
import type { VirtualOSKernel } from '@/core/virtual-os/core/VirtualOSKernel';

const MAX_TRANSCRIPT = 150;
const MAX_HISTORY = 100;

export class VirtualShell {
  private transcript: ShellTranscriptEntry[] = [];
  private history: string[] = [];
  private seq = 0;

  constructor() {
    this.reset();
  }

  public reset(): void {
    this.seq = 0;
    this.history = [];
    this.transcript = [
      {
        id: 'shell-welcome',
        prompt: 'system',
        command: 'motd',
        output:
          'Flipper One Virtual Terminal (Browser-Isolated Educational Interpreter).\nType `help` for allowlisted commands or `ls /mnt/flipper-vfs` to browse Phase 2 storage.',
        exitCode: 0,
        timestampMs: Date.now(),
      },
    ];
  }

  public getTranscript(): ShellTranscriptEntry[] {
    return [...this.transcript];
  }

  public getCommandHistory(): string[] {
    return [...this.history];
  }

  public autocomplete(prefix: string, kernel: VirtualOSKernel): string[] {
    const clean = prefix.trimStart();
    if (!clean.includes(' ')) {
      return listCommandNames().filter((c) => c.startsWith(clean));
    }
    const lastSpace = clean.lastIndexOf(' ');
    const pathPrefix = clean.slice(lastSpace + 1);
    const resolvedDir = pathPrefix.includes('/')
      ? resolvePosixPath(kernel.getCwd(), pathPrefix.slice(0, pathPrefix.lastIndexOf('/') + 1) || '/')
      : kernel.getCwd();
    const leafPart = pathPrefix.includes('/')
      ? pathPrefix.slice(pathPrefix.lastIndexOf('/') + 1)
      : pathPrefix;

    const dirRes = kernel.fs.listDirectory(resolvedDir, kernel.getActiveUser());
    if (!dirRes.ok || !dirRes.data) return [];
    const baseCmd = clean.slice(0, lastSpace + 1);
    const dirPart = pathPrefix.includes('/') ? pathPrefix.slice(0, pathPrefix.lastIndexOf('/') + 1) : '';
    return dirRes.data
      .filter((e) => e.name.startsWith(leafPart))
      .map((e) => `${baseCmd}${dirPart}${e.name}${e.kind === 'dir' ? '/' : ''}`);
  }

  public execute(rawCommand: string, kernel: VirtualOSKernel): ShellTranscriptEntry {
    const prompt = `${kernel.getActiveUser()}@${kernel.getSettings().hostname}:${kernel.getCwd()}$`;
    const trimmed = rawCommand.trim();
    if (trimmed) {
      this.history = [trimmed, ...this.history.filter((h) => h !== trimmed)].slice(0, MAX_HISTORY);
    }

    const parsed = parseShellCommand(rawCommand);
    this.seq += 1;

    if (!parsed.ok) {
      const entry: ShellTranscriptEntry = {
        id: `sh-${this.seq}`,
        prompt,
        command: trimmed,
        output: parsed.error || 'Command rejected.',
        exitCode: 2,
        timestampMs: Date.now(),
      };
      this.appendTranscript(entry);
      return entry;
    }

    const def = COMMAND_DEFINITIONS.find((c) => c.name === parsed.command);
    if (!def) {
      const entry: ShellTranscriptEntry = {
        id: `sh-${this.seq}`,
        prompt,
        command: trimmed,
        output: `sh: '${parsed.command}' is not in the allowlisted educational command set. Run 'help'.`,
        exitCode: 127,
        timestampMs: Date.now(),
      };
      this.appendTranscript(entry);
      return entry;
    }

    const result = def.run(kernel, parsed.args);
    if (result.clearTranscript) {
      this.transcript = [];
      return {
        id: `sh-${this.seq}`,
        prompt,
        command: trimmed,
        output: '',
        exitCode: 0,
        timestampMs: Date.now(),
      };
    }

    let finalOutput = result.output;
    let finalExit = result.exitCode;

    if (parsed.redirect && finalExit === 0) {
      const target = resolvePosixPath(kernel.getCwd(), parsed.redirect.targetPath);
      const writeRes = kernel.fs.writeFile(
        target,
        `${result.output}\n`,
        kernel.getActiveUser(),
        parsed.redirect.mode === 'append',
      );
      if (writeRes.ok) {
        kernel.notifyFileChange(target, 'updated');
        finalOutput = `Wrote output to ${target}`;
      } else {
        finalOutput = writeRes.error ?? 'Redirection failed';
        finalExit = 1;
      }
    }

    const entry: ShellTranscriptEntry = {
      id: `sh-${this.seq}`,
      prompt,
      command: trimmed,
      output: finalOutput,
      exitCode: finalExit,
      timestampMs: Date.now(),
    };
    this.appendTranscript(entry);
    return entry;
  }

  private appendTranscript(entry: ShellTranscriptEntry): void {
    this.transcript = [...this.transcript, entry].slice(-MAX_TRANSCRIPT);
  }
}
