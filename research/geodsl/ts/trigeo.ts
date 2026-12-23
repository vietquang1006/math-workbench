/**
 * trigeo — triangle centres, lines, circles and triangles from coordinates only.
 *
 * Closed-form formulas (barycentric coordinates, line intersections, square roots).
 * No solver, no iteration. Same functions and names as trigeo.py in the prototype engine.
 *
 * Conventions
 *   a = BC, b = CA, c = AB; s = semiperimeter; S = 2 * area; SA = (b² + c² − a²)/2 (Conway)
 *   Vertex functions act at the FIRST vertex: humptyPoint(A, B, C) is the A-Humpty point,
 *   excenter(A, B, C) is the excentre opposite A. Rotate the arguments for B or C.
 *   bisector(P, V, Q) is the bisector of angle PVQ (vertex in the middle).
 *   A function throws Degenerate when the object does not exist.
 */

export type Pt = readonly [number, number];
export interface Line { p: Pt; d: Pt }        // point and unit direction
export interface Circle { c: Pt; r: number }  // centre and radius
export type Tri = [Pt, Pt, Pt];

export class Degenerate extends Error {
  constructor(msg: string) { super(msg); this.name = 'Degenerate'; }
}

// ------------------------------------------------------------------ vector helpers
export const pt = (x: number, y: number): Pt => [x, y];
const add = (u: Pt, v: Pt): Pt => [u[0] + v[0], u[1] + v[1]];
const sub = (u: Pt, v: Pt): Pt => [u[0] - v[0], u[1] - v[1]];
const mul = (k: number, u: Pt): Pt => [k * u[0], k * u[1]];
export const dot = (u: Pt, v: Pt): number => u[0] * v[0] + u[1] * v[1];
export const cross = (u: Pt, v: Pt): number => u[0] * v[1] - u[1] * v[0];
export const norm = (u: Pt): number => Math.hypot(u[0], u[1]);
export const rot90 = (u: Pt): Pt => [-u[1], u[0]];
export const dist = (u: Pt, v: Pt): number => norm(sub(u, v));
export function unit(u: Pt): Pt {
  const n = norm(u);
  if (n < 1e-14) throw new Degenerate('zero-length direction');
  return [u[0] / n, u[1] / n];
}
const mid = (u: Pt, v: Pt): Pt => [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2];

export const lineThrough = (P: Pt, Q: Pt): Line => ({ p: P, d: unit(sub(Q, P)) });

export function intersectLines(l1: Line, l2: Line): Pt {
  const den = cross(l1.d, l2.d);
  if (Math.abs(den) < 1e-13) throw new Degenerate('parallel lines');
  const t = cross(sub(l2.p, l1.p), l2.d) / den;
  return add(l1.p, mul(t, l1.d));
}
export const foot = (P: Pt, l: Line): Pt => add(l.p, mul(dot(sub(P, l.p), l.d), l.d));
export const reflectPoint = (P: Pt, l: Line): Pt => sub(mul(2, foot(P, l)), P);

// ------------------------------------------------------------------ triangle data
export const sides = (A: Pt, B: Pt, C: Pt): [number, number, number] => [dist(B, C), dist(C, A), dist(A, B)];
export const signedArea = (A: Pt, B: Pt, C: Pt): number => cross(sub(B, A), sub(C, A)) / 2;

function checkTriangle(A: Pt, B: Pt, C: Pt): void {
  const m = Math.max(...sides(A, B, C));
  if (Math.abs(signedArea(A, B, C)) < 1e-12 * m * m) throw new Degenerate('collinear vertices');
}

function conway(A: Pt, B: Pt, C: Pt) {
  const [a, b, c] = sides(A, B, C);
  return { a, b, c, SA: (b * b + c * c - a * a) / 2, SB: (c * c + a * a - b * b) / 2,
           SC: (a * a + b * b - c * c) / 2, S: 2 * Math.abs(signedArea(A, B, C)) };
}

export function fromBary(A: Pt, B: Pt, C: Pt, u: number, v: number, w: number): Pt {
  const s = u + v + w;
  if (Math.abs(s) < 1e-12 * (Math.abs(u) + Math.abs(v) + Math.abs(w))) throw new Degenerate('point at infinity');
  return [(u * A[0] + v * B[0] + w * C[0]) / s, (u * A[1] + v * B[1] + w * C[1]) / s];
}

