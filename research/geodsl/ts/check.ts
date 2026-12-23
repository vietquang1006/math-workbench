// Cross-check trigeo.ts against reference values from trigeo.py
import * as T from './trigeo';
import { readFileSync } from 'fs';
const data = JSON.parse(readFileSync(__dirname + '/../vectors.json', 'utf8'));
const lib = T as unknown as Record<string, (...a: unknown[]) => unknown>;
let worst = 0, count = 0; const perFn: Record<string, number> = {};
const d = (p: number[], q: readonly number[]) => Math.hypot(p[0] - q[0], p[1] - q[1]);
for (const rec of data) {
  const [A, B, C] = rec.tri as T.Pt[]; const P = rec.P as T.Pt;
  const scale = Math.max(...T.sides(A, B, C));
  for (const [key, ref] of Object.entries(rec.vals) as [string, any][]) {
    const [name, flag] = key.split(':');
    const withP = ['isogonalConjugate', 'isotomicConjugate', 'pedalCircle', 'pedalTriangle', 'cevianTriangle', 'anticevianTriangle'].includes(name);
    const v: any = withP ? lib[name](P, A, B, C) : flag ? lib[name](A, B, C, true) : lib[name](A, B, C);
    let e: number;
    if (ref.pt) e = d(ref.pt, v);
    else if (ref.tri) e = Math.max(...ref.tri.map((q: number[], i: number) => d(q, v[i])));
    else if (ref.circle) e = Math.max(d(ref.circle[0], v.c), Math.abs(ref.circle[1] - v.r));
    else if (ref.line) {   // same line: TS point on the reference line, directions parallel
      const [p0, d0] = ref.line; e = Math.max(Math.abs(T.cross(d0, [v.p[0] - p0[0], v.p[1] - p0[1]])), Math.abs(T.cross(d0, v.d)) * scale);
    } else e = Math.abs(ref.num - v);
    e /= scale; perFn[key] = Math.max(perFn[key] ?? 0, e); worst = Math.max(worst, e); count++;
  }
}
const fails = Object.entries(perFn).filter(([, e]) => e > 1e-9);
console.log(`${data.length} triangles, ${Object.keys(perFn).length} functions, ${count} values; worst relative difference ${worst.toExponential(1)}`);
console.log(fails.length ? 'FAIL: ' + JSON.stringify(fails) : 'all functions agree with trigeo.py');
