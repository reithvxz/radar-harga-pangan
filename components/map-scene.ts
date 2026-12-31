import {
  Color, CylinderGeometry, DirectionalLight, DynamicDrawUsage, HemisphereLight, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, Raycaster, Scene, ShadowMaterial, Vector2, Vector3, WebGLRenderer,
} from "three";
import grid from "@/lib/data/map.json";

const P = grid as [number, number, number][];
const X = (lon: number) => lon - 118;
const Z = (lat: number) => -(lat + 2.4) * 1.06;
const LOW = new Color("#ffffff");
const MID = new Color("#ffc9b4");
const HIGH = new Color("#ff4b1f");
const NONE = new Color("#4d5af5");
const TALL = 5;

export type MapState = {
  /** For each province: height from 0 to 1 and how far above the middle price from 0 to 1, or null without a price. */
  values: ({ h: number; hot: number } | null)[];
  tags: number[];
  picked: number | null;
};

/** The spot in each province where a label stands: the pillar closest to its middle. */
const SPOT = (() => {
  const s = new Map<number, [number, number, number]>();
  for (const [x, y, p] of P) {
    const q = s.get(p) ?? [0, 0, 0];
    s.set(p, [q[0] + x, q[1] + y, q[2] + 1]);
  }
  const best = new Map<number, number>();
  P.forEach(([x, y, p], i) => {
    const [a, b, n] = s.get(p)!;
    const d = (k: number) => Math.hypot(P[k][0] - a / n, P[k][1] - b / n);
    if (!best.has(p) || d(i) < d(best.get(p)!)) best.set(p, i);
  });
  return best;
})();

export class MapScene {
  private r: WebGLRenderer;
  private s = new Scene();
  private cam = new PerspectiveCamera(20, 1, 1, 400);
  private m: InstancedMesh;
  private h = new Float32Array(P.length).fill(0.02);
  private from = new Float32Array(P.length);
  private to = new Float32Array(P.length);
  private col = P.map(() => LOW.clone());
  private colFrom = P.map(() => NONE.clone());
  private colTo = P.map(() => NONE.clone());
  private wait = new Float32Array(P.length);
  private t0 = 0;
  private raf = 0;
  private busy = false;
  private w = 1;
  private hgt = 1;
  private pan = 0;
  private panTo = 0;
  private max = 0;
  private drag: { x: number; pan: number; moved: boolean } | null = null;
  private calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  private ro: ResizeObserver;
  private state: MapState | null = null;
  private over = -1;
  private slow = 0;
  private last = 0;
  private light: DirectionalLight;

