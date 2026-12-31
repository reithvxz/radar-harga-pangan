import R from "@dimforge/rapier3d-compat";
import {
  BoxGeometry, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, DirectionalLight, InstancedMesh, LatheGeometry, Matrix4, Mesh, MeshPhysicalMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Quaternion,
  Scene, ShadowMaterial, SphereGeometry, TubeGeometry, Vector2, Vector3, WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

type Shape = { geo: BufferGeometry; body: () => R.ColliderDesc; colors: string[]; rough: number; space: number };

function paint(g: BufferGeometry, color: string | ((x: number, y: number, z: number) => string)) {
  const q = g.index ? g.toNonIndexed() : g;
  const p = q.attributes.position;
  const a = new Float32Array(p.count * 3);
  const c = new Color();
  for (let i = 0; i < p.count; i++) c.set(typeof color === "string" ? color : color(p.getX(i), p.getY(i), p.getZ(i))).toArray(a, i * 3);
  q.setAttribute("color", new BufferAttribute(a, 3));
  return q;
}
function tube(points: number[][], radius: (t: number) => number, along: number, around: number) {
  const c = new CatmullRomCurve3(points.map((q) => new Vector3(q[0], q[1], q[2])));
  const g = new TubeGeometry(c, along, 1, around);
  const a = g.attributes.position;
  for (let i = 0; i <= along; i++) {
    const o = c.getPointAt(i / along);
    for (let j = 0; j <= around; j++) {
      const n = i * (around + 1) + j;
      const k = radius(i / along);
      a.setXYZ(n, o.x + (a.getX(n) - o.x) * k, o.y + (a.getY(n) - o.y) * k, o.z + (a.getZ(n) - o.z) * k);
    }
  }
  g.computeVertexNormals();
  return g;
}
/** A turned shape through these points, smoothed so that no edges show. */
const lathe = (pts: number[][], n = 18) =>
  new LatheGeometry(new CatmullRomCurve3(pts.map(([r, y]) => new Vector3(r, y, 0))).getPoints(pts.length * 2).map((q) => new Vector2(Math.max(0.001, q.x), q.y)), n);
const W = "#ffffff";

const SHAPES: Record<string, () => Shape> = {
  cabai: () => ({
    geo: mergeGeometries([
      paint(tube([[-0.36, 0, 0], [-0.1, 0.03, 0], [0.18, 0.02, 0.03], [0.46, -0.08, 0]], (t) => 0.1 * Math.min(1, t * 6 + 0.4) * (1 - t) ** 0.5 + 0.004, 18, 9), W),
      paint(tube([[-0.35, 0, 0], [-0.44, 0.015, 0], [-0.52, 0.05, 0], [-0.58, 0.12, 0]], (t) => (t < 0.1 ? 0.07 : 0.022), 7, 6), "#4f9a1e"),
    ]),
    body: () => R.ColliderDesc.capsule(0.27, 0.09).setRotation(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), Math.PI / 2)),
    colors: ["#c40500", "#a80300", "#d61000", "#b30400"], rough: 0.28, space: 0.3,
  }),
  "bawang-merah": () => ({
    geo: paint(lathe([[0.001, -0.2], [0.07, -0.19], [0.17, -0.1], [0.19, 0], [0.15, 0.11], [0.05, 0.22], [0.02, 0.34], [0.001, 0.35]]), (_, y) => (y > 0.2 ? "#d9a06a" : W)),
    body: () => R.ColliderDesc.capsule(0.06, 0.18), colors: ["#a01c56", "#8c1550", "#b52a5c"], rough: 0.35, space: 0.36,
  }),
  "bawang-putih": () => {
    const g = lathe([[0.001, -0.2], [0.12, -0.21], [0.3, -0.1], [0.32, 0.02], [0.2, 0.17], [0.06, 0.27], [0.05, 0.42], [0.001, 0.43]], 36);
    const a = g.attributes.position;
    for (let i = 0; i < a.count; i++) {
      const k = 1 + 0.07 * Math.abs(Math.cos(Math.atan2(a.getZ(i), a.getX(i)) * 4)) * (a.getY(i) < 0.2 ? 1 : 0);
      a.setX(i, a.getX(i) * k);
      a.setZ(i, a.getZ(i) * k);
    }
    g.computeVertexNormals();
    return { geo: paint(g, W), body: () => R.ColliderDesc.capsule(0.05, 0.27), colors: ["#ded2c4", "#d8c4c0", "#e3dacc"], rough: 0.5, space: 0.6 };
  },
  beras: () => ({ geo: paint(lathe([[0.001, -0.33], [0.05, -0.29], [0.1, -0.14], [0.115, 0.02], [0.09, 0.18], [0.035, 0.31], [0.001, 0.33]], 10).scale(1, 1, 0.8), W), body: () => R.ColliderDesc.capsule(0.2, 0.09), colors: ["#ddd8c8", "#d2ccb9", "#e4e0d3"], rough: 0.32, space: 0.36 }),
  telur: () => ({
    geo: paint(lathe([[0.001, -0.3], [0.1, -0.28], [0.2, -0.2], [0.255, -0.06], [0.24, 0.08], [0.18, 0.23], [0.09, 0.34], [0.001, 0.37]], 24), W),
    body: () => R.ColliderDesc.capsule(0.08, 0.245), colors: ["#d99a68", "#e2a878", "#cf8c5b"], rough: 0.5, space: 0.56,
  }),
  ayam: () => ({
    geo: mergeGeometries([
      paint(lathe([[0.001, -0.42], [0.18, -0.38], [0.29, -0.2], [0.27, 0], [0.15, 0.22], [0.075, 0.36], [0.001, 0.37]], 20), W),
      paint(lathe([[0.05, 0.3], [0.05, 0.56], [0.1, 0.6], [0.09, 0.68], [0.001, 0.69]], 12), "#fff6ec"),
    ]),
    body: () => R.ColliderDesc.capsule(0.28, 0.22), colors: ["#f3b49a", "#eda68b", "#f7c0a8"], rough: 0.38, space: 0.8,
  }),
  sapi: () => {
    // A thick slice with a rim of fat.
    const g = new SphereGeometry(1, 30, 16);
    const a = g.attributes.position;
    for (let i = 0; i < a.count; i++) {
      const t = Math.atan2(a.getZ(i), a.getX(i));
      const k = 1 + 0.13 * Math.sin(t * 2 + 0.6) + 0.06 * Math.sin(t * 3);
      const y = a.getY(i);
      const flat = Math.sqrt(Math.max(0, 1 - y * y)) ** 0.35 / (Math.sqrt(Math.max(0, 1 - y * y)) || 1);
      a.setXYZ(i, a.getX(i) * flat * 0.44 * k, Math.sign(y) * Math.min(1, Math.abs(y) * 1.25) * 0.11, a.getZ(i) * flat * 0.32 * k);
    }
    g.computeVertexNormals();
    return {
      geo: paint(g, (x, _, z) => {
        const d = Math.hypot(x / 0.44, z / 0.32);
        return d > 0.92 && z > -0.12 ? "#f3cfc0" : Math.abs(Math.sin(x * 11 + Math.sin(z * 14) * 1.3)) < 0.1 && d > 0.25 ? "#e58f86" : W;
      }),
      body: () => R.ColliderDesc.cuboid(0.38, 0.11, 0.27), colors: ["#a3141f", "#93101a", "#b01d28"], rough: 0.4, space: 0.5,
    };
  },
  minyak: () => ({ geo: paint(new SphereGeometry(0.23, 20, 14), W), body: () => R.ColliderDesc.ball(0.23), colors: ["#ffb300", "#ffc21a", "#ffa800"], rough: 0.05, space: 0.46 }),
  gula: () => ({ geo: paint(new BoxGeometry(0.32, 0.32, 0.32), W), body: () => R.ColliderDesc.cuboid(0.16, 0.16, 0.16), colors: ["#dfe1ea", "#d3d6e4", "#e7e8ee"], rough: 0.7, space: 0.36 }),
};

