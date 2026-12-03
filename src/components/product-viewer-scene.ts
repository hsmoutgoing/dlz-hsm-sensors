// Only imported after the visitor opens the viewer. No render loop or automatic rotation.
import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { ProductView } from "@/lib/product-media";

export interface ViewerHandle { turn(direction: number): void; reset(): void; level(index: number): void; dispose(): void }

function release(root: T.Object3D) {
  const textures = new Set<T.Texture>();
  const materials = new Set<T.Material>();
  const geometries = new Set<T.BufferGeometry>();
  root.traverse((object) => {
    const mesh = object as T.Mesh;
    if (mesh.geometry) geometries.add(mesh.geometry);
    if (mesh.material) for (const m of [mesh.material].flat()) materials.add(m);
    if (object instanceof T.SkinnedMesh) object.skeleton.dispose();
  });
  for (const m of materials) {
    for (const value of Object.values(m)) if (value instanceof T.Texture) textures.add(value);
    m.dispose();
  }
  for (const tex of textures) { tex.dispose(); tex.source.data?.close?.(); }
  for (const g of geometries) g.dispose();
}

function reedSwitch(scene: T.Scene) {
  const steel = new T.MeshStandardMaterial({ color: 0xa6b9c6, roughness: .32, metalness: .48 });
  const dark = new T.MeshStandardMaterial({ color: 0x294358, roughness: .6 });
  const reed = new T.MeshStandardMaterial({ color: 0xd4871e });
  function cylinder(radius: number, height: number, y: number, material: T.Material, segments = 48) {
    const part = new T.Mesh(new T.CylinderGeometry(radius, radius, height, segments), material);
    part.position.y = y; scene.add(part); return part;
  }
  cylinder(.055, 2.7, -.12, steel); // Stainless guide rod and lower stop.
  cylinder(.14, .06, -1.48, dark);
  cylinder(.46, .09, 1.13, steel);
  cylinder(.16, .24, 1.29, steel, 6);
  cylinder(.3, .34, 1.54, dark);
  cylinder(.32, .065, 1.72, steel);
  cylinder(.077, .15, 0, reed); // Schematic location of the sealed reed, not an exposed contact.
  const marker = new T.Mesh(new T.TorusGeometry(.87, .015, 8, 80), reed);
  marker.rotation.x = Math.PI / 2; scene.add(marker);
  const float = cylinder(.25, .28, 0, steel);
  const band = cylinder(.26, .065, 0, dark);
  const water = cylinder(.86, 1, 0, new T.MeshBasicMaterial({ color: 0x379bc1, transparent: true, opacity: .22, depthWrite: false }));
  const surface = new T.Mesh(new T.TorusGeometry(.86, .011, 8, 80), new T.MeshBasicMaterial({ color: 0x12739b }));
  surface.rotation.x = Math.PI / 2; scene.add(surface);
  cylinder(.91, .05, -1.56, dark);
  return (index: number) => {
    const y = [-.84, 0, .72][index];
    float.position.y = band.position.y = surface.position.y = y;
    water.scale.y = y + 1.53; water.position.y = (y - 1.53) / 2;
    reed.color.setHex(index === 1 ? 0x00805b : 0xd4871e);
  };
}

export function mountViewer(host: HTMLElement, view: ProductView, status: (state: "ready" | "failed") => void): ViewerHandle {
  const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: "low-power" });
  const scene = new T.Scene();
  scene.background = new T.Color(0xedf4f6);
  const camera = new T.PerspectiveCamera(36, 1, .03, 100);
  const eye = new T.Vector3(3, 1.8, 5.4);
  camera.position.copy(eye);
  scene.add(new T.HemisphereLight(0xffffff, 0x8ea6b4, 2));
  const key = new T.DirectionalLight(0xffffff, 2.3); key.position.set(3, 5, 4); scene.add(key);
  host.appendChild(renderer.domElement);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = controls.enablePan = controls.enableZoom = false;
  controls.update(); controls.saveState();
  let closed = false;
  let lost = false;
  const abort = new AbortController();
  function draw() { if (!closed && !lost) renderer.render(scene, camera); }
  function resize() {
    if (!host.clientWidth || !host.clientHeight) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.setSize(host.clientWidth, host.clientHeight);
    camera.aspect = host.clientWidth / host.clientHeight;
    camera.zoom = Math.min(1, camera.aspect); camera.updateProjectionMatrix(); draw();
  }
  function contextLost(event: Event) { event.preventDefault(); lost = true; status("failed"); }
  renderer.domElement.addEventListener("webglcontextlost", contextLost);
  controls.addEventListener("change", draw);
  const observer = new ResizeObserver(resize); observer.observe(host);
  let changeLevel: ((i: number) => void) | undefined;
  if (view.kind === "reed-switch") {
    changeLevel = reedSwitch(scene); changeLevel(0); resize(); status("ready");
  } else {
    const src = view.src;
    async function load() {
      const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
      const response = await fetch(src, { signal: abort.signal });
      if (!response.ok) throw Error("Model unavailable");
      const { scene: model } = await new GLTFLoader().parseAsync(await response.arrayBuffer(), "");
      if (closed || lost) { release(model); return; }
      const bounds = new T.Box3().setFromObject(model);
      const size = bounds.getSize(new T.Vector3()).length();
      if (!Number.isFinite(size) || size <= 0) { release(model); throw Error("Empty model"); }
      const holder = new T.Group(); holder.add(model);
      holder.scale.setScalar(3.4 / size);
      holder.position.copy(bounds.getCenter(new T.Vector3())).multiplyScalar(-3.4 / size);
      scene.add(holder); resize(); status("ready");
    }
    void load().catch(() => { if (!closed) status("failed"); });
  }
  return {
    turn(direction) { camera.position.applyAxisAngle(new T.Vector3(0, 1, 0), direction * Math.PI / 6); controls.update(); },
    reset() { controls.reset(); resize(); },
    level(i) { changeLevel?.(i); draw(); },
    dispose() {
      closed = true; abort.abort(); observer.disconnect(); controls.dispose();
      renderer.domElement.removeEventListener("webglcontextlost", contextLost);
      release(scene); renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove();
    },
  };
}
