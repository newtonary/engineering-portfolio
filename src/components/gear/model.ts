// One source for every number on the landing gear page and in the 3D model.
// Side view, metres. x is positive aft, y is height above the ground with the airplane at rest.
// Published inputs carry their source. Everything marked "assumed" is a choice made for this study.
export type P = [number, number];
const { cos, sin, hypot, atan2, acos, PI, max, min, abs } = Math;
export const deg = (r: number) => (r * 180) / PI;
const lb = 4.4482216, inch = 0.0254, g = 9.80665;

export const data = {
  mlw: 28123,          // kg, maximum landing weight, EASA.IM.A.191
  mtow: 29574,         // kg, same source
  staticMain: 30169 * lb, // N per main gear at 64,700 lb taxi weight, airport planning manual fig. 7-2
  brakeH: 24135 * lb,  // N per main gear, instantaneous braking at friction 0.8, same figure
  tyreRated: 16500 * lb, tyreBottom: 44550 * lb, tyrePsi: 145, // 34x10.75-16, 16 ply, Goodyear data book
  tyreR: (34 * inch) / 2, tyreLoadedR: 14.3 * inch, wheelSpacing: 19.54 * inch,
  imbalance: 6.5 * 0.45359237 * 12 * inch, // kg m, TSB A14W0177
  rpmResonance: 1215, rpmTest: 1350,
};

// ---------- Retraction linkage ----------
// Pivot positions scaled from a side-on photograph with the tyre as the ruler. Assumed to about 50 mm.
export const pivots = {
  O2: [-0.24, 3.04] as P,   // yoke to nacelle
  A: [-0.36, 2.3] as P,     // yoke to shock strut
  B: [-0.13, 0.66] as P,    // shock strut to drag strut
  O4: [-1.5, 2.36] as P,    // drag strut to forward wheel well
  C: [-0.34, 2.46] as P,    // stabilizer brace to yoke
  O6: [-1.42, 2.8] as P,    // stabilizer brace to forward wheel well
};
export const strutExtended = 0.33; // m, axle travel from the parked position to full extension (assumed)
export const stroke = 0.4;        // m, usable strut stroke (assumed; TSB tests reached 11.8 in, 0.30 m)
const d = (p: P, q: P) => hypot(p[0] - q[0], p[1] - q[1]);
export const links = { ground: d(pivots.O2, pivots.O4), yoke: d(pivots.O2, pivots.A), strut: d(pivots.A, pivots.B), drag: d(pivots.O4, pivots.B) };
export type Links = typeof links;

export function grashof(l: Links) {
  const e = (Object.entries(l) as [keyof Links, number][]).sort((a, b) => a[1] - b[1]);
  const margin = e[1][1] + e[2][1] - e[0][1] - e[3][1];
  const s = e[0][0];
  const kind = margin < 0 ? 'Triple rocker (non-Grashof)' : s === 'ground' ? 'Double crank' : s === 'strut' ? 'Double rocker (Grashof)' : s === 'yoke' ? 'Crank rocker, yoke is the crank' : 'Crank rocker, drag strut is the crank';
  return { margin, shortest: s, longest: e[3][0], kind };
}
/** Circle intersection. side picks the assembly branch. */
export function meet(p: P, r: number, q: P, s: number, side: 1 | -1): P | null {
  const D = d(p, q), a = (r * r - s * s + D * D) / (2 * D), h2 = r * r - a * a;
  if (h2 < -1e-9) return null;
  const h = Math.sqrt(max(0, h2)), ux = (q[0] - p[0]) / D, uy = (q[1] - p[1]) / D;
  return [p[0] + a * ux - side * h * uy, p[1] + a * uy + side * h * ux];
}
export const yokeDown = atan2(pivots.A[1] - pivots.O2[1], pivots.A[0] - pivots.O2[0]);
const rot = (p: P, o: P, t: number): P => [o[0] + (p[0] - o[0]) * cos(t) - (p[1] - o[1]) * sin(t), o[1] + (p[0] - o[0]) * sin(t) + (p[1] - o[1]) * cos(t)];
const branch = (() => { const { O4, A, B } = pivots; const m = meet(A, links.strut, O4, links.drag, 1)!; return (d(m, B) < 1e-6 ? 1 : -1) as 1 | -1; })();
export const sweep = -1.33;         // rad the yoke turns, forward and up, from down to stowed
/** Axle in the strut frame: along A-B and offset, for the parked gear. */
const axle0: P = [0, data.tyreLoadedR];

