"""Compare two GeoDSL programs for the same problem: do they describe the same figure?

Method, for each part (and for both directions A->B and B->A):
  1. Solve program A with a random seed. Take the named points (capital letters) that both programs define.
  2. Search the free parameters of program B so that every `require` of B holds and B's points match A's
     points after the best similarity (move, turn, scale, and mirror).
  3. If the remaining mismatch is below the tolerance for 3 different figures of A, B can draw every figure
     of A. If this is true in both directions, the two programs describe the same family of figures.

The claims are compared as text after normalisation (they cannot be compared numerically in general);
the report lists the claims, finds and optimizes that only one program has.

CLI:  python tools/figmatch.py A.geo B.geo [--samples 3] [--json]
Exit code 0 = same figure and same claims, 1 = different, 2 = a program does not build.
"""
import sys, os, re, json, math, argparse
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'engine'))
import numpy as np
from scipy.optimize import least_squares
import geo, ext  # noqa: F401
from geo import parse, Model, solve, residuals, scale_of, GeoError

TOL = 1e-5


def _points(env):
    return {k: v for k, v in env.items() if isinstance(v, np.ndarray) and v.shape == (2,) and k[:1].isupper()}


def _sim_mismatch(src, dst):
    """Best similarity (with mirror) taking src (n x 2) to dst; returns residual vector scaled by dst size."""
    best = None
    for mirror in (False, True):
        s = src.copy()
        if mirror: s[:, 0] = -s[:, 0]
        zs = s[:, 0] + 1j * s[:, 1]; zd = dst[:, 0] + 1j * dst[:, 1]
        zs0, zd0 = zs - zs.mean(), zd - zd.mean()
        den = np.vdot(zs0, zs0)
        a = np.vdot(zs0, zd0) / den if abs(den) > 1e-18 else 0
        r = a * zs0 - zd0
        res = np.concatenate([r.real, r.imag])
        if best is None or np.sum(res ** 2) < np.sum(best ** 2): best = res
    sc = max(np.ptp(dst, axis=0).max(), 1e-9)
    return best / sc


def can_draw(prog_b, part_b, target, seed=0, tries=15):
    """Can program B (Model) reach the point set `target` (dict name -> point)? Returns (mismatch, worst names)."""
    reqs = [s for s in prog_b.active(part_b) if s['kind'] == 'require']
    names = sorted(target)
    dst = np.array([target[n] for n in names])
    rng = np.random.default_rng(seed)
    NOUT = 4 * len(names) + 400

    def f(th):
        r, env = residuals(prog_b, th, part_b, reqs, margin=0.0)
        if r is None: return np.full(NOUT, 10.0)
        try:
            src = np.array([env[n] for n in names])
        except KeyError:
            return np.full(NOUT, 10.0)
        v = np.concatenate([r[0] * 30, r[1] * 10, _sim_mismatch(src, dst) * 10])
        out = np.zeros(NOUT); out[:min(len(v), NOUT)] = v[:NOUT]; return out

    best = (math.inf, None)
    if prog_b.nparam == 0:
        v = f(np.zeros(0)); return float(np.sqrt(np.sum(v ** 2))), None
    for k in range(tries):
        th0 = rng.normal(0, 2.0, prog_b.nparam)
        try:
            sol = least_squares(f, th0, method='lm', max_nfev=3000, xtol=1e-14, ftol=1e-14, gtol=1e-14)
        except Exception:
            continue
        val = float(np.sqrt(np.sum(sol.fun ** 2)))
        if val < best[0]: best = (val, sol.x)
        if val < TOL * 0.1: break
    worst = None
    if best[1] is not None and best[0] > TOL:
        r, env = residuals(prog_b, best[1], part_b, reqs, margin=0.0)
        if env is not None:
            src = np.array([env[n] for n in names]); res = _sim_mismatch(src, dst)
            d = np.hypot(res[:len(names)], res[len(names):])
            worst = [names[i] for i in np.argsort(-d)[:3] if d[i] > TOL]
    return best[0], worst


def _norm_stmt(s):
    t = re.sub(r'\s+', '', s)
    return t


def claim_lines(src):
    """Claims, finds and optimizes of a program, grouped by part, as normalised text."""
    out, part = {}, None
    for raw in src.splitlines():
        line = raw.split('#', 1)[0].strip()
        if not line: continue
        m = re.match(r'part\s+(\w+)\s*:', line)
        if m: part = m.group(1); continue
        if re.match(r'(claim|find|optimize)\b', line): out.setdefault(part, []).append(_norm_stmt(line))
    return out


