export function entrance(
  element: HTMLDialogElement,
  autoOpen: boolean,
  initials: string[],
): { present: () => void; dispose: () => void };
