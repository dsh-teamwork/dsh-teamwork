/** Fit a path by omitting whole directory names, keeping the final directory first. */
export function fitWorkspacePath(path: string, fits: (text: string) => boolean): string {
  if (fits(path)) return path;
  const parts = Array.from(path.matchAll(/[^\\/]+/g));
  if (parts.length < 2) return path;
  const start = (i: number) => parts[i]!.index!;
  const end = (i: number) => start(i) + parts[i]![0].length;
  const shortened = (head: number, tail: number) => `${path.slice(0, start(head))}…${path.slice(end(tail - 1))}`;
  let head = 0;
  let tail = parts.length - 1;
  let shown = shortened(head, tail);
  if (!fits(shown)) return path.slice(start(tail));
  while (head + 1 < tail) {
    let added = false;
    const nextHead = shortened(head + 1, tail);
    if (fits(nextHead)) { head++; shown = nextHead; added = true; }
    if (head + 1 < tail) {
      const nextTail = shortened(head, tail - 1);
      if (fits(nextTail)) { tail--; shown = nextTail; added = true; }
    }
    if (!added) break;
  }
  return shown;
}
