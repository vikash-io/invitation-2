import type { ImageSegmenter } from "@mediapipe/tasks-vision";

import { bounds, height, placement, width, type Adjustment, type Box, type shouldersIn } from "./framing";

export function capture(video: HTMLVideoElement, maxSize = 1920) {
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, maxSize / Math.max(video.videoWidth, video.videoHeight));
  canvas.width = Math.round(video.videoWidth * scale);
  canvas.height = Math.round(video.videoHeight * scale);
  const context = canvas.getContext("2d")!;
  context.translate(canvas.width, 0);
  context.scale(-1, 1);
  context.drawImage(video, 0, 0, canvas.width, canvas.height);
  return canvas;
}

export async function loadModel() {
  const { FilesetResolver, ImageSegmenter } = await import("@mediapipe/tasks-vision");
  const files = await FilesetResolver.forVisionTasks("/cameo/wasm");
  return ImageSegmenter.createFromOptions(files, {
    baseOptions: { modelAssetPath: "/cameo/selfie.tflite" },
    runningMode: "IMAGE",
    outputConfidenceMasks: true,
  });
}

const vertex = `#version 300 es
out vec2 uv;
void main() {
  vec2 point = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  uv = vec2(point.x, 1.0 - point.y);
  gl_Position = vec4(point * 2.0 - 1.0, 0.0, 1.0);
}`;

const fragment = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 pixel;
uniform sampler2D guest;
uniform sampler2D backdrop;
uniform sampler2D mask;
uniform vec4 photoRect;
float coverage(vec2 p) {
  p = (p - photoRect.xy) / photoRect.zw;
  if (any(lessThan(p, vec2(0.0))) || any(greaterThan(p, vec2(1.0)))) return 0.0;
  return smoothstep(0.18, 0.82, texture(mask, p).r);
}
void main() {
  float alpha = coverage(uv);
  vec3 scene = texture(backdrop, uv).rgb;
  vec3 face = texture(guest, (uv - photoRect.xy) / photoRect.zw).rgb;
  float shadow = 0.0;
  for (int i = -2; i <= 2; i++) {
    for (int j = -2; j <= 2; j++) {
      shadow += coverage(uv - vec2(0.016, 0.012) + vec2(i,j) * 0.006);
    }
  }
  scene *= 1.0 - shadow * 0.006;
  float rim = max(0.0, alpha - coverage(uv - vec2(0.006, 0.003)));
  face *= mix(vec3(1.07,1.02,0.96), vec3(0.96,0.98,1.02), uv.x);
  face += rim * vec3(0.29,0.18,0.07);
  face = mix(face, scene, 0.13 * (1.0 - alpha));
  pixel = vec4(mix(scene, face, alpha), 1.0);
}`;

export function palace(photo: HTMLCanvasElement, art: HTMLImageElement, model: ImageSegmenter,
  faces: Box[], shoulders: ReturnType<typeof shouldersIn>) {
  const result = model.segment(photo);
  try {
    const mask = result.confidenceMasks?.[0];
    if (!mask) throw new Error("Missing mask");
    const values = mask.getAsFloat32Array();
    let foreground = 0;
    const bytes = new Uint8Array(values.length);
    for (let i = 0; i < values.length; i++) {
      if (values[i] > 0.5) foreground++;
      bytes[i] = Math.round(values[i] * 255);
    }
    if (foreground < values.length * 0.04 || foreground > values.length * 0.96) {
      throw new Error("Unclear silhouette");
    }
    const box = bounds(bytes, mask.width, mask.height, photo);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const gl = canvas.getContext("webgl2");
    if (!gl) throw new Error("WebGL unavailable");
    try {
      const program = gl.createProgram()!;
      for (const [kind, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
        const shader = gl.createShader(kind)!;
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
      }
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error("Shader unavailable");
      gl.useProgram(program);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      for (const [unit, name] of ["guest", "backdrop", "mask"].entries()) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        if (name === "mask") {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, mask.width, mask.height, 0, gl.RED, gl.UNSIGNED_BYTE, bytes);
        } else {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, unit === 0 ? photo : art);
        }
        gl.uniform1i(gl.getUniformLocation(program, name), unit);
      }
      const rect = gl.getUniformLocation(program, "photoRect");
      return {
        draw(context: CanvasRenderingContext2D, adjustment: Adjustment) {
          const { x, y, w, h } = placement(photo, box, faces, shoulders, adjustment);
          gl.uniform4f(rect, x / width, y / height, w / width, h / height);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          if (gl.getError() || gl.isContextLost()) throw new Error("Render failed");
          context.drawImage(canvas, 0, 0);
        },
        close() { gl.getExtension("WEBGL_lose_context")?.loseContext(); },
      };
    } catch (error) {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      throw error;
    }
  } finally {
    result.close();
  }
}

export function frame(context: CanvasRenderingContext2D, photo: HTMLCanvasElement,
  faces: Box[], adjustment: Adjustment) {
  context.fillStyle = "#fff6e6";
  context.fillRect(0, 0, width, height);
  const focus = faces.length
    ? (Math.min(...faces.map(f => f.x)) + Math.max(...faces.map(f => f.x + f.w))) / 2
    : photo.width / 2;
  const scale = Math.min(850 / photo.width, 960 / photo.height) * adjustment.zoom;
  const w = photo.width * scale;
  const h = photo.height * scale;
  const margin = Math.abs(w - 850) / 2;
  const offset = Math.max(-margin, Math.min(margin, (photo.width / 2 - focus) * scale));
  context.save();
  context.beginPath();
  context.rect(55, 155, 850, 960);
  context.clip();
  context.drawImage(photo, (width - w) / 2 + offset + adjustment.x, 635 - h / 2 + adjustment.y, w, h);
  context.restore();
  context.strokeStyle = context.fillStyle = "#512237";
  context.lineWidth = 3;
  context.strokeRect(22, 22, 916, 1156);
  context.textAlign = "center";
  context.font = "italic 76px Georgia, serif";
  context.fillText("The Wedding Edition", 480, 114);
}