const MAX = 420;
type One = { b: R.RigidBody; s: number };

export class PileScene {
  private r: WebGLRenderer;
  private s = new Scene();
  private cam = new PerspectiveCamera(24, 1, 0.1, 120);
  private world: R.World;
  private mesh: InstancedMesh | null = null;
  private shape: Shape | null = null;
  private id = "";
  private want = [0, 0];
  private piles: One[][] = [[], []];
  private raf = 0;
  private last = 0;
  private debt = 0;
  private rest = 0;
  private seed = 5;
  private calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  private ro: ResizeObserver;
  private spots = [new Vector3(), new Vector3()];
  private walls: R.Collider[] = [];
  private tall = false;

  static async make(el: HTMLCanvasElement) {
    await R.init();
    return new PileScene(el);
  }
  private constructor(private el: HTMLCanvasElement) {
    const r = (this.r = new WebGLRenderer({ canvas: el, antialias: true, alpha: true, powerPreference: "high-performance" }));
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    r.shadowMap.enabled = true;
    r.shadowMap.type = PCFShadowMap;
    this.s.environment = new PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.03).texture;
    this.s.environmentIntensity = 0.5;
    const l = new DirectionalLight("#fff4ea", 2.4);
    l.position.set(-6, 14, 5);
    l.castShadow = true;
    l.shadow.mapSize.set(2048, 2048);
    l.shadow.normalBias = 0.02;
    Object.assign(l.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10 });
    const floor = new Mesh(new PlaneGeometry(80, 80), new ShadowMaterial({ opacity: 0.4, color: "#00065c" }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.s.add(l, floor);
    this.world = new R.World({ x: 0, y: -9.8, z: 0 });
    this.world.createCollider(R.ColliderDesc.cuboid(40, 0.5, 40).setTranslation(0, -0.5, 0).setFriction(1.2));
    this.ro = new ResizeObserver(() => this.size());
    this.ro.observe(el);
    this.size();
  }
  private rnd = () => (this.seed = (this.seed * 16807) % 2147483647) / 2147483647;

  private size() {
    const { clientWidth: w, clientHeight: h } = this.el;
    if (!w || !h) return;
    const tall = w <= 760; // the same width at which the page puts the halves below each other
    const turned = tall !== this.tall || !this.walls.length;
    this.tall = tall;
    this.r.setSize(w, h, false);
    this.cam.aspect = w / h;
    if (tall) {
      this.spots = [new Vector3(0, 0, -4.3), new Vector3(0, 0, 5.3)];
      const far = Math.max(1, 0.62 / this.cam.aspect);
      this.cam.position.set(0, 33 * far, 22 * far);
      this.cam.lookAt(0, 0, -1.9);
    } else {
      this.spots = [new Vector3(-3.9, 0, 0), new Vector3(3.9, 0, 0)];
      const far = Math.max(1, 1.66 / this.cam.aspect);
      this.cam.position.set(0, 10 * far, 17 * far);
      this.cam.lookAt(0, 0.75, 0);
    }
    this.cam.updateProjectionMatrix();
    if (turned) {
      // Low unseen walls, so that eggs do not roll into the next pile.
      this.walls.forEach((c) => this.world.removeCollider(c, false));
      this.walls = this.spots.flatMap((p) =>
        Array.from({ length: 18 }, (_, i) => {
          const a = (i / 18) * Math.PI * 2;
          return this.world.createCollider(R.ColliderDesc.cuboid(0.54, 3, 0.1).setTranslation(p.x + Math.sin(a) * 2.75, 3, p.z + Math.cos(a) * 2.75).setRotation(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), a)));
        }),
      );
      this.clear();
    }
    this.wake();
  }
  private clear() {
    for (const p of this.piles) for (const o of p) this.world.removeRigidBody(o.b);
    this.piles = [[], []];
  }

  show(id: string, counts: number[]) {
    if (id !== this.id) {
      this.clear();
      if (this.mesh) {
        this.s.remove(this.mesh);
        this.mesh.geometry.dispose();
        this.mesh.dispose();
      }
      this.id = id;
      this.shape = SHAPES[id]();
      this.mesh = new InstancedMesh(this.shape.geo, new MeshPhysicalMaterial({ vertexColors: true, roughness: this.shape.rough, clearcoat: this.shape.rough < 0.45 ? 0.9 : 0.15, clearcoatRoughness: 0.15 }), MAX * 2);
      // Only the white parts take the colour of the piece. Stems and bones keep their own.
      (this.mesh.material as MeshPhysicalMaterial).onBeforeCompile = (q) => {
        q.vertexShader = q.vertexShader.replace("#include <color_vertex>", "#include <color_vertex>\nif (min(color.r, min(color.g, color.b)) < 0.995) vColor.rgb = color.rgb;");
      };
      this.mesh.castShadow = this.mesh.receiveShadow = true;
      this.mesh.frustumCulled = false;
      for (let i = 0; i < MAX * 2; i++) this.mesh.setColorAt(i, new Color(this.shape.colors[(i * 7) % this.shape.colors.length]));
      this.s.add(this.mesh);
    }
    this.want = counts.map((n) => Math.min(MAX, n));
    this.rest = 0;
    if (this.calm) for (let i = 0; i < 900; i++) this.step();
    this.wake();
  }

  private step() {
    const f = this.shape!;
    this.piles.forEach((p, k) => {
      // Large orders pour faster, so that every pile is done after about the same time.
      const speed = Math.max(1, Math.ceil(this.want[k] / 110));
      for (let j = 0; j < speed; j++) {
        if (p.length > this.want[k]) this.world.removeRigidBody(p.pop()!.b);
        else if (p.length < this.want[k] && this.world.timestep) {
          const c = this.spots[k];
          const wide = Math.min(1.5, 0.35 + p.length * 0.006);
          const q = new Quaternion().set(this.rnd() - 0.5, this.rnd() - 0.5, this.rnd() - 0.5, this.rnd() - 0.5).normalize();
          const b = this.world.createRigidBody(
            R.RigidBodyDesc.dynamic().setTranslation(c.x + (this.rnd() - 0.5) * 2 * wide, 4.4 + j * f.space + this.rnd(), c.z + (this.rnd() - 0.5) * 2 * wide).setRotation(q).setLinearDamping(0.5).setAngularDamping(2.6),
          );
          this.world.createCollider(f.body().setFriction(1.1).setRestitution(0.08), b);
          p.push({ b, s: 0.93 + this.rnd() * 0.14 });
        }
      }
    });
    this.world.step();
  }

  private wake() {
    if (this.raf) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }
  private frame = (t: number) => {
    this.raf = 0;
    if (!this.mesh) return;
    this.debt = Math.min(0.05, this.debt + (t - this.last) / 1000);
    this.last = t;
    while (this.debt >= 1 / 60) {
      if (!this.calm) this.step();
      this.debt -= 1 / 60;
    }
    const M = new Matrix4();
    const size = new Vector3();
    let n = 0;
    let awake = false;
    for (const p of this.piles)
      for (const o of p) {
        const a = o.b.translation();
        const q = o.b.rotation();
        if (!o.b.isSleeping()) awake = true;
        this.mesh.setMatrixAt(n++, M.compose(new Vector3(a.x, a.y, a.z), new Quaternion(q.x, q.y, q.z, q.w), size.setScalar(o.s)));
      }
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.r.render(this.s, this.cam);
    const done = this.piles.every((p, k) => p.length === this.want[k]);
    this.rest = done ? this.rest + 1 : 0;
    // Stops by itself a few seconds after the last piece has landed.
    if (!this.calm && (!done || (awake && this.rest < 420))) this.wake();
  };

  dispose() {
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.r.dispose();
    this.world.free();
  }
}