export function pose(t: number, compression = 0) {
  // t is the yoke rotation from the down position, compression is axle travel from full extension
  const { O2, O4, A, B } = pivots, a = rot(A, O2, t), b = meet(a, links.strut, O4, links.drag, branch);
  if (!b) return null;
  const th0 = atan2(B[1] - A[1], B[0] - A[0]), th = atan2(b[1] - a[1], b[0] - a[0]), turn = th - th0;
  const ux = cos(th0), uy = sin(th0), k = strutExtended - compression;
  const axle = rot([axle0[0] + ux * k, axle0[1] + uy * k], A, turn);
  const w: P = [axle[0] + a[0] - A[0], axle[1] + a[1] - A[1]];
  const c = rot(pivots.C, O2, t);
  // angle between coupler and output link
  const v1 = [a[0] - b[0], a[1] - b[1]], v2 = [O4[0] - b[0], O4[1] - b[1]];
  const mu = acos((v1[0] * v2[0] + v1[1] * v2[1]) / (links.strut * links.drag));
  return { t, a, b, c, axle: w, turn, mu: min(mu, PI - mu), muRaw: mu };
}
export type Pose = NonNullable<ReturnType<typeof pose>>;

// Stabilizer brace: two links, forward wheel well to yoke, folding upward (TSB A14W0177).
const span = d(pivots.C, pivots.O6);
export const lockOffset = 0.006;   // m the knee sits past the straight line when locked (assumed)
export const brace = { fwd: 0.56, aft: 0 };
brace.aft = (() => { // sets the aft link so the knee sits lockOffset over centre
  const a = Math.sqrt(brace.fwd ** 2 - lockOffset ** 2); return hypot(span - a, lockOffset);
})();
export function knee(c: P, side: 1 | -1) { return meet(pivots.O6, brace.fwd, c, brace.aft, side); }

// Retraction actuator. The Danish report puts the cylinder on the yoke cross beam and the rod end on top of the strut.
// Lever lengths and angles are assumed. Shortening it folds the gear.
export const actuator = { onYoke: 0.5, onStrut: 0.16, yokeAngle: 1.92, strutAngle: -1.04 };
export function actuatorEnds(p: Pose) {
  const { onYoke: y, onStrut: s, yokeAngle: a, strutAngle: b } = actuator;
  const G: P = [p.a[0] + y * cos(a + p.t), p.a[1] + y * sin(a + p.t)], H: P = [p.a[0] + s * cos(b + p.turn), p.a[1] + s * sin(b + p.turn)];
  return { G, H, length: d(G, H) };
}
export const gearMass = 420; // kg moved per side, assumed: 260 kg at the axle and 160 kg at mid strut
/** Actuator pull needed to hold the gear against gravity at yoke angle t, by virtual work. */
export function actuatorPull(t: number) {
  const h = 1e-4, e = (u: number) => { const p = pose(u)!; return { W: g * (260 * p.axle[1] + 160 * (p.a[1] + p.b[1]) / 2), L: actuatorEnds(p).length }; };
  const p = e(t - h), q = e(t + h); return -(p.W - q.W) / (p.L - q.L);
}

// ---------- Static forces ----------
/** Ground force on the wheel (drag aft positive, up positive) to member forces. Strut and yoke are one frame on two pins.
 *  Yoke and strut are separate bodies pinned at A, and the yoke is held by the brace. Tension positive. */
