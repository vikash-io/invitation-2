// A fraction of the scroll distance from the closed seal to the first stop.
// No timeouts here. Reversing the scroll refolds every piece in order.
const folds = [
  ["ink", 0.02, 0.21],
  ["book", 0.29, 0.54],
  ["back", 0.34, 0.67],
  ["church", 0.42, 0.73],
  ["garden", 0.51, 0.79],
  ["light", 0.61, 0.84],
  ["doors", 0.73, 0.97],
  ["flight", 0.63, 1],
] as const;

export function poseChapel(cover: HTMLElement, progress: number) {
  for (const [name, from, to] of folds) {
    const p = Math.max(0, Math.min(1, (progress - from) / (to - from)));
    cover.style.setProperty("--fold-" + name, String(p * p * (3 - 2 * p)));
  }
}
