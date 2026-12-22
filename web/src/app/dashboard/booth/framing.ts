import type { FaceDetector, PoseLandmarker } from "@mediapipe/tasks-vision";

export const width = 960;
export const height = 1200;
export const automatic = { zoom: 1, x: 0, y: 0 };
export type Adjustment = typeof automatic;
export type Box = { x: number; y: number; w: number; h: number };
export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

export async function loadFaces() {
  const { FilesetResolver, FaceDetector } = await import("@mediapipe/tasks-vision");
  return FaceDetector.createFromOptions(await FilesetResolver.forVisionTasks("/cameo/wasm"), {
    baseOptions: { modelAssetPath: "/cameo/face.tflite" },
  });
}

export async function loadPose() {
  const { FilesetResolver, PoseLandmarker } = await import("@mediapipe/tasks-vision");
  return PoseLandmarker.createFromOptions(await FilesetResolver.forVisionTasks("/cameo/wasm"), {
    baseOptions: { modelAssetPath: "/cameo/pose.task" },
  });
}

export function facesIn(image: HTMLCanvasElement, detector: FaceDetector | null) {
  if (!detector) return [];
  return detector.detect(image).detections.flatMap(({ boundingBox: box }) => box ? [{
    x: box.originX, y: box.originY, w: box.width, h: box.height,
  }] : []);
}

export function guidance(faces: Box[], image: HTMLCanvasElement) {
  if (!faces.length) return "Look towards the camera";
  const left = Math.min(...faces.map(f => f.x));
  const right = Math.max(...faces.map(f => f.x + f.w));
  const centre = (left + right) / (2 * image.width);
  const size = Math.max(...faces.map(f => f.h)) / image.height;
  if (size > 0.35 || faces.some(f => f.y < image.height * 0.09)) return "Step back a little";
  if (centre < 0.41) return "Move right →";
  if (centre > 0.59) return "← Move left";
  if (size < 0.14 && faces.length === 1) return "Come a little closer";
  return "Hold your pose";
}

export function shouldersIn(photo: HTMLCanvasElement, model: PoseLandmarker | null) {
  const points = model?.detect(photo).landmarks[0];
  if (!points || points[11].visibility < 0.65 || points[12].visibility < 0.65) return;
  const left = points[11].x * photo.width;
  const right = points[12].x * photo.width;
  return { centre: (left + right) / 2, span: Math.abs(right - left) };
}

// Ignore sparse noise around the silhouette when finding its four edges.
export function bounds(bytes: Uint8Array, w: number, h: number, photo: HTMLCanvasElement): Box {
  const columns = new Uint32Array(w);
  const rows = new Uint32Array(h);
  for (let i = 0; i < bytes.length; i++) {
    if (bytes[i] < 128) continue;
    columns[i % w]++;
    rows[Math.floor(i / w)]++;
  }
  function range(counts: Uint32Array, threshold: number, length: number) {
    const start = counts.findIndex(n => n > threshold);
    let end = counts.length;
    while (end > 0 && counts[end - 1] <= threshold) end--;
    if (start < 0) throw new Error("Empty silhouette");
    return [start * length / counts.length, (end - start) * length / counts.length];
  }
  const [x, boxWidth] = range(columns, h * 0.015, photo.width);
  const [y, boxHeight] = range(rows, w * 0.015, photo.height);
  return { x, y, w: boxWidth, h: boxHeight };
}

export function placement(photo: HTMLCanvasElement, box: Box, faces: Box[],
  shoulders: ReturnType<typeof shouldersIn>, adjustment: Adjustment) {
  const face = faces.length === 1 ? faces[0] : undefined;
  const centre = box.x + box.w / 2;
  let anchor = centre;
  let scale = Math.min(height * 0.72 / box.h, width * 0.84 / box.w);
  if (shoulders && shoulders.span > 0 && faces.length <= 1) {
    anchor = (centre + shoulders.centre) / 2;
    scale = Math.min(scale, width * 0.56 / shoulders.span);
  }
  if (face) {
    anchor = (anchor + face.x + face.w / 2) / 2;
    scale = Math.min(scale, height * 0.21 / face.h);
  }
  scale *= adjustment.zoom;
  const safeLeft = width * 0.04 - box.x * scale;
  const safeRight = width * 0.96 - (box.x + box.w) * scale;
  const x = safeLeft <= safeRight
    ? clamp(width / 2 - anchor * scale, safeLeft, safeRight)
    : width / 2 - centre * scale;
  // Keep cropped torsos attached to the lower edge, even when zooming out.
  const bottom = box.y + box.h;
  const cropped = bottom >= photo.height * 0.98;
  const base = cropped ? height - photo.height * scale : height * 0.93 - bottom * scale;
  const y = base + (cropped ? Math.max(0, adjustment.y) : adjustment.y);
  return { x: x + adjustment.x, y, w: photo.width * scale, h: photo.height * scale };
}