  constructor(private el: HTMLCanvasElement, private onPick: (p: number) => void, private onHover: (p: number | null) => void, private place: (spots: Map<number, [number, number]>) => void) {
    this.r = new WebGLRenderer({ canvas: el, antialias: true, alpha: true, powerPreference: "high-performance" });
    this.r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    this.r.shadowMap.enabled = true;
    this.r.shadowMap.type = PCFShadowMap;
    this.m = new InstancedMesh(new CylinderGeometry(0.083, 0.083, 1, 9).translate(0, 0.5, 0), new MeshStandardMaterial({ roughness: 0.45 }), P.length);
    this.m.instanceMatrix.setUsage(DynamicDrawUsage);
    this.m.castShadow = this.m.receiveShadow = true;
    this.m.frustumCulled = false;
    P.forEach((_, i) => this.m.setColorAt(i, NONE));
    const l = (this.light = new DirectionalLight("#ffffff", 3.1));
    l.position.set(-22, 30, 10);
    l.castShadow = true;
    l.shadow.mapSize.set(2048, 2048);
    l.shadow.normalBias = 0.03;
    Object.assign(l.shadow.camera, { left: -27, right: 27, top: 17, bottom: -17, far: 90 });
    const floor = new Mesh(new PlaneGeometry(160, 120), new ShadowMaterial({ opacity: 0.3, color: "#00065c" }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.s.add(this.m, l, new HemisphereLight("#ffffff", "#6f7cff", 1.9), floor);
    this.ro = new ResizeObserver(() => this.size());
    this.ro.observe(el);
    el.addEventListener("pointerdown", this.down);
    el.addEventListener("pointermove", this.move);
    el.addEventListener("pointerup", this.up);
    el.addEventListener("pointercancel", this.cancel);
    el.addEventListener("pointerleave", this.leave);
    this.size();
  }

  private size() {
    const b = this.el.getBoundingClientRect();
    if (!b.width || !b.height) return;
    this.w = b.width;
    this.hgt = b.height;
    this.r.setSize(b.width, b.height, false);
    this.frameIt();
    this.wake();
  }

  /** Fits the islands in the canvas. On a narrow screen they become larger than the canvas and can be dragged. */
  private frameIt() {
    const c = this.cam;
    c.clearViewOffset();
    c.aspect = 1;
    c.position.set(-3, 53, 80);
    c.lookAt(0, 0, 0);
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
    const b = [9, 9, -9, -9];
    for (const [x, y, z] of [[X(95), 0, Z(5.8)], [X(95), 3, Z(5.8)], [X(141), TALL, Z(-2.5)], [X(141), 0, Z(-9)], [X(120), 0, Z(-11)], [X(123), TALL, Z(4)], [X(98), 0, Z(-5)]]) {
      const v = new Vector3(x, y, z).project(c);
      b[0] = Math.min(b[0], v.x);
      b[1] = Math.min(b[1], v.y);
      b[2] = Math.max(b[2], v.x);
      b[3] = Math.max(b[3], v.y);
    }
    const [bw, bh] = [b[2] - b[0], b[3] - b[1]];
    const fit = Math.min((this.w * 0.96) / bw, (this.hgt * 0.94) / bh);
    const zoom = this.w <= 760 ? Math.min((this.hgt * 0.9) / bh, (this.w * 2.3) / bw) : fit;
    this.max = Math.max(0, (bw * zoom - this.w * 0.94) / 2);
    this.view = { zoom, x: ((b[0] + b[2]) / 2 + 1) * zoom - this.w / 2, y: (1 - (b[1] + b[3]) / 2) * zoom - this.hgt / 2 };
    this.clamp();
    this.pan = this.panTo;
  }
  private view = { zoom: 1, x: 0, y: 0 };
  private clamp() {
    this.panTo = Math.max(-this.max, Math.min(this.max, this.panTo));
  }
  private aim() {
    const v = this.view;
    this.cam.setViewOffset(v.zoom * 2, v.zoom * 2, v.x + this.pan, v.y, this.w, this.hgt);
    this.cam.updateProjectionMatrix();
  }

  /** Brings a province to the middle, if the map is wider than the screen. */
  goTo(p: number) {
    if (!this.max) return;
    const i = SPOT.get(p)!;
    this.aim();
    const v = new Vector3(X(P[i][0]), 0, Z(P[i][1])).project(this.cam);
    this.panTo = this.pan + (v.x * this.w) / 2;
    this.clamp();
    if (this.calm) this.pan = this.panTo;
    this.wake();
  }

  show(state: MapState) {
    const first = !this.state;
    const was = this.state;
    this.state = state;
    // The wave starts where the price changed most, or in the far west the first time.
    let src = [95, 5];
    if (!first) {
      let big = 0;
      state.values.forEach((v, p) => {
        const d = Math.abs((v?.h ?? 0) - (was!.values[p]?.h ?? 0));
        if (d > big) {
          big = d;
          const i = SPOT.get(p)!;
          src = [P[i][0], P[i][1]];
        }
      });
    }
    P.forEach(([x, y, p], i) => {
      const v = state.values[p];
      this.from[i] = this.h[i];
      this.to[i] = v ? 0.16 + v.h * TALL : 0.1;
      this.colFrom[i].copy(this.col[i]);
      if (!v) this.colTo[i].copy(NONE);
      else if (v.hot < 0.5) this.colTo[i].copy(LOW).lerp(MID, v.hot * 2);
      else this.colTo[i].copy(MID).lerp(HIGH, v.hot * 2 - 1);
      this.wait[i] = Math.hypot(x - src[0], y - src[1]) * (first ? 26 : 11);
    });
    this.t0 = performance.now() - (this.calm ? 1e6 : 0);
    this.busy = true;
    this.wake();
  }

  private wake() {
    if (!this.raf) this.raf = requestAnimationFrame(this.frame);
  }
  private frame = (t: number) => {
    this.raf = 0;
    if (!this.state) return;
    const M = new Matrix4();
    if (this.busy) {
      this.busy = false;
      for (let i = 0; i < P.length; i++) {
        const k = Math.max(0, Math.min(1, (t - this.t0 - this.wait[i]) / 620));
        if (k < 1) this.busy = true;
        // A soft landing with a slight overshoot.
        const e = k === 1 ? 1 : 1 - Math.pow(1 - k, 3) * Math.cos(k * 4.2);
        this.h[i] = Math.max(0.04, this.from[i] + (this.to[i] - this.from[i]) * e);
        this.col[i].copy(this.colFrom[i]).lerp(this.colTo[i], k);
        this.m.setColorAt(i, this.col[i]);
        this.m.setMatrixAt(i, M.makeScale(1, this.h[i], 1).setPosition(X(P[i][0]), 0, Z(P[i][1])));
      }
      this.m.instanceMatrix.needsUpdate = true;
      this.m.instanceColor!.needsUpdate = true;
      this.m.computeBoundingSphere();
      if (this.last) this.slow = Math.max(0, this.slow + (t - this.last > 34 ? 1 : -1));
      if (this.slow > 14) {
        this.slow = -200;
        this.r.setPixelRatio(1);
        this.r.setSize(this.w, this.hgt, false);
        this.light.shadow.mapSize.set(1024, 1024);
        this.light.shadow.map?.dispose();
        this.light.shadow.map = null;
      }
    }
    const d = this.panTo - this.pan;
    this.pan += Math.abs(d) < 0.4 ? d : d * 0.16;
    this.aim();
    this.r.render(this.s, this.cam);
    const spots = new Map<number, [number, number]>();
    for (const p of this.state.tags) {
      const i = SPOT.get(p)!;
      const v = new Vector3(X(P[i][0]), this.h[i], Z(P[i][1])).project(this.cam);
      spots.set(p, [((v.x + 1) / 2) * this.w, ((1 - v.y) / 2) * this.hgt]);
    }
    this.place(spots);
    this.last = this.busy ? t : 0;
    if (this.busy || this.pan !== this.panTo) this.wake();
  };

  private hit(e: PointerEvent): number {
    const b = this.el.getBoundingClientRect();
    const ray = new Raycaster();
    ray.setFromCamera(new Vector2(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2), this.cam);
    const h = ray.intersectObject(this.m)[0];
    if (h) return P[h.instanceId!][2];
    // Between the pillars: take the nearest one on the ground.
    const o = ray.ray;
    const g = o.origin.clone().addScaledVector(o.direction, -o.origin.y / o.direction.y);
    let best = -1;
    let near = 0.75;
    P.forEach(([x, y, p]) => {
      const d = Math.hypot(X(x) - g.x, Z(y) - g.z);
      if (d < near) [near, best] = [d, p];
    });
    return best;
  }
  private down = (e: PointerEvent) => (this.drag = { x: e.clientX, pan: this.pan, moved: false });
  private move = (e: PointerEvent) => {
    if (this.drag) {
      const d = e.clientX - this.drag.x;
      if (Math.abs(d) > 7) this.drag.moved = true;
      if (this.drag.moved && this.max) {
        this.panTo = this.drag.pan - d;
        this.clamp();
        this.pan = this.panTo;
        this.wake();
      }
      return;
    }
    if (e.pointerType !== "mouse") return;
    const p = this.hit(e);
    if (p === this.over) return;
    this.over = p;
    this.el.style.cursor = p >= 0 ? "pointer" : "";
    this.onHover(p >= 0 ? p : null);
  };
  private up = (e: PointerEvent) => {
    if (this.drag && !this.drag.moved) {
      const p = this.hit(e);
      if (p >= 0) this.onPick(p);
    }
    this.drag = null;
  };
  private cancel = () => (this.drag = null);
  private leave = () => {
    this.drag = null;
    if (this.over >= 0) this.onHover(null);
    this.over = -1;
  };

  dispose() {
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.el.removeEventListener("pointerdown", this.down);
    this.el.removeEventListener("pointermove", this.move);
    this.el.removeEventListener("pointerup", this.up);
    this.el.removeEventListener("pointercancel", this.cancel);
    this.el.removeEventListener("pointerleave", this.leave);
    this.r.dispose();
  }
}