export function forces(R: P, at: P, t = 0) {
  const p = pose(t)!; const u = (p1: P, p2: P): P => { const L = d(p1, p2); return [(p2[0] - p1[0]) / L, (p2[1] - p1[1]) / L]; };
  // Strut: moments about A. Drag strut pulls B toward O4 when in tension.
  const uD = u(p.b, pivots.O4), rB: P = [p.b[0] - p.a[0], p.b[1] - p.a[1]], rW: P = [at[0] - p.a[0], at[1] - p.a[1]];
  const x = (r: P, f: P) => r[0] * f[1] - r[1] * f[0];
  const drag = -x(rW, R) / x(rB, uD);
  const onA: P = [R[0] + drag * uD[0], R[1] + drag * uD[1]]; // force the strut passes to the yoke at A
  // Yoke: moments about O2. Brace pulls C toward O6 when in tension.
  const uB = u(p.c, pivots.O6), rA: P = [p.a[0] - pivots.O2[0], p.a[1] - pivots.O2[1]], rC: P = [p.c[0] - pivots.O2[0], p.c[1] - pivots.O2[1]];
  const br = -x(rA, onA) / x(rC, uB);
  const O2: P = [onA[0] + br * uB[0], onA[1] + br * uB[1]];
  // bending in the strut at B from the wheel side
  const ax = u(p.b, p.a), mB = abs(x([at[0] - p.b[0], at[1] - p.b[1]], R));
  return { drag, brace: br, A: onA, O2, axial: R[0] * ax[0] + R[1] * ax[1], mB };
}

// ---------- Shock strut ----------
// Sized with the preliminary rules in Chai and Mason (1996): 1,500 psi static, 4:1 static to extended, 3:1 compressed to static.
const psi = 6894.757;
export const perGear = (data.mlw * g) / 2; // N, two-point landing, all weight on the mains
export const strut = (() => {
  const Ps = 1500 * psi, area = data.staticMain / Ps, dia = Math.sqrt((4 * area) / PI);
  return { Ps, area, dia, P0: Ps / 4, Pc: Ps * 3, n: 1.1, S: stroke, V0: (area * stroke * 12) / 11 }; // isothermal 12:1 over the stroke
})();
export const tyreK = (2 * data.tyreRated) / (data.tyreR - data.tyreLoadedR); // N/m for the pair, linear from the rated-load radius
export function airForce(s: number, n = strut.n) {
  const V = strut.V0 - strut.area * s; return strut.P0 * strut.area * (strut.V0 / V) ** n;
}
export const statLoadStroke = (W: number) => strut.V0 / strut.area * (1 - strut.P0 * strut.area / W); // isothermal
/** Orifice damping, F = C v^2. C is chosen so 10 ft/s stays under a gear load factor of 1.5 and 12 ft/s stays inside the stroke. */
export const damp = { C: 30000, rebound: 6 };
/** Two-mass drop: sprung mass, strut, unsprung mass, tyre. Lift equals weight, as 14 CFR 25.473 allows. */
export function drop(vs: number, C = damp.C, n = strut.n, mu = 260, kT = tyreK) {
  const M = data.mlw / 2 - mu, dt = 1e-4; // mu: 260 kg of wheels, tyres, brakes and piston (assumed)
  let z1 = 0, z2 = 0, v1 = vs, v2 = vs, t = 0; const out: { t: number; s: number; F: number; Ft: number; v: number }[] = [];
  let Fmax = 0, smax = 0, ftmax = 0, E = 0, sPrev = 0;
  for (let i = 0; t < 0.6; i++, t += dt) {
    const s = max(0, z1 - z2), v = v1 - v2, Ft = max(0, kT * z2);
    let F = airForce(min(s, strut.S - 1e-4), n) + (v > 0 ? C : C * damp.rebound) * v * abs(v);
    if (s > strut.S) F += 6e7 * (s - strut.S);
    // strut stays at full extension until the preload is exceeded
    if (s <= 0 && v <= 0) F = min(F, strut.P0 * strut.area);
    const free = s > 0 || Ft - (Ft / (M + mu)) * mu > strut.P0 * strut.area;
    if (free) { v1 += (-F / M) * dt; v2 += ((F - Ft) / mu) * dt; }
    else { const a = -Ft / (M + mu); v1 += a * dt; v2 = v1; F = -a * M; }
    z1 += v1 * dt; z2 += v2 * dt; if (z1 < z2) { z1 = z2; const vm = (M * v1 + mu * v2) / (M + mu); v1 = v2 = vm; }
    if (s > sPrev) E += F * (s - sPrev); sPrev = max(s, sPrev);
    Fmax = max(Fmax, F); smax = max(smax, s); ftmax = max(ftmax, Ft);
    if (i % 20 === 0) out.push({ t, s, F, Ft, v });
    if (v1 < -0.3) break;
  }
  return { out, Fmax, smax, ftmax, eff: E / (Fmax * smax), n: ftmax / perGear, bottomed: smax >= strut.S, E };
}

