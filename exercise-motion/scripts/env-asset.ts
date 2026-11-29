#!/usr/bin/env bun
/**
 * Bakes the viewer's environment lighting into `viewer/assets/environment.bin` for the app, which has no three.js to
 * make it: the prefiltered `RoomEnvironment` cube every stage is lit by, read back from three's own `PMREMGenerator`
 * in headless Chrome, and three's DFG table. The output is committed; rerun after upgrading three or changing
 * `STAGE_LIGHTS.environmentSigma`.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { deflateRawSync } from "node:zlib";
import { DataUtils } from "three";
// @ts-expect-error three ships this table without types and does not export it from its index.
import { getDFGLUT as untypedDFGLUT } from "three/src/renderers/shaders/DFGLUTData.js";
import { MOTION_ROOT } from "./catalog-io";

const getDFGLUT = untypedDFGLUT as () => { image: { width: number; data: Uint16Array } };
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
/**
 * The sharpest level is left out. `roughnessToMip` reaches it only below a roughness of 0.11 and no material here is
 * under 0.2, so it would be three quarters of the file for nothing.
 */
const FIRST_MIP = 1;

const page = /* ts */ `
import { FloatType, Mesh, OrthographicCamera, PlaneGeometry, PMREMGenerator, RGBAFormat, Scene, ShaderMaterial, WebGLRenderer, WebGLRenderTarget } from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { STAGE_LIGHTS } from "${join(MOTION_ROOT, "viewer/look.ts")}";

const renderer = new WebGLRenderer({ canvas: document.createElement("canvas") });
const pmrem = new PMREMGenerator(renderer);
const target = pmrem.fromScene(new RoomEnvironment(), STAGE_LIGHTS.environmentSigma);
const env = target.texture;
const size = target.width;
const maxLod = env.mipmaps.length - 1;
// Each texel's direction the way Metal addresses a cube face: +X, -X, +Y, -Y, +Z, -Z, row 0 at the top.
const material = new ShaderMaterial({
  uniforms: { env: { value: env }, face: { value: 0 }, lod: { value: 0 }, size: { value: 1 } },
  vertexShader: "void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }",
  fragmentShader: \`
    uniform samplerCube env; uniform int face; uniform float lod; uniform float size;
    void main() {
      vec2 st = gl_FragCoord.xy / size * 2.0 - 1.0;
      float u = st.x; float v = st.y;
      vec3 dir = face == 0 ? vec3(1.0, -v, -u) : face == 1 ? vec3(-1.0, -v, u) : face == 2 ? vec3(u, 1.0, v)
        : face == 3 ? vec3(u, -1.0, -v) : face == 4 ? vec3(u, -v, 1.0) : vec3(-u, -v, -1.0);
      gl_FragColor = textureLod(env, normalize(dir), lod);
    }\`,
});
const scene = new Scene();
scene.add(new Mesh(new PlaneGeometry(2, 2), material));
const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
const levels = [];
for (let lod = ${FIRST_MIP}; lod <= maxLod; lod++) {
  const n = size >> lod;
  const out = new WebGLRenderTarget(n, n, { type: FloatType, format: RGBAFormat, depthBuffer: false });
  for (let face = 0; face < 6; face++) {
    material.uniforms.face.value = face;
    material.uniforms.lod.value = lod;
    material.uniforms.size.value = n;
    renderer.setRenderTarget(out);
    renderer.render(scene, camera);
    const pixels = new Float32Array(n * n * 4);
    renderer.readRenderTargetPixels(out, 0, 0, n, n, pixels);
    levels.push(Array.from(pixels));
  }
}
window.__ENV__ = JSON.stringify({ size, maxLod, levels });
`;

// Inside the repo, so the page resolves three from its node_modules.
const dir = join(MOTION_ROOT, ".cache", `env-asset-${process.pid}`);
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, "page.ts"), page);
const bundle = await Bun.build({ entrypoints: [join(dir, "page.ts")], target: "browser", minify: true });
if (!bundle.success) throw new AggregateError(bundle.logs, "The bake page failed to bundle");
const script = (await bundle.outputs[0].text()).replaceAll("</script", "<\\/script");
const server = Bun.serve({
  port: 0,
  fetch: () => new Response(`<!doctype html><script type="module">${script}</script>`, { headers: { "content-type": "text/html" } }),
});

const debugPort = 24222 + Math.floor(Math.random() * 5000);
const chrome = Bun.spawn(
  [CHROME, "--headless=new", "--no-first-run", "--use-angle=metal", `--remote-debugging-port=${debugPort}`, `--user-data-dir=${join(dir, "chrome")}`, `http://localhost:${server.port}/`],
  { stdout: "ignore", stderr: "ignore" },
);
try {
  let baked: { size: number; maxLod: number; levels: number[][] } | null = null;
  for (let attempt = 0; attempt < 300 && !baked; attempt++) {
    await Bun.sleep(200);
    try {
      const targets = (await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json()) as { type: string; webSocketDebuggerUrl?: string }[];
      const ws = targets.find((t) => t.type === "page")?.webSocketDebuggerUrl;
      if (!ws) continue;
      const socket = new WebSocket(ws);
      await new Promise((resolve, reject) => {
        socket.addEventListener("open", resolve, { once: true });
        socket.addEventListener("error", reject, { once: true });
      });
      const value = await new Promise<string | undefined>((resolve) => {
        socket.addEventListener("message", (event) => resolve(JSON.parse(String(event.data)).result?.result?.value), { once: true });
        socket.send(JSON.stringify({ id: 1, method: "Runtime.evaluate", params: { expression: "window.__ENV__", returnByValue: true } }));
      });
      socket.close();
      if (value) baked = JSON.parse(value);
    } catch {}
  }
  if (!baked) throw new Error("Headless Chrome never finished the environment bake");

  const half = (values: ArrayLike<number>) => Uint16Array.from(values, (v) => DataUtils.toHalfFloat(Math.min(v, 65000)));
  const cube = half(baked.levels.flat());
  const dfg = getDFGLUT().image;
  const header = new TextEncoder().encode(
    JSON.stringify({
      format: 1,
      /** The face size of the first level stored, and the level `roughnessToMip` calls 0. */
      size: baked.size >> FIRST_MIP,
      levels: baked.maxLod - FIRST_MIP + 1,
      firstMip: FIRST_MIP,
      maxLod: baked.maxLod,
      cube: { offset: 0 },
      dfg: { offset: cube.byteLength, size: dfg.width },
    }),
  );
  const headerLength = header.byteLength + ((4 - (header.byteLength % 4)) % 4);
  const raw = new Uint8Array(4 + headerLength + cube.byteLength + dfg.data.byteLength);
  new DataView(raw.buffer).setUint32(0, headerLength, true);
  raw.set(header, 4);
  raw.fill(0x20, 4 + header.byteLength, 4 + headerLength);
  raw.set(new Uint8Array(cube.buffer), 4 + headerLength);
  raw.set(new Uint8Array(dfg.data.buffer), 4 + headerLength + cube.byteLength);
  const out = join(MOTION_ROOT, "viewer/assets/environment.bin");
  const packed = deflateRawSync(raw, { level: 9 });
  writeFileSync(out, packed);
  console.log(`${out}: ${baked.size >> FIRST_MIP}px, ${baked.maxLod - FIRST_MIP + 1} levels, ${(packed.byteLength / 1024).toFixed(0)} KB`);
} finally {
  chrome.kill();
  server.stop(true);
  await chrome.exited;
  await Bun.$`rm -rf ${dir}`.quiet();
}
