export const frames = {
  original: "Original",
  landscape: "Landscape",
  portrait: "Portrait",
  square: "Square",
} as const;

export type Framing = {
  frame: keyof typeof frames;
  x: number;
  y: number;
};

export type GalleryPhoto = Framing & { file: string };
export type PreviewPhoto = Framing & { src: string };

// The file field owns the photos. Section settings can only arrange and
// frame existing uploads, never add a file or point to an external URL.
export function arrangeGallery(files: string[], layout: GalleryPhoto[] = []) {
  const remaining = new Set(files);
  const photos = layout.filter(({ file }) => remaining.delete(file));
  for (const file of remaining) {
    photos.push({ file, frame: "original", x: 50, y: 50 });
  }
  return photos;
}

export function photoStyle({ frame, x, y }: Framing) {
  const ratios = {
    original: "auto",
    landscape: "3 / 2",
    portrait: "4 / 5",
    square: "1 / 1",
  };
  return { aspectRatio: ratios[frame], objectPosition: x + "% " + y + "%" };
}