// ---------- Two failure cases ----------

export const vWheel = (rpm: number) => (rpm * 2 * PI) / 60;
export const imbalanceForce = data.imbalance * vWheel(data.rpmResonance) ** 2;
export const rollingR = (118 * 0.514444) / vWheel(data.rpmTest);

// ---------- Load cases, sections and derived checks used in the article ----------
export const landing = drop(3.048), reserve = drop(3.658);
const hub: P = [0, data.tyreLoadedR], W = data.staticMain, V = landing.ftmax;
/** Wheel spin-up at touchdown: friction 0.8 acts until the tyres reach runway speed at 118 kt.
 *  I is the polar inertia of both wheels, tyres and rotors (assumed 11 kg m2, checked at 8 and 14). */
export const wheelInertia = 11;
export function spinUp(I = wheelInertia) {
  let w = 0; const v = 118 * 0.514444, r = v / vWheel(data.rpmTest);
  for (const p of landing.out) { w += ((0.8 * p.Ft * (data.tyreR - p.Ft / tyreK)) / I) * 0.002; if (w * r >= v) return { t: p.t, V: p.Ft, H: 0.8 * p.Ft }; }
  throw new Error('wheels never reach runway speed');
}
const su = spinUp();
export const cases = [
  { id: 'parked', name: 'Parked at taxi weight', V: W, H: 0, at: hub },
  { id: 'landing', name: 'Landing at 10 ft/s, 25% drag', V, H: 0.25 * V, at: hub },
  { id: 'spinup', name: 'Wheel spin-up, friction 0.8', V: su.V, H: su.H, at: hub },
  { id: 'braking', name: 'Hard braking, friction 0.8', V: W, H: data.brakeH, at: [0, 0] as P },
  { id: 'springback', name: 'Springback, 25% forward', V, H: -0.25 * V, at: hub },
].map((c) => ({ ...c, ...forces([c.H, c.V], c.at) }));
const tube = (D: number, w: number) => { const i = D - 2 * w; return { A: (PI / 4) * (D ** 2 - i ** 2), I: (PI / 64) * (D ** 4 - i ** 4), Z: ((PI / 32) * (D ** 4 - i ** 4)) / D }; };
export const steel = { E: 205e9, Ftu: 1930e6 }; // 300M, typical handbook ultimate strength
export const sections = { cylinder: { D: 0.19, w: 0.014 }, axle: { D: 0.1, w: 0.016 }, dragStrut: { D: 0.09, w: 0.008 }, braceLink: { D: 0.075, w: 0.009 } };
const by = (id: string) => cases.find((c) => c.id === id)!;
export const stress = (() => {
  const cy = tube(sections.cylinder.D, sections.cylinder.w), ax = tube(sections.axle.D, sections.axle.w), ds = tube(sections.dragStrut.D, sections.dragStrut.w), br = tube(sections.braceLink.D, sections.braceLink.w);
  const euler = (I: number, L: number) => (PI ** 2 * steel.E * I) / L ** 2;
  return {
    cylinder: { M: by('braking').mB, s: by('braking').mB / cy.Z + by('braking').axial / cy.A },
    axle: { M: ((V / 2) * data.wheelSpacing) / 2, s: ((V / 2) * data.wheelSpacing) / 2 / ax.Z },
    drag: { F: by('spinup').drag, s: by('spinup').drag / ds.A, Pcr: euler(ds.I, links.drag) },
    brace: { F: by('spinup').brace, s: -by('spinup').brace / br.A, Pcr: euler(br.I, brace.fwd) },
    hoop: { p: landing.Fmax / strut.area, s: ((landing.Fmax / strut.area) * (sections.cylinder.D - 2 * sections.cylinder.w)) / (2 * sections.cylinder.w) },
  };
})();
/** Push at the brace knee from an end load, for a knee sitting h off the straight line. */
export const kneePush = (F: number, h = lockOffset) => abs(F) * h * (1 / brace.fwd + 1 / brace.aft);
/** Actuator compression if the brace is open and the ground carries load V on the wheel. */
export function openBracePush(Vw: number) {
  const h = 1e-4, a = pose(0, strutExtended)!, b = pose(-h, strutExtended)!;
  return (Vw * (b.axle[1] - a.axle[1])) / (actuatorEnds(a).length - actuatorEnds(b).length);
}
export const brakeEnergy = (0.5 * data.mlw * (118 * 0.514444) ** 2) / 4; // J per wheel from 118 kt, brakes alone