def compare(src_a, src_b, samples=3):
    rep = dict(build_error=None, parts=[], figure_match=True, claims_match=True, notes=[])
    strip = lambda t: [re.sub(r'\s+', '', l.split('#', 1)[0]) for l in t.splitlines() if l.split('#', 1)[0].strip()]
    if strip(src_a) == strip(src_b):
        rep['notes'].append('the two programs are the same text (comments and spaces ignored)')
        return rep
    try:
        ma, mb = Model(parse(src_a)), Model(parse(src_b))
    except Exception as e:
        rep['build_error'] = f'parse: {e}'; return rep
    pa, pb = ma.parts or [None], mb.parts or [None]
    if pa != pb:
        rep['notes'].append(f'parts differ: A {pa}, B {pb}'); rep['figure_match'] = False
    for part in [p for p in pa if p in pb]:
        row = dict(part=part, a_to_b=[], b_to_a=[], shared=0, worst=[])
        for (m1, m2, key) in ((ma, mb, 'a_to_b'), (mb, ma, 'b_to_a')):
            for s in range(samples):
                try:
                    _, env1 = solve(m1, part, seed=100 + s, tries=25)
                except GeoError as e:
                    rep['build_error'] = f"{'A' if m1 is ma else 'B'} part {part}: {e.code}: {e}"; return rep
                p1 = _points(env1)
                # shared names: points that the other program also defines (by name)
                other = {n for st in m2.stmts if st['kind'] == 'let' for n in st['ids'] if n[:1].isupper()}
                target = {n: v for n, v in p1.items() if n in other}
                row['shared'] = len(target)
                if len(target) < 3:
                    rep['notes'].append(f'part {part}: fewer than 3 shared point names'); rep['figure_match'] = False
                    break
                mis, worst = can_draw(m2, part, target, seed=s)
                if mis > TOL:  # a failed search is often a local minimum: try again with more starts
                    mis, worst = can_draw(m2, part, target, seed=1000 + s, tries=50)
                row[key].append(mis)
                if worst: row['worst'] += [w for w in worst if w not in row['worst']]
                if mis > TOL: break
        ok = all(x <= TOL for x in row['a_to_b'] + row['b_to_a']) and row['a_to_b'] and row['b_to_a']
        row['match'] = bool(ok)
        rep['figure_match'] &= bool(ok)
        rep['parts'].append(row)
    ca, cb = claim_lines(src_a), claim_lines(src_b)
    only_a = {p: sorted(set(v) - set(cb.get(p, []))) for p, v in ca.items()}
    only_b = {p: sorted(set(v) - set(ca.get(p, []))) for p, v in cb.items()}
    rep['claims_only_in_a'] = {str(p): v for p, v in only_a.items() if v}
    rep['claims_only_in_b'] = {str(p): v for p, v in only_b.items() if v}
    cnt_a = {str(p): len(v) for p, v in ca.items()}; cnt_b = {str(p): len(v) for p, v in cb.items()}
    rep['claim_counts'] = dict(a=cnt_a, b=cnt_b)
    rep['claims_match'] = cnt_a == cnt_b and not rep['claims_only_in_a'] and not rep['claims_only_in_b']
    return rep


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('a'); ap.add_argument('b')
    ap.add_argument('--samples', type=int, default=3)
    ap.add_argument('--json', action='store_true')
    a = ap.parse_args()
    rep = compare(open(a.a, encoding='utf-8').read(), open(a.b, encoding='utf-8').read(), a.samples)
    if a.json:
        print(json.dumps(rep, ensure_ascii=False, indent=1))
    else:
        if rep['build_error']: print('BUILD ERROR:', rep['build_error'])
        for r in rep['parts']:
            print(f"part {r['part']}: shared points {r['shared']}, A->B {['%.1e' % x for x in r['a_to_b']]}, "
                  f"B->A {['%.1e' % x for x in r['b_to_a']]}, match {r['match']}" + (f", check points {r['worst']}" if r['worst'] else ''))
        for n in rep['notes']: print('note:', n)
        print('figure match:', rep['figure_match'])
        print('claims match (text):', rep['claims_match'])
        for k in ('claims_only_in_a', 'claims_only_in_b'):
            for p, v in rep.get(k, {}).items():
                for x in v: print(f'  {k} (part {p}): {x}')
    sys.exit(2 if rep['build_error'] else (0 if rep['figure_match'] and rep['claims_match'] else 1))


if __name__ == '__main__':
    main()
