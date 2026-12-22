import { mandapam } from "./mandapam";
import { aisle } from "./aisle";
import {
  AmbientLight,
  BoxGeometry,
  DirectionalLight,
  Group,
  Mesh,
  MeshPhongMaterial,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  TextureLoader,
  TorusGeometry,
  WebGLRenderer,
} from "three";

// Reuse one WebGL context for the doors and the chapel procession.
export function gates(
  canvas: HTMLCanvasElement,
  theme: string,
  refresh: () => void,
) {
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!context) return;
  const renderer = new WebGLRenderer({
    canvas,
    context,
    alpha: true,
    antialias: true,
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  const scene = new Scene();
  const walk =
    theme === "church" ? aisle() : theme === "divine" ? mandapam() : undefined;
  const camera = new PerspectiveCamera(50, 1, 0.05, 20);
  const light = new DirectionalLight(0xffe2bd, 2);
  light.position.set(1, 2, 3);
  scene.add(light, new AmbientLight(0xffe3c8, 1.65));
  let ready = false;
  const wood = new TextureLoader().load(
    "/themes/" + (theme === "divine" ? "temple" : theme) + "-door.webp",
    () => {
      ready = true;
      refresh();
    },
  );
  wood.colorSpace = SRGBColorSpace;
  const oak = new MeshPhongMaterial({
    map: wood,
    shininess: 6,
    specular: 0x241909,
  });
  const brass = new MeshPhongMaterial({
    color: 0x94602b,
    specular: 0xf3c489,
    shininess: 38,
  });
  const slab = new BoxGeometry(1, 2, 0.045);
  const ring = new TorusGeometry(0.048, 0.006, 12, 40);
  const hinges = [-1, 1].map((side) => {
    const pivot = new Group();
    const leaf = new Group();
    pivot.add(leaf);
    const panel = new Mesh(slab, oak);
    panel.position.x = 0.5;
    const handle = new Mesh(ring, brass);
    handle.position.set(0.87, -0.032, 0.047);
    const mount = new Mesh(slab, brass);
    mount.scale.set(0.024, 0.014, 1);
    mount.position.set(0.87, 0.016, 0.033);
    leaf.add(panel, handle, mount);
    scene.add(pivot);
    return { pivot, leaf, handle, mount, side };
  });
  let width = 0,
    height = 0;
  return {
    draw(progress: number, w: number, h: number, travel = 0) {
      if (!ready || !w || !h || renderer.getContext().isContextLost())
        return false;
      if (w !== width || h !== height) {
        width = w;
        height = h;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        wood.repeat.set(
          Math.min(1, camera.aspect),
          Math.min(1, 1 / camera.aspect),
        );
        wood.offset.set(1 - wood.repeat.x, (1 - wood.repeat.y) / 2);
        hinges.forEach(({ pivot, leaf, handle, mount, side }) => {
          pivot.position.x = side * camera.aspect;
          leaf.scale.set(-side * camera.aspect, 1, 1);
          handle.scale.x = 1 / camera.aspect;
          mount.scale.x = 0.024 / camera.aspect;
        });
      }
      camera.position.z = 2.12 - progress * 0.84;
      hinges.forEach(({ pivot, side }) => {
        pivot.rotation.y = side * progress * 1.48;
      });
      if (walk && travel < 0.17) {
        walk.fly(travel, camera.aspect);
        renderer.render(walk.sky, walk.eye);
      } else if (walk && travel > 0.33) {
        walk.pose(travel, camera.aspect);
        renderer.render(walk.world, walk.eye);
        if (progress < 1) {
          renderer.autoClear = false;
          renderer.clearDepth();
          renderer.render(scene, camera);
          renderer.autoClear = true;
        }
      } else renderer.render(scene, camera);
      return true;
    },
    dispose() {
      walk?.dispose();
      slab.dispose();
      ring.dispose();
      oak.dispose();
      brass.dispose();
      wood.dispose();
      renderer.dispose();
    },
  };
}