// ---------- Cross-checks: each one reaches a result above by a different route ----------
const inLb = (v: number) => v / lb;
export const checks = (() => {
  const c = landing, S = c.smax, zt = c.ftmax / tyreK, m = data.mlw / 2, v = 3.048;
  // 1. Work-energy with handbook efficiencies (0.8 strut, 0.47 tyre) instead of integration
  const nEnergy = v ** 2 / (2 * g * (0.8 * S + 0.47 * zt));
  // 2. Impulse-momentum: mean ground force over the time to stop the airplane
  const top = c.out.reduce((a, b) => (b.s > a.s ? b : a)), mean = (m * v) / top.t;
  // 3. Peak load with other inputs
  const F = (C = damp.C, n = strut.n, mu = 260, k = tyreK) => drop(v, C, n, mu, k).Fmax;
  // 4. Brace force by virtual work, using only the kinematics
  const vw = (H: number, V: number, at: P) => { const h = 1e-5, q = (t: number) => { const p = pose(t, strutExtended)!; const w = rot(at, pivots.A, p.turn); return { x: w[0] + p.a[0] - pivots.A[0], y: w[1] + p.a[1] - pivots.A[1], L: d(p.c, pivots.O6) }; }; const a = q(h), b = q(-h); return (H * (a.x - b.x) + V * (a.y - b.y)) / (a.L - b.L); };
  // 5. Pivot error of 50 mm carried into the braking loads
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, dr: number[] = [], br: number[] = [];
  for (let i = 0; i < 4000; i++) { const p = Object.fromEntries(Object.entries(pivots).map(([k, q]) => [k, q.map((u) => u + (rnd() - 0.5) * 0.1)])) as typeof pivots; const f = frame(p, [data.brakeH, W], [0, 0]); dr.push(f.drag); br.push(f.brace); }
  const band = (a: number[]) => { a.sort((x, y) => x - y); return [a[Math.floor(a.length * 0.05)], a[Math.floor(a.length * 0.95)]]; };
  // 6. Wheel spin-up: friction 0.8 until the tyre reaches runway speed at 118 kt
  const spin = (I: number) => { const q = spinUp(I); return { ...q, ...forces([q.H, q.V], hub) }; };
  // Forward load at which the brace would go from compression to tension, as a share of the vertical load
  const b0 = forces([0, 1], hub).brace, b1 = forces([-1, 1], hub).brace, flip = b0 / (b0 - b1);
  // 7. Tyre: straight-line stiffness carried to the published flat-tyre radius
  const bottom = (data.tyreRated * (data.tyreR - 10.5 * inch)) / (data.tyreR - data.tyreLoadedR);
  const dz = W / 2 / (tyreK / 2);
  const patch = { pressure: W / 2 / (141 * psi), shape: 2.3 * dz * Math.sqrt(2 * data.tyreR * 10.45 * inch) };
  const ri = sections.cylinder.D / 2 - sections.cylinder.w, ro = sections.cylinder.D / 2;
  const lame = (stress.hoop.p * (ro ** 2 + ri ** 2)) / (ro ** 2 - ri ** 2);
  return { flip, nEnergy, tStop: top.t, mean, F, vw, drag: band(dr), brace: band(br), spin, bottomLb: inLb(bottom), patch, lame, dz };
})();
/** Plane-frame forces for any set of pivots, solved as a 2 x 2 system. Used to carry pivot error through. */
export function frame(p: typeof pivots, R: P, at: P) {
  const u = (a: P, b: P): P => { const L = d(a, b); return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; }, x = (o: P, r: P, f: P) => (r[0] - o[0]) * f[1] - (r[1] - o[1]) * f[0];
  const uD = u(p.B, p.O4), uB = u(p.C, p.O6); // unknowns: drag strut, brace. Moments of the strut about A, then of the whole gear about O2
  const drag = -x(p.A, at, R) / x(p.A, p.B, uD), brace = -(x(p.O2, at, R) + drag * x(p.O2, p.B, uD)) / x(p.O2, p.C, uB);
  return { drag, brace };
}
