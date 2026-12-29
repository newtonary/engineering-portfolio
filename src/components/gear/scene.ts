import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { actuatorEnds, cases, data, drop, knee, meet, pivots, pose, strutExtended, sweep, tyreK, type P } from './model';

const VIOLET = 0x8f62ff;
const ORDER = ['yoke', 'cylinder', 'piston', 'torque', 'wheels', 'brakes', 'axle', 'drag', 'brace', 'lock', 'actuator'];
const LOCK: P = [-1.15, 3.02]; // lock link anchor in the wheel well (assumed)
const v3 = (p: P, z = 0) => new T.Vector3(p[0], p[1], z);
const UP = new T.Vector3(0, 1, 0);

export function start(host: HTMLElement, o: { reduced: boolean; onPick: (id: string | null) => void; onFrame: (s: { travel: number; load: number; busy: boolean }) => void }) {
  const small = matchMedia('(max-width: 760px)').matches;
  const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.75 : 2));
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const canvas = renderer.domElement; host.prepend(canvas);
  const scene = new T.Scene(); 
  { // Graphite backdrop with a faint violet lift behind the gear
    const c = document.createElement('canvas'); c.width = 512; c.height = 512; const x = c.getContext('2d')!; x.fillStyle = '#16171d'; x.fillRect(0, 0, 512, 512);
    const g = x.createRadialGradient(290, 230, 10, 290, 230, 330); g.addColorStop(0, '#3a3254'); g.addColorStop(0.5, '#23222e'); g.addColorStop(1, '#16171d00'); x.fillStyle = g; x.fillRect(0, 0, 512, 512);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; scene.background = t; }
  const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.68;
  const cam = new T.PerspectiveCamera(32, 1, 0.05, 40);
  const key = new T.DirectionalLight(0xffffff, 1.25); key.position.set(-3, 6, 5); scene.add(key);
  const rim = new T.PointLight(VIOLET, 26, 9); rim.position.set(1.8, 2.4, -2.2); scene.add(rim);
  const rim2 = new T.PointLight(VIOLET, 10, 7); rim2.position.set(-2.4, 0.4, 1.6); scene.add(rim2);

  // ---------- Materials: each part owns its set, so one part can glow or fade alone ----------
  const groups: Record<string, T.Group> = {}, mats: Record<string, T.MeshStandardMaterial[]> = {};
  const finish = { titanium: [0x84878f, 0.9, 0.46], graphite: [0x33363d, 0.75, 0.46], chrome: [0xe8ebf0, 1, 0.09], rubber: [0x16171a, 0, 0.86], dark: [0x1f2126, 0.85, 0.5], carbon: [0x3a3b40, 0.35, 0.62] } as const;
  const gear = new T.Group(); scene.add(gear);
  for (const id of ORDER) { groups[id] = new T.Group(); groups[id].userData.part = id; mats[id] = []; gear.add(groups[id]); }
  const mat = (id: string, f: keyof typeof finish) => {
    const [c, m, r] = finish[f]; const x = new T.MeshStandardMaterial({ color: c, metalness: m, roughness: r, emissive: VIOLET, emissiveIntensity: 0, transparent: true });
    mats[id].push(x); return x;
  };
  const cyl = (r1: number, r2: number, h: number, m: T.Material, seg = 40) => new T.Mesh(new T.CylinderGeometry(r1, r2, h, seg), m);
  /** Cylinder lying across the airplane, for pins and bosses. */
  const pin = (r: number, w: number, m: T.Material) => { const c = cyl(r, r, w, m, 32); c.rotation.x = Math.PI / 2; return c; };
  /** Stretch and aim a unit-height mesh between two points. */
  const span = (m: T.Object3D, a: T.Vector3, b: T.Vector3) => { const d = b.clone().sub(a), L = d.length() || 1e-6; m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(UP, d.divideScalar(L)); m.scale.y = L; };
  const rounded = (w: number, h: number, dpt: number, m: T.Material) => {
    const s = new T.Shape(), r = Math.min(w, h) * 0.5 - 1e-4; s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.absarc(w / 2 - r, 0, r, -Math.PI / 2, Math.PI / 2, false); s.lineTo(-w / 2 + r, h / 2); s.absarc(-w / 2 + r, 0, r, Math.PI / 2, 1.5 * Math.PI, false);
    const g = new T.ExtrudeGeometry(s, { depth: dpt, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2, curveSegments: 20 }); g.translate(0, 0, -dpt / 2); return new T.Mesh(g, m);
  };
  /** Bar with eye ends along +y from 0 to L, with lightening holes. */
  const bar = (L: number, w: number, t: number, m: T.Material, holes = 0) => {
    const s = new T.Shape(), r = w / 2; s.absarc(0, 0, r, Math.PI, 2 * Math.PI, false); s.lineTo(r * 0.78, L * 0.25); s.lineTo(r * 0.78, L * 0.75); s.lineTo(r, L); s.absarc(0, L, r, 0, Math.PI, false); s.lineTo(-r * 0.78, L * 0.75); s.lineTo(-r * 0.78, L * 0.25);
    for (let i = 0; i < holes; i++) { const h = new T.Path(); h.absarc(0, (L * (i + 1)) / (holes + 1), r * 0.42, 0, Math.PI * 2, true); s.holes.push(h); }
    const g = new T.ExtrudeGeometry(s, { depth: t, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2, curveSegments: 18 }); g.translate(0, 0, -t / 2); return new T.Mesh(g, m);
  };
  const add = (id: string, ...m: T.Object3D[]) => { groups[id].add(...m); return m[0]; };
  /** Turn a bar so its +y axis points from a to b. */
  const aim = (g: T.Object3D, a: P, b: P, z = 0) => { g.position.set(a[0], a[1], z); g.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.PI / 2; };

  // Yoke: built in its own frame, trunnion at the origin, strut pin along -y
  const yk = new T.Group(); add('yoke', yk);
  { const L = 0.75, t = mat('yoke', 'titanium'), g = mat('yoke', 'graphite');
    for (const z of [-0.19, 0.19]) { const b = bar(L, 0.17, 0.05, t, 2); b.position.set(0, -L, z); yk.add(b); const f = rounded(0.05, 0.5, 0.07, g); f.position.set(0.05, -L * 0.5, z); yk.add(f); }
    const tr = pin(0.055, 0.86, g), lo = pin(0.05, 0.5, g), beam = pin(0.042, 0.36, t); lo.position.y = -L; beam.position.set(-0.07, -0.34, 0); yk.add(tr, lo, beam);
    for (const z of [-0.43, 0.43]) { const c = pin(0.085, 0.05, t); c.position.z = z; yk.add(c); }
  }
  // Shock strut frame: pin A at the origin, down the barrel is -y, aft is +x
  const st = { cylinder: new T.Group(), piston: new T.Group(), torque: new T.Group(), wheels: new T.Group(), axle: new T.Group(), brakes: new T.Group() };
  for (const [k, g] of Object.entries(st)) add(k, g);
  const barrelEnd = 1.76, jointAt = 1.656, trail = 0.088, axleExt = 2.3;
  { const t = mat('cylinder', 'titanium'), g = mat('cylinder', 'graphite');
    const pts = [[0, 0.12], [0.06, 0.12], [0.085, 0.08], [0.088, -0.1], [0.095, -0.16], [0.095, -0.7], [0.102, -0.72], [0.102, -0.76], [0.095, -0.78], [0.095, -1.5], [0.112, -1.54], [0.112, -barrelEnd + 0.05], [0.1, -barrelEnd + 0.03], [0.1, -barrelEnd], [0.066, -barrelEnd]];
    st.cylinder.add(new T.Mesh(new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), 64), t));
    const head = pin(0.078, 0.31, g); st.cylinder.add(head);
    const lug = pin(0.05, 0.36, g); lug.position.y = -jointAt; st.cylinder.add(lug);
    for (const y of [-0.42, -1.1]) { const r = cyl(0.099, 0.099, 0.02, g, 64); r.position.y = y; st.cylinder.add(r); }
    const line = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[0.09, -0.12, 0.05], [0.125, -0.4, 0.06], [0.125, -1.2, 0.06], [0.12, -1.7, 0.05]].map((p) => new T.Vector3(...(p as [number, number, number])))), 40, 0.009, 10), g); st.cylinder.add(line);
  }
  const rod = cyl(0.064, 0.064, 1, mat('piston', 'chrome'), 64); st.piston.add(rod);
  const foot = new T.Group(); { const t = mat('piston', 'titanium'), b = rounded(0.23, 0.17, 0.13, t); b.position.set(-0.035, 0, 0); foot.add(b); } st.piston.add(foot);
  const linkL = 0.355, tl = [0, 1].map((i) => { const g = new T.Group(), m = mat('torque', i ? 'titanium' : 'graphite'); for (const z of [-1, 1]) { const b = bar(linkL, 0.06, 0.02, m, 2); b.position.z = z * 0.045; g.add(b); } const w = rounded(0.03, 0.2, 0.09, m); w.position.y = linkL / 2; g.add(w); st.torque.add(g); return g; });
  const apex = pin(0.024, 0.15, mat('torque', 'chrome')); st.torque.add(apex);
  st.axle.add(pin(0.05, 0.66, mat('axle', 'chrome')), pin(0.075, 0.17, mat('axle', 'titanium')));
  const spin: T.Group[] = [];
  { const R = data.tyreR, half = 0.128, rub = mat('wheels', 'rubber'), t = mat('wheels', 'titanium'), g = mat('wheels', 'graphite');
    const prof: [number, number][] = [[0.213, -0.105], [0.25, -0.122], [0.32, -half], [0.385, -0.118], [0.418, -0.096], [R - 0.003, -0.076]];
    for (const c of [-0.05, -0.017, 0.017, 0.05]) prof.push([R, c - 0.008], [R - 0.011, c - 0.005], [R - 0.011, c + 0.005], [R, c + 0.008]);
    prof.push([R - 0.003, 0.076], [0.418, 0.096], [0.385, 0.118], [0.32, half], [0.25, 0.122], [0.213, 0.105]);
    const tyre = new T.LatheGeometry(prof.map(([x, y]) => new T.Vector2(x, y)), 96); tyre.computeVertexNormals();
    const rimG = new T.LatheGeometry([[0.2, -0.108], [0.222, -0.112], [0.222, -0.1], [0.195, -0.085], [0.186, 0], [0.195, 0.085], [0.222, 0.1], [0.222, 0.112], [0.2, 0.108]].map(([x, y]) => new T.Vector2(x, y)), 72);
    const disc = new T.Shape(); disc.absarc(0, 0, 0.196, 0, Math.PI * 2, false); for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6, h = new T.Path(); h.absarc(0.138 * Math.cos(a), 0.138 * Math.sin(a), 0.026, 0, Math.PI * 2, true); disc.holes.push(h); }
    const discG = new T.ExtrudeGeometry(disc, { depth: 0.018, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.004, bevelSegments: 2, curveSegments: 24 });
    for (const s of [-1, 1]) {
      const w = new T.Group(); w.position.z = (s * data.wheelSpacing) / 2;
      const a = new T.Mesh(tyre, rub), b = new T.Mesh(rimG, t), c = new T.Mesh(discG, t); a.rotation.x = b.rotation.x = Math.PI / 2; c.position.z = s > 0 ? 0.045 : -0.063;
      const hubcap = pin(0.07, 0.07, g); hubcap.position.z = s * 0.085; const ring = new T.Mesh(new T.TorusGeometry(0.108, 0.006, 10, 60), g); ring.position.z = s * 0.068;
      for (let i = 0; i < 9; i++) { const q = (i * Math.PI * 2) / 9, n = pin(0.008, 0.02, g); n.position.set(0.094 * Math.cos(q), 0.094 * Math.sin(q), s * 0.075); w.add(n); }
      w.add(a, b, c, hubcap, ring); st.wheels.add(w); spin.push(w);
      const cb = mat('brakes', 'carbon'), hs = mat('brakes', 'graphite'), k = new T.Group(); k.position.z = s * 0.2;
      for (let i = 0; i < 6; i++) { const q = pin(i % 2 ? 0.17 : 0.155, 0.012, cb); q.position.z = s * (i * 0.017 - 0.03); k.add(q); }
      const pl = pin(0.15, 0.02, hs); pl.position.z = -s * 0.058; k.add(pl);
      for (let i = 0; i < 6; i++) { const q = (i * Math.PI) / 3, p = pin(0.026, 0.04, hs); p.position.set(0.112 * Math.cos(q), 0.112 * Math.sin(q), -s * 0.082); k.add(p); }
      st.brakes.add(k);
    } }
  // Drag strut: fork at the barrel, single tube, wide foot in the wheel well
  const dg = new T.Group(); add('drag', dg);
  { const t = mat('drag', 'titanium'), g = mat('drag', 'graphite'), L = 2.183; const tube = cyl(0.045, 0.045, L - 0.52, t); tube.position.y = L / 2 - 0.02; dg.add(tube);
    for (const z of [-0.145, 0.145]) { const a = cyl(0.024, 0.03, 1, t, 24); span(a, new T.Vector3(0, 0, z), new T.Vector3(0, 0.27, z * 0.12)); const c = pin(0.055, 0.035, g); c.position.z = z; const b = cyl(0.03, 0.024, 1, t, 24); span(b, new T.Vector3(0, L - 0.28, z * 0.1), new T.Vector3(0, L, z * 1.3)); const e = pin(0.055, 0.04, g); e.position.set(0, L, z * 1.3); dg.add(a, b, c, e); }
    for (const y of [0.29, L - 0.31]) { const c = cyl(0.055, 0.055, 0.07, g); c.position.y = y; dg.add(c); } const p = pin(0.028, 0.5, g); p.position.y = L; dg.add(p); }
  // Stabilizer brace: twin plates, forward link and aft link
  const bf = new T.Group(), ba = new T.Group(); add('brace', bf, ba);
  { const t = mat('brace', 'titanium'), g = mat('brace', 'graphite'); for (const z of [-0.085, 0.085]) { const a = bar(0.56, 0.095, 0.02, t, 3), b = bar(0.5723, 0.095, 0.02, t, 3); a.position.z = z; b.position.z = z * 0.72; bf.add(a); ba.add(b); }
    bf.add(pin(0.03, 0.3, g)); const k = pin(0.034, 0.24, g); k.position.y = 0.56; const m = rounded(0.05, 0.28, 0.15, g); m.position.y = 0.28; bf.add(k, m); const e = pin(0.03, 0.38, g); e.position.y = 0.5723; const n = rounded(0.045, 0.26, 0.11, g); n.position.y = 0.29; ba.add(e, n); }
  // Lock links, springs and unlock actuator
  const la = bar(0.24, 0.045, 0.03, mat('lock', 'titanium'), 1), lb = bar(0.24, 0.045, 0.03, mat('lock', 'titanium'), 1), lp = pin(0.02, 0.24, mat('lock', 'chrome')); add('lock', la, lb, lp);
  const coil = new T.TubeGeometry(new (class extends T.Curve<T.Vector3> { getPoint(t: number, v = new T.Vector3()) { const a = t * Math.PI * 2 * 14; return v.set(0.017 * Math.cos(a), t - 0.5, 0.017 * Math.sin(a)); } })(), 280, 0.0035, 6);
  const springs = [-0.1, 0.1].map((z) => { const m = new T.Mesh(coil, mat('lock', 'chrome')); m.userData.z = z; add('lock', m); return m; });
  const ua = cyl(0.022, 0.022, 1, mat('lock', 'graphite')), ur = cyl(0.01, 0.01, 1, mat('lock', 'chrome')); add('lock', ua, ur);
  // Retraction actuator
  const ac = cyl(0.046, 0.046, 1, mat('actuator', 'graphite')), ar = cyl(0.022, 0.022, 1, mat('actuator', 'chrome')), ae = pin(0.035, 0.09, mat('actuator', 'titanium')), ag = pin(0.04, 0.12, mat('actuator', 'titanium')); add('actuator', ac, ar, ae, ag);

  // ---------- Nacelle outline and ground ----------
  const ghost = new T.LineBasicMaterial({ color: 0x7a6bb0, transparent: true, opacity: 0.32 });
  { const secs: [number, number, number, number][] = [[-2.5, 2.16, 3.42, 0.6], [-1.6, 2.1, 3.5, 0.64], [-0.7, 2.08, 3.52, 0.64], [0.3, 2.1, 3.46, 0.62], [1.2, 2.17, 3.34, 0.58], [2.1, 2.34, 3.18, 0.46], [2.8, 2.58, 3.0, 0.2]];
    const ring = (s: (typeof secs)[number]) => Array.from({ length: 49 }, (_, i) => { const a = (i / 48) * Math.PI * 2, e = (x: number) => Math.sign(x) * Math.abs(x) ** 0.6; return new T.Vector3(s[0], (s[1] + s[2]) / 2 + (e(Math.sin(a)) * (s[2] - s[1])) / 2, e(Math.cos(a)) * s[3]); });
    const rs = secs.map(ring); rs.forEach((r) => scene.add(new T.Line(new T.BufferGeometry().setFromPoints(r), ghost)));
    for (let i = 0; i < 48; i += 4) scene.add(new T.Line(new T.BufferGeometry().setFromPoints(new T.CatmullRomCurve3(rs.map((r) => r[i])).getPoints(40)), ghost)); }
  const floor = new T.Group(); scene.add(floor); const floorMats: T.Material[] = [];
  { const m = new T.MeshStandardMaterial({ color: 0x0b0b0e, metalness: 0, roughness: 0.95, envMapIntensity: 0.25, transparent: true }); const d = new T.Mesh(new T.CircleGeometry(2.6, 96), m); d.rotation.x = -Math.PI / 2; d.position.y = -0.002; floor.add(d); floorMats.push(m);
    for (const [r, a] of [[1, 0.55], [1.8, 0.3], [2.6, 0.18]]) { const l = new T.LineBasicMaterial({ color: VIOLET, transparent: true, opacity: a }); l.userData.o = a; const c = new T.Line(new T.BufferGeometry().setFromPoints(Array.from({ length: 129 }, (_, i) => new T.Vector3(r * Math.cos((i * Math.PI) / 64), 0.002, r * Math.sin((i * Math.PI) / 64)))), l); floor.add(c); floorMats.push(l); } }

  // ---------- Kinematics ----------
  const anchors: Record<string, T.Vector3> = Object.fromEntries(ORDER.map((id) => [id, new T.Vector3()]));
  let travel = 0, comp = strutExtended, roll = 0, lift = 0;
  const place = () => {
    // The first 8% of travel is lift-off and unlock, the rest is the swing
    const swing = Math.max(0, (travel - 0.08) / 0.92), open = Math.min(1, travel / 0.08), ease = swing * swing * (3 - 2 * swing), t = sweep * ease;
    const c = comp * (1 - open), p = pose(t, c)!;
    yk.position.set(...pivots.O2, 0); yk.rotation.z = Math.atan2(p.a[1] - pivots.O2[1], p.a[0] - pivots.O2[0]) + Math.PI / 2;
    const dir = Math.atan2(p.b[1] - p.a[1], p.b[0] - p.a[0]) + Math.PI / 2, s = axleExt - c;
    for (const g of Object.values(st)) { g.position.set(p.a[0], p.a[1], 0); g.rotation.z = dir; }
    const top = 1.05, end = s - 0.02; rod.scale.y = end - top; rod.position.y = -(end + top) / 2;
    foot.position.set(trail * 0.6, -s, 0); st.axle.children.forEach((m) => m.position.set(trail, -s, 0));
    spin.forEach((w) => { w.position.x = trail; w.position.y = -s; w.rotation.z = roll; }); st.brakes.children.forEach((k) => { k.position.x = trail; k.position.y = -s; });
    const p1: P = [0.115, -1.64], p2: P = [0.1, -s + 0.06], ap = meet(p1, linkL, p2, linkL, 1) ?? [0.25, -(1.64 + s) / 2]; aim(tl[0], p1, ap); aim(tl[1], p2, ap); apex.position.set(ap[0], ap[1], 0);
    aim(dg, p.b, pivots.O4);
    const lockK = knee(p.c, -1)!, openK = knee(p.c, 1)!, k: P = swing > 0 ? openK : [lockK[0] + (openK[0] - lockK[0]) * open, lockK[1] + (openK[1] - lockK[1]) * open];
    aim(bf, pivots.O6, k); aim(ba, k, p.c);
    const m = meet(LOCK, 0.24, k, 0.24, 1) ?? ([(LOCK[0] + k[0]) / 2, (LOCK[1] + k[1]) / 2] as P); aim(la, LOCK, m, 0.03); aim(lb, m, k, -0.03); lp.position.set(m[0], m[1], 0);
    const hook: P = [pivots.O6[0] + (k[0] - pivots.O6[0]) * 0.3, pivots.O6[1] + (k[1] - pivots.O6[1]) * 0.3]; springs.forEach((x) => span(x, v3(hook, x.userData.z), v3(m, x.userData.z)));
    const base: P = [LOCK[0] - 0.3, LOCK[1] + 0.22], q = v3(base).lerp(v3(m), 0.6); span(ua, v3(base), q); span(ur, q, v3(m));
    const e = actuatorEnds(p), G = v3(e.G), H = v3(e.H), u = H.clone().sub(G).normalize(); span(ac, G, G.clone().addScaledVector(u, 0.3)); span(ar, G.clone().addScaledVector(u, 0.24), H); ag.position.copy(G); ae.position.copy(H);
    gear.position.y = lift;
    const local = (x: number, y: number, z: number) => new T.Vector3(x, y, z).applyAxisAngle(new T.Vector3(0, 0, 1), dir).add(v3(p.a));
    anchors.yoke.set(pivots.O2[0], pivots.O2[1], 0.46); anchors.cylinder.copy(local(0, -0.95, 0.1)); anchors.piston.copy(local(0, -(barrelEnd + s) / 2, 0.07)); anchors.torque.copy(local(ap[0], ap[1], 0.08));
    anchors.wheels.copy(local(trail + 0.2, -s - 0.27, 0.37)); anchors.brakes.copy(local(trail - 0.13, -s - 0.12, 0.3)); anchors.axle.copy(local(trail, -s, 0.36)); anchors.drag.copy(v3(p.b).lerp(v3(pivots.O4), 0.52)); anchors.brace.copy(v3(k, 0.12)); anchors.lock.copy(v3(m, 0.12)); anchors.actuator.copy(G).lerp(H, 0.4).setZ(0.06);
    for (const a of Object.values(anchors)) a.y += lift;
    const f = 1 - Math.min(1, travel / 0.2); floor.visible = f > 0; floorMats.forEach((x) => (x.opacity = f * (x.userData.o ?? 1)));
  };

  // ---------- Camera, picking and glow ----------
  const ctl = new OrbitControls(cam, canvas); ctl.enableDamping = true; ctl.enableZoom = false; ctl.enablePan = false; ctl.maxPolarAngle = 1.72; ctl.autoRotateSpeed = 0.5; ctl.autoRotate = !o.reduced; canvas.style.touchAction = 'pan-y';
  const homeT = new T.Vector3(-0.42, 1.68, 0), homeDir = new T.Vector3(-0.56, 0.16, 0.86).normalize();
  const homeDist = () => 6.9 * Math.max(1, 1.02 / cam.aspect);
  const zoomFor: Record<string, number> = { yoke: 2.7, cylinder: 3.4, piston: 2.3, torque: 2.1, wheels: 2.9, brakes: 2.2, axle: 2.1, drag: 3.9, brace: 2.5, lock: 1.9, actuator: 2.1 };
  let sel: string | null = null, hov: string | null = null, zoom = 1, move: { t0: number; p0: T.Vector3; q0: T.Vector3; p1: T.Vector3; q1: T.Vector3 } | null = null;
  let loadCase: (typeof cases)[number] | null = null, fScale = 0;
  const fly = (dirVec: T.Vector3, target: T.Vector3, dist: number) => { move = { t0: performance.now(), p0: cam.position.clone(), q0: ctl.target.clone(), p1: target.clone().addScaledVector(dirVec, dist), q1: target.clone() }; if (o.reduced) move.t0 -= 1e4; wake(); };
  const select = (id: string | null) => {
    sel = id; ctl.autoRotate = false; zoom = 1;
    if (id) { const d = cam.position.clone().sub(ctl.target).normalize(); if (id === 'brakes') d.set(-0.75, 0.25, 0.62).normalize(); fly(d, anchors[id], zoomFor[id] * Math.max(1, 0.9 / cam.aspect)); } else fly(homeDir, new T.Vector3(homeT.x + 0.35 * travel, homeT.y + 0.85 * travel, 0), homeDist());
    o.onPick(id); wake();
  };
  const ray = new T.Raycaster(), ndc = new T.Vector2();
  const at = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); ray.setFromCamera(ndc, cam); let n: T.Object3D | null = ray.intersectObject(gear, true)[0]?.object ?? null; while (n && !n.userData.part) n = n.parent; return (n?.userData.part as string) ?? null; };
  let down = [0, 0];
  canvas.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; ctl.autoRotate = false; move = null; wake(); });
  canvas.addEventListener('pointerup', (e) => { if (Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6) select(at(e)); });
  canvas.addEventListener('pointermove', (e) => { if (e.buttons || e.pointerType === 'touch') return; hov = at(e); canvas.style.cursor = hov ? 'pointer' : 'grab'; wake(); });
  canvas.addEventListener('pointerleave', () => { hov = null; wake(); });

  // ---------- Glow ----------
  let composer: EffectComposer | null = null, bloom: UnrealBloomPass | null = null;
  const TENSION = new T.Color(0x54d6ff), PRESS = new T.Color(VIOLET), level: Record<string, number> = {}, alpha: Record<string, number> = {};
  const forceOf = (id: string): number => { const c = loadCase!; return ({ yoke: -Math.hypot(...c.O2), cylinder: -c.axial, piston: -c.axial, drag: c.drag, brace: c.brace, axle: -c.V, wheels: 0 } as Record<string, number>)[id] ?? 0; };
  const paint = (now: number, dt: number) => {
    const k = o.reduced ? 1 : 1 - Math.exp(-dt * 9); let moving = false;
    for (const id of ORDER) {
      const f = loadCase ? forceOf(id) * (fScale || 1) : 0, on = sel === id;
      let e = on ? 0.4 + (o.reduced ? 0 : 0.1 * Math.sin(now / 420)) : hov === id ? 0.26 : 0; let a = sel && !on ? 0.16 : 1;
      if (loadCase) { e = Math.max(on ? 0.3 : 0, (0.5 * Math.abs(f)) / 400e3); if (!sel) a = f ? 1 : 0.22; }
      level[id] = (level[id] ?? 0) + (e - (level[id] ?? 0)) * k; alpha[id] = (alpha[id] ?? 1) + (a - (alpha[id] ?? 1)) * k; if (Math.abs(e - level[id]) > 0.004 || Math.abs(a - alpha[id]) > 0.004) moving = true;
      for (const m of mats[id]) { m.emissive.copy(f > 0 ? TENSION : PRESS); m.emissiveIntensity = level[id]; m.opacity = alpha[id]; m.depthWrite = alpha[id] > 0.6; }
    }
    return moving;
  };

  // ---------- Motion: retraction and the landing impact ----------
  let goal: number | null = null, impact: { t0: number; out: ReturnType<typeof drop>['out'] } | null = null, load = 0;
  const axleAt = (c: number) => pose(0, c)!.axle[1];
  const settle = () => { comp = strutExtended; lift = 0; load = data.staticMain; fScale = 0; };
  const land = (vs: number) => {
    goal = null; travel = 0; roll = 0; if (o.reduced) { settle(); wake(); return; }
    loadCase = cases.find((c) => c.id === 'landing')!; impact = { t0: performance.now() + 650, out: drop(vs).out }; if (sel) select(null); wake();
  };
  const SLOW = 7;
  const stepImpact = (now: number) => {
    const im = impact!, t = (now - im.t0) / 1000 / SLOW, last = im.out[im.out.length - 1];
    if (t < 0) { comp = 0; lift = data.tyreR - axleAt(0) + -t * SLOW * 0.55; load = 0; roll = 0; }
    else if (t <= last.t) { const x = im.out[Math.min(im.out.length - 1, Math.round(t / 0.002))]; comp = Math.min(0.4, x.s); lift = data.tyreR - x.Ft / tyreK - axleAt(comp); load = x.Ft; roll = -t * 22; }
    else { const u = Math.min(1, (t - last.t) / 0.22), s = u * u * (3 - 2 * u); comp = last.s + (strutExtended - last.s) * s; const f = last.Ft + (data.staticMain - last.Ft) * s; lift = (data.tyreR - f / tyreK - axleAt(comp)) * (1 - s); load = f; if (u >= 1) { impact = null; settle(); loadCase = null; } }
    fScale = load / cases[1].V;
  };

  // ---------- Loop: runs only while something changes and the viewer is on screen ----------
  const marks = new Map<string, HTMLElement>(); host.querySelectorAll<HTMLElement>('[data-mark]').forEach((m) => marks.set(m.dataset.mark!, m));
  const proj = new T.Vector3(); let visible = true, raf = 0, last = 0, W = 0, H = 0, quiet = 0;
  const wake = () => { quiet = 0; if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  // Slow graphics: first drop the glow pass and the pixel ratio, then stop the idle turn
  let slow = 0, tier = 0;
  const ease = (gap: number) => { if (gap < 400) slow = slow * 0.9 + gap * 0.1; if (slow < 48 || tier > 1) return; slow = 0; tier++; if (tier === 1) { composer?.dispose(); composer = null; bloom = null; renderer.setPixelRatio(1); renderer.setSize(W, H); } else ctl.autoRotate = false; };
  const frame = (now: number) => {
    if (last && quiet === 0) ease(now - last);
    raf = 0; const dt = Math.min(0.05, (now - last) / 1000); last = now; let busy = false;
    if (impact) { stepImpact(now); busy = true; }
    if (goal !== null) { const s = Math.sign(goal - travel) * dt * 0.24; travel = Math.abs(goal - travel) <= Math.abs(s) || o.reduced ? goal : travel + s; if (travel === goal) goal = null; busy = true; }
    place(); if (busy && sel && !move) ctl.target.lerp(anchors[sel], 0.12);
    if (!sel && !move) { const y = homeT.y + 0.85 * travel - ctl.target.y, x = homeT.x + 0.35 * travel - ctl.target.x; ctl.target.x += x; ctl.target.y += y; cam.position.x += x; cam.position.y += y; }
    if (move) { const u = Math.min(1, (now - move.t0) / 950), s = 1 - (1 - u) ** 4; cam.position.lerpVectors(move.p0, move.p1, s); ctl.target.lerpVectors(move.q0, move.q1, s); if (u >= 1) move = null; busy = true; }
    const drift = ctl.update(dt), fading = paint(now, dt);
    if (bloom) bloom.strength += ((sel || hov || loadCase ? 0.4 : 0.1) - bloom.strength) * 0.15;
    if (composer) composer.render(); else renderer.render(scene, cam);
    for (const [id, m] of marks) { proj.copy(anchors[id]).project(cam); m.style.transform = `translate(${((proj.x + 1) / 2) * W}px, ${((1 - proj.y) / 2) * H}px)`; m.classList.toggle('flip', proj.x > 0.35); }
    o.onFrame({ travel, load, busy: !!impact || goal !== null });
    if (busy || drift || fading || ctl.autoRotate || (sel && !o.reduced)) quiet = 0; else quiet++;
    if (quiet < 4 && visible) raf = requestAnimationFrame(frame);
  };
  const size = () => {
    W = host.clientWidth; H = host.clientHeight; if (!W || !H) return; const first = !cam.userData.set; cam.aspect = W / H; cam.updateProjectionMatrix(); renderer.setSize(W, H); composer?.setSize(W, H);
    if (first || (!sel && !move)) { const d = first ? homeDir : cam.position.clone().sub(ctl.target).normalize(); ctl.target.copy(homeT); cam.position.copy(homeT).addScaledVector(d, homeDist()); cam.userData.set = true; } wake();
  };
  if (!small) { const rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 }); composer = new EffectComposer(renderer, rt); composer.setPixelRatio(renderer.getPixelRatio()); composer.addPass(new RenderPass(scene, cam)); bloom = new UnrealBloomPass(new T.Vector2(256, 256), 0.42, 0.5, 0.82); composer.addPass(bloom); composer.addPass(new OutputPass()); }
  settle(); place(); new ResizeObserver(size).observe(host); size();
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake(); }).observe(host);
  ctl.addEventListener('change', () => wake());
  canvas.addEventListener('webglcontextlost', () => host.classList.add('failed'));

  return {
    select, land,
    travelTo: (v: number) => { impact = null; settle(); if (loadCase) loadCase = null; goal = v; ctl.autoRotate = false; wake(); },
    setTravel: (v: number) => { impact = null; settle(); loadCase = null; goal = null; travel = v; ctl.autoRotate = false; wake(); },
    setCase: (id: string | null) => { impact = null; goal = null; settle(); if (id) travel = 0; loadCase = cases.find((c) => c.id === id) ?? null; if (id && sel) select(null); wake(); },
    zoomBy: (f: number) => { zoom = Math.min(1.8, Math.max(0.45, zoom * f)); const d = cam.position.clone().sub(ctl.target), base = sel ? zoomFor[sel] : homeDist(); fly(d.normalize(), ctl.target.clone(), base * zoom); },
    get travel() { return travel; },
  };
}
