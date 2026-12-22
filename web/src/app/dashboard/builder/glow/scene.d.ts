export function mount(
  canvas: HTMLCanvasElement,
  ready: () => void,
): {
  action: (
    kind:
      | "pause"
      | "music"
      | "petals"
      | "lanterns"
      | "night"
      | "left"
      | "right"
      | "reset",
  ) => void;
  dispose: () => void;
};
