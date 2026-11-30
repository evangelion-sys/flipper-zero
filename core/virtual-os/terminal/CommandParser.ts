export interface ParsedShellCommand {
  ok: boolean;
  command: string;
  args: string[];
  redirect?: {
    mode: 'overwrite' | 'append';
    targetPath: string;
  };
  error?: string;
}

const DISALLOWED_PATTERNS: Array<{ regex: RegExp; label: string }> = [
  { regex: /;/, label: 'command chaining (;)' },
  { regex: /&&|\|\|/, label: 'logical chaining (&& / ||)' },
  { regex: /\|/, label: 'shell pipelines (|)' },
  { regex: /`|\$\(/, label: 'command substitution (` / $()' },
  { regex: /</, label: 'input redirection (<)' },
];

function tokenizeArgs(segment: string): { ok: boolean; tokens: string[]; error?: string } {
  const tokens: string[] = [];
  let current = '';
  let quote: '"' | "'" | null = null;

  for (let i = 0; i < segment.length; i += 1) {
    const ch = segment[i];
    if (quote) {
      if (ch === quote) {
        quote = null;
      } else {
        current += ch;
      }
      continue;
    }

    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }

    if (/\s/.test(ch)) {
      if (current.length > 0) {
        tokens.push(current);
        current = '';
      }
      continue;
    }

    current += ch;
  }

  if (quote) {
    return { ok: false, tokens: [], error: 'Syntax error: unterminated quote.' };
  }
  if (current.length > 0) {
    tokens.push(current);
  }
  return { ok: true, tokens };
}

export function parseShellCommand(rawInput: string): ParsedShellCommand {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { ok: false, command: '', args: [], error: '' };
  }
  if (trimmed.length > 512) {
    return {
      ok: false,
      command: '',
      args: [],
      error: 'Command exceeds 512-character virtual buffer limit.',
    };
  }

  for (const rule of DISALLOWED_PATTERNS) {
    if (rule.regex.test(trimmed)) {
      return {
        ok: false,
        command: '',
        args: [],
        error: `Blocked metacharacter: ${rule.label} is disabled in this controlled educational shell.`,
      };
    }
  }

  let commandPart = trimmed;
  let redirect: ParsedShellCommand['redirect'] = undefined;

  const appendIdx = trimmed.indexOf('>>');
  const overwriteIdx = appendIdx === -1 ? trimmed.indexOf('>') : -1;

  if (appendIdx !== -1) {
    commandPart = trimmed.slice(0, appendIdx).trim();
    const targetPath = trimmed.slice(appendIdx + 2).trim();
    if (!targetPath) {
      return { ok: false, command: '', args: [], error: 'Syntax error: missing redirection target path.' };
    }
    redirect = { mode: 'append', targetPath };
  } else if (overwriteIdx !== -1) {
    commandPart = trimmed.slice(0, overwriteIdx).trim();
    const targetPath = trimmed.slice(overwriteIdx + 1).trim();
    if (!targetPath) {
      return { ok: false, command: '', args: [], error: 'Syntax error: missing redirection target path.' };
    }
    redirect = { mode: 'overwrite', targetPath };
  }

  const tokRes = tokenizeArgs(commandPart);
  if (!tokRes.ok || tokRes.tokens.length === 0) {
    return {
      ok: false,
      command: '',
      args: [],
      error: tokRes.error ?? 'Empty command.',
    };
  }

  return {
    ok: true,
    command: tokRes.tokens[0],
    args: tokRes.tokens.slice(1),
    redirect,
  };
}
