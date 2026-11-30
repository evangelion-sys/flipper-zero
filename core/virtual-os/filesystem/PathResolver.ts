/**
 * Pure POSIX-style path resolution utilities (no host filesystem APIs).
 */

export function resolvePosixPath(cwd: string, target: string): string {
  const trimmed = target.trim();
  const base = !trimmed || trimmed === '~'
    ? '/home/user'
    : trimmed.startsWith('~/')
      ? `/home/user/${trimmed.slice(2)}`
      : trimmed.startsWith('/')
        ? trimmed
        : `${cwd === '/' ? '' : cwd}/${trimmed}`;

  const rawSegments = base.split('/').filter(Boolean);
  const stack: string[] = [];

  for (const seg of rawSegments) {
    if (seg === '.') continue;
    if (seg === '..') {
      stack.pop();
      continue;
    }
    stack.push(seg);
  }

  return `/${stack.join('/')}`;
}

export function splitParentAndName(posixPath: string): { parent: string; name: string } {
  const normalized = resolvePosixPath('/', posixPath);
  if (normalized === '/') {
    return { parent: '/', name: '' };
  }
  const idx = normalized.lastIndexOf('/');
  const parent = idx <= 0 ? '/' : normalized.slice(0, idx);
  const name = normalized.slice(idx + 1);
  return { parent, name };
}

export function joinPosixPath(parent: string, child: string): string {
  const p = resolvePosixPath('/', parent);
  if (p === '/') return `/${child}`;
  return `${p}/${child}`;
}