/** Signed normalised barycentric coordinates of P. */
export function toBary(P: Pt, A: Pt, B: Pt, C: Pt): [number, number, number] {
  const T = signedArea(A, B, C);
  return [signedArea(P, B, C) / T, signedArea(A, P, C) / T, signedArea(A, B, P) / T];
}

export function angles(A: Pt, B: Pt, C: Pt): [number, number, number] {
  const ang = (P: Pt, V: Pt, Q: Pt) => Math.acos(Math.max(-1, Math.min(1, dot(unit(sub(P, V)), unit(sub(Q, V))))));
  return [ang(B, A, C), ang(C, B, A), ang(A, C, B)];
}

// ------------------------------------------------------------------ classical centres
export const centroid = (A: Pt, B: Pt, C: Pt): Pt => [(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3]; // X(2)

export function incenter(A: Pt, B: Pt, C: Pt): Pt { const [a, b, c] = sides(A, B, C); return fromBary(A, B, C, a, b, c); } // X(1)

export function circumcenter(A: Pt, B: Pt, C: Pt): Pt {                                     // X(3)
  checkTriangle(A, B, C);
  const { a, b, c, SA, SB, SC } = conway(A, B, C);
  return fromBary(A, B, C, a * a * SA, b * b * SB, c * c * SC);
}
export const orthocenter = (A: Pt, B: Pt, C: Pt): Pt => sub(add(add(A, B), C), mul(2, circumcenter(A, B, C))); // X(4)
export const ninePointCenter = (A: Pt, B: Pt, C: Pt): Pt => mid(circumcenter(A, B, C), orthocenter(A, B, C));   // X(5)

export function symmedianPoint(A: Pt, B: Pt, C: Pt): Pt {                                   // X(6) Lemoine
  const [a, b, c] = sides(A, B, C); return fromBary(A, B, C, a * a, b * b, c * c);
}
export const lemoinePoint = symmedianPoint;

export function gergonnePoint(A: Pt, B: Pt, C: Pt): Pt {                                    // X(7)
  const [a, b, c] = sides(A, B, C); const s = (a + b + c) / 2;
  return fromBary(A, B, C, 1 / (s - a), 1 / (s - b), 1 / (s - c));
}
export function nagelPoint(A: Pt, B: Pt, C: Pt): Pt {                                       // X(8)
  const [a, b, c] = sides(A, B, C); const s = (a + b + c) / 2;
  return fromBary(A, B, C, s - a, s - b, s - c);
}
export function mittenpunkt(A: Pt, B: Pt, C: Pt): Pt {                                      // X(9)
  const [a, b, c] = sides(A, B, C); const s = (a + b + c) / 2;
  return fromBary(A, B, C, a * (s - a), b * (s - b), c * (s - c));
}
export function spiekerCenter(A: Pt, B: Pt, C: Pt): Pt {                                    // X(10)
  const [a, b, c] = sides(A, B, C); return fromBary(A, B, C, b + c, c + a, a + b);
}

/** X(11): the incircle touches the nine-point circle here. */
export function feuerbachPoint(A: Pt, B: Pt, C: Pt): Pt {
  const { c: I, r } = incircle(A, B, C); const N = ninePointCenter(A, B, C);
  if (dist(I, N) < 1e-12 * r) throw new Degenerate('equilateral triangle: incircle = nine-point circle');
  return add(I, mul(r, unit(sub(I, N))));
}
/** The excircle opposite A touches the nine-point circle here. */
export function exFeuerbachPoint(A: Pt, B: Pt, C: Pt): Pt {
  const J = excenter(A, B, C); const n = ninePointCircle(A, B, C);
  return add(n.c, mul(n.r, unit(sub(J, n.c))));
}

export function fermatPoint(A: Pt, B: Pt, C: Pt, second = false): Pt {                      // X(13), X(14)
  const { SA, SB, SC, S } = conway(A, B, C); const k = Math.sqrt(3); const sg = second ? -1 : 1;
  return fromBary(A, B, C, 1 / (k * SA + sg * S), 1 / (k * SB + sg * S), 1 / (k * SC + sg * S));
}
export function isodynamicPoint(A: Pt, B: Pt, C: Pt, second = false): Pt {                  // X(15), X(16)
  const [a, b, c] = sides(A, B, C); const [al, be, ga] = angles(A, B, C); const sg = second ? -1 : 1;
  const f = (x: number, t: number) => x * Math.sin(t + sg * Math.PI / 3);
  return fromBary(A, B, C, f(a, al), f(b, be), f(c, ga));
}

/** Apex of the equilateral triangle on PQ, on the side of line PQ away from `awayFrom`. */
export function equilateralApex(P: Pt, Q: Pt, awayFrom: Pt): Pt {
  const M = mid(P, Q); const h = mul(Math.sqrt(3) / 2, rot90(sub(Q, P)));
  const X1 = add(M, h), X2 = sub(M, h);
  return cross(sub(Q, P), sub(X1, P)) * cross(sub(Q, P), sub(awayFrom, P)) < 0 ? X1 : X2;
}
/** X(17) (outward equilateral triangles) or X(18) (inward). */
export function napoleonPoint(A: Pt, B: Pt, C: Pt, second = false): Pt {
  const centre = (P: Pt, Q: Pt, R: Pt): Pt => {
    let apex = equilateralApex(P, Q, R);
    if (second) apex = reflectPoint(apex, lineThrough(P, Q));
    return [(P[0] + Q[0] + apex[0]) / 3, (P[1] + Q[1] + apex[1]) / 3];
  };
  return intersectLines(lineThrough(A, centre(B, C, A)), lineThrough(B, centre(C, A, B)));
}

export const deLongchampsPoint = (A: Pt, B: Pt, C: Pt): Pt => sub(mul(2, circumcenter(A, B, C)), orthocenter(A, B, C)); // X(20)

/** X(21): common point of the Euler lines of ABC, IBC, ICA, IAB. */
export function schifflerPoint(A: Pt, B: Pt, C: Pt): Pt {
  const [a, b, c] = sides(A, B, C);
  const f = (a: number, b: number, c: number) => a / (b * (a * a + c * c - b * b) + c * (a * a + b * b - c * c));
  return fromBary(A, B, C, f(a, b, c), f(b, c, a), f(c, a, b));
}
export const bevanPoint = (A: Pt, B: Pt, C: Pt): Pt => sub(mul(2, circumcenter(A, B, C)), incenter(A, B, C)); // X(40)
export const kosnitaPoint = (A: Pt, B: Pt, C: Pt): Pt => isogonalConjugate(ninePointCenter(A, B, C), A, B, C); // X(54)

export function steinerPoint(A: Pt, B: Pt, C: Pt): Pt {                                     // X(99)
  const [a, b, c] = sides(A, B, C); const d = [b * b - c * c, c * c - a * a, a * a - b * b];
  if (Math.min(...d.map(Math.abs)) < 1e-12 * Math.max(a, b, c) ** 2) throw new Degenerate('isosceles triangle: Steiner point at a vertex');
  return fromBary(A, B, C, 1 / d[0], 1 / d[1], 1 / d[2]);
}
export const tarryPoint = (A: Pt, B: Pt, C: Pt): Pt => sub(mul(2, circumcenter(A, B, C)), steinerPoint(A, B, C)); // X(98)

/** First: angle(PAB) = angle(PBC) = angle(PCA). Second: angle(PAC) = angle(PBA) = angle(PCB). */
export function brocardPoint(A: Pt, B: Pt, C: Pt, second = false): Pt {
  const [a, b, c] = sides(A, B, C); const a2 = a * a, b2 = b * b, c2 = c * c;
  return second ? fromBary(A, B, C, a2 * b2, b2 * c2, c2 * a2) : fromBary(A, B, C, c2 * a2, a2 * b2, b2 * c2);
}

/** Apollonius circle: touches the three excircles and contains them. Centre X(970). */
export function apolloniusCircleEx(A: Pt, B: Pt, C: Pt): Circle {
  const ex = [excircle(A, B, C), excircle(B, C, A), excircle(C, A, B)];
  const J = ex.map(e => e.c), R = ex.map(e => e.r);
  // |X − J_i|² = (ρ − r_i)²; differences are linear: X = X0 + ρ X1
  const m = [1, 2].map(i => [2 * (J[0][0] - J[i][0]), 2 * (J[0][1] - J[i][1])]);
  const r0 = [1, 2].map(i => dot(J[0], J[0]) - dot(J[i], J[i]) - R[0] ** 2 + R[i] ** 2);
  const r1 = [1, 2].map(i => 2 * (R[0] - R[i]));
  const det = m[0][0] * m[1][1] - m[0][1] * m[1][0];
  if (Math.abs(det) < 1e-14) throw new Degenerate('excentres collinear');
  const solve = (v: number[]): Pt => [(v[0] * m[1][1] - m[0][1] * v[1]) / det, (m[0][0] * v[1] - v[0] * m[1][0]) / det];
  const X0 = solve(r0), X1 = solve(r1); const D = sub(X0, J[0]);
  const qa = dot(X1, X1) - 1, qb = 2 * dot(D, X1) + 2 * R[0], qc = dot(D, D) - R[0] ** 2;
  const disc = Math.max(qb * qb - 4 * qa * qc, 0);
  const rho = Math.max((-qb + Math.sqrt(disc)) / (2 * qa), (-qb - Math.sqrt(disc)) / (2 * qa));
  if (rho <= Math.max(...R)) throw new Degenerate('no enclosing circle');
  return { c: add(X0, mul(rho, X1)), r: rho };
}
export const apolloniusCenter = (A: Pt, B: Pt, C: Pt): Pt => apolloniusCircleEx(A, B, C).c;   // X(970)
/** X(181): lines from each vertex to the touch point of the Apollonius circle with the opposite excircle. */
export function apolloniusPoint(A: Pt, B: Pt, C: Pt): Pt {
  const { c: X, r: rho } = apolloniusCircleEx(A, B, C);
  const Ta = add(X, mul(rho, unit(sub(excenter(A, B, C), X))));
  const Tb = add(X, mul(rho, unit(sub(excenter(B, C, A), X))));
  return intersectLines(lineThrough(A, Ta), lineThrough(B, Tb));
}

// ------------------------------------------------------------------ vertex centres and conjugates
export function excenter(A: Pt, B: Pt, C: Pt): Pt { const [a, b, c] = sides(A, B, C); return fromBary(A, B, C, -a, b, c); }

/** A-Humpty point: on the A-median, on circle (BHC); circles through A tangent to BC at B and at C meet here. */
export const humptyPoint = (A: Pt, B: Pt, C: Pt): Pt => foot(orthocenter(A, B, C), lineThrough(A, mid(B, C)));
/** A-Dumpty point: on the A-symmedian, on circle (BOC); midpoint of the symmedian chord. */
export const dumptyPoint = (A: Pt, B: Pt, C: Pt): Pt => foot(circumcenter(A, B, C), symmedian(A, B, C));

export function isogonalConjugate(P: Pt, A: Pt, B: Pt, C: Pt): Pt {
  const [a, b, c] = sides(A, B, C); const [u, v, w] = toBary(P, A, B, C);
  if (Math.min(Math.abs(u), Math.abs(v), Math.abs(w)) < 1e-13) throw new Degenerate('point on a sideline');
  return fromBary(A, B, C, a * a / u, b * b / v, c * c / w);
}
export function isotomicConjugate(P: Pt, A: Pt, B: Pt, C: Pt): Pt {
  const [u, v, w] = toBary(P, A, B, C);
  if (Math.min(Math.abs(u), Math.abs(v), Math.abs(w)) < 1e-13) throw new Degenerate('point on a sideline');
  return fromBary(A, B, C, 1 / u, 1 / v, 1 / w);
}

// ------------------------------------------------------------------ lines
export const bisector = (P: Pt, V: Pt, Q: Pt): Line => ({ p: V, d: unit(add(unit(sub(P, V)), unit(sub(Q, V)))) });
export const extBisector = (P: Pt, V: Pt, Q: Pt): Line => ({ p: V, d: rot90(bisector(P, V, Q).d) });
export const perpBisector = (P: Pt, Q: Pt): Line => ({ p: mid(P, Q), d: unit(rot90(sub(Q, P))) });
export const median = (A: Pt, B: Pt, C: Pt): Line => lineThrough(A, mid(B, C));
export const altitude = (A: Pt, B: Pt, C: Pt): Line => ({ p: A, d: unit(rot90(sub(C, B))) });
export const symmedian = (A: Pt, B: Pt, C: Pt): Line => lineThrough(A, symmedianPoint(A, B, C));
export function eulerLine(A: Pt, B: Pt, C: Pt): Line {
  const O = circumcenter(A, B, C), H = orthocenter(A, B, C);
  if (dist(O, H) < 1e-12 * Math.max(...sides(A, B, C))) throw new Degenerate('equilateral triangle: no Euler line');
  return lineThrough(O, H);
}
export const brocardAxis = (A: Pt, B: Pt, C: Pt): Line => lineThrough(circumcenter(A, B, C), symmedianPoint(A, B, C));
/** Line through the feet of P on the sides (P on the circumcircle). */
export function simsonLine(P: Pt, A: Pt, B: Pt, C: Pt): Line {
  const F = pedalTriangle(P, A, B, C);
  const pairs: [number, number][] = [[0, 1], [0, 2], [1, 2]];
  const [i, j] = pairs.reduce((best, ij) => dist(F[ij[0]], F[ij[1]]) > dist(F[best[0]], F[best[1]]) ? ij : best);
  return lineThrough(F[i], F[j]);
}

// ------------------------------------------------------------------ circles
export function circleThrough(P: Pt, Q: Pt, R: Pt): Circle { const O = circumcenter(P, Q, R); return { c: O, r: dist(P, O) }; }
export const circumcircle = circleThrough;
export function incircle(A: Pt, B: Pt, C: Pt): Circle {
  const [a, b, c] = sides(A, B, C); return { c: incenter(A, B, C), r: Math.abs(signedArea(A, B, C)) / ((a + b + c) / 2) };
}
export function excircle(A: Pt, B: Pt, C: Pt): Circle {
  const [a, b, c] = sides(A, B, C); const s = (a + b + c) / 2;
  return { c: excenter(A, B, C), r: Math.abs(signedArea(A, B, C)) / (s - a) };
}
export const ninePointCircle = (A: Pt, B: Pt, C: Pt): Circle => ({ c: ninePointCenter(A, B, C), r: circumcircle(A, B, C).r / 2 });
export const eulerCircle = ninePointCircle;
export const feuerbachCircle = ninePointCircle;
export const spiekerCircle = (A: Pt, B: Pt, C: Pt): Circle => ({ c: spiekerCenter(A, B, C), r: incircle(A, B, C).r / 2 });
export function brocardCircle(A: Pt, B: Pt, C: Pt): Circle {
  const O = circumcenter(A, B, C), K = symmedianPoint(A, B, C); return { c: mid(O, K), r: dist(O, K) / 2 };
}
/** Locus of X with XP / XQ = k (k > 0, k ≠ 1). */
export function apolloniusCirclePts(P: Pt, Q: Pt, k: number): Circle {
  if (k <= 0 || Math.abs(k - 1) < 1e-12) throw new Degenerate('k = 1 gives the perpendicular bisector');
  return { c: mul(1 / (1 - k * k), sub(P, mul(k * k, Q))), r: k * dist(P, Q) / Math.abs(1 - k * k) };
}
/** A-Apollonius circle: XB / XC = AB / AC; through A and the feet of both bisectors from A. */
export function apolloniusCircle(A: Pt, B: Pt, C: Pt): Circle { const [, b, c] = sides(A, B, C); return apolloniusCirclePts(B, C, c / b); }

function tangentCircleInAngle(A: Pt, B: Pt, C: Pt, external: boolean): Circle {
  const { c: O, r: R } = circumcircle(A, B, C);
  const u1 = unit(sub(B, A)), u2 = unit(sub(C, A)), u = unit(add(u1, u2)); const s = Math.abs(cross(u1, u));
  const sg = external ? 1 : -1;
  const t = 2 * (sg * R * s - dot(u, sub(A, O))) / (1 - s * s);   // |A − O + t u| = R + sg t s, |A − O| = R
  return { c: add(A, mul(t, u)), r: t * s };
}
export const mixtilinearIncircle = (A: Pt, B: Pt, C: Pt): Circle => tangentCircleInAngle(A, B, C, false);
export const mixtilinearExcircle = (A: Pt, B: Pt, C: Pt): Circle => tangentCircleInAngle(A, B, C, true);
export const pedalCircle = (P: Pt, A: Pt, B: Pt, C: Pt): Circle => circleThrough(...pedalTriangle(P, A, B, C));
/** Centre H, r² = −4R² cos A cos B cos C; only for an obtuse triangle. */
export function polarCircle(A: Pt, B: Pt, C: Pt): Circle {
  const R = circumcircle(A, B, C).r; const [al, be, ga] = angles(A, B, C);
  const k = -4 * R * R * Math.cos(al) * Math.cos(be) * Math.cos(ga);
  if (k <= 0) throw new Degenerate('polar circle exists only for an obtuse triangle');
  return { c: orthocenter(A, B, C), r: Math.sqrt(k) };
}

// ------------------------------------------------------------------ triangles
export const medialTriangle = (A: Pt, B: Pt, C: Pt): Tri => [mid(B, C), mid(C, A), mid(A, B)];
export const antimedialTriangle = (A: Pt, B: Pt, C: Pt): Tri => [sub(add(B, C), A), sub(add(C, A), B), sub(add(A, B), C)];
export const orthicTriangle = (A: Pt, B: Pt, C: Pt): Tri => [foot(A, lineThrough(B, C)), foot(B, lineThrough(C, A)), foot(C, lineThrough(A, B))];
export const pedalTriangle = (P: Pt, A: Pt, B: Pt, C: Pt): Tri => [foot(P, lineThrough(B, C)), foot(P, lineThrough(C, A)), foot(P, lineThrough(A, B))];
export const intouchTriangle = (A: Pt, B: Pt, C: Pt): Tri => pedalTriangle(incenter(A, B, C), A, B, C);
export const contactTriangle = intouchTriangle;
/** Points where the excircle opposite A touches lines BC, CA, AB. */
export const excircleTouch = (A: Pt, B: Pt, C: Pt): Tri => pedalTriangle(excenter(A, B, C), A, B, C);
export const extouchTriangle = (A: Pt, B: Pt, C: Pt): Tri => [excircleTouch(A, B, C)[0], excircleTouch(B, C, A)[0], excircleTouch(C, A, B)[0]];
export const excentralTriangle = (A: Pt, B: Pt, C: Pt): Tri => [excenter(A, B, C), excenter(B, C, A), excenter(C, A, B)];
export function tangentialTriangle(A: Pt, B: Pt, C: Pt): Tri {
  const O = circumcenter(A, B, C); const t = (X: Pt): Line => ({ p: X, d: unit(rot90(sub(X, O))) });
  return [intersectLines(t(B), t(C)), intersectLines(t(C), t(A)), intersectLines(t(A), t(B))];
}
export function cevianTriangle(P: Pt, A: Pt, B: Pt, C: Pt): Tri {
  const [u, v, w] = toBary(P, A, B, C);
  return [fromBary(A, B, C, 0, v, w), fromBary(A, B, C, u, 0, w), fromBary(A, B, C, u, v, 0)];
}
export function anticevianTriangle(P: Pt, A: Pt, B: Pt, C: Pt): Tri {
  const [u, v, w] = toBary(P, A, B, C);
  return [fromBary(A, B, C, -u, v, w), fromBary(A, B, C, u, -v, w), fromBary(A, B, C, u, v, -w)];
}

// ------------------------------------------------------------------ Kimberling numbers
export const ETC: Record<number, (A: Pt, B: Pt, C: Pt) => Pt> = {
  1: incenter, 2: centroid, 3: circumcenter, 4: orthocenter, 5: ninePointCenter, 6: symmedianPoint,
  7: gergonnePoint, 8: nagelPoint, 9: mittenpunkt, 10: spiekerCenter, 11: feuerbachPoint,
  13: (A, B, C) => fermatPoint(A, B, C), 14: (A, B, C) => fermatPoint(A, B, C, true),
  15: (A, B, C) => isodynamicPoint(A, B, C), 16: (A, B, C) => isodynamicPoint(A, B, C, true),
  17: (A, B, C) => napoleonPoint(A, B, C), 18: (A, B, C) => napoleonPoint(A, B, C, true),
  20: deLongchampsPoint, 21: schifflerPoint, 40: bevanPoint, 54: kosnitaPoint, 98: tarryPoint, 99: steinerPoint,
  181: apolloniusPoint, 970: apolloniusCenter,
};
export function etcCenter(n: number, A: Pt, B: Pt, C: Pt): Pt {
  const f = ETC[n];
  if (!f) throw new Degenerate(`X(${n}) is not in this library`);
  return f(A, B, C);
}
