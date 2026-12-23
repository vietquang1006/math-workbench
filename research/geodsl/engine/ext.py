"""Extension of the prototype engine: the operations that geo.py does not have yet.

Groups
  1. tier 1 base shapes and operations missing from the prototype
  2. reserved tier 2 operations (transformations, vectors, excircle, nine-point circle)
  3. reserved tier 3 operations (radical axis, power, inversion, pole/polar, tangents, tangent circles, ...)
  4. v1.2 items (or_parallel, common tangent choice, line_through, parallelogram_vertex, ...)
  5. the triangle-centre library trigeo (closed-form coordinates)
  6. tier C (coordinates), without parabola
Importing this module registers everything in geo.EXT_OPS / EXT_PREDS / EXT_SHAPES.
"""
import math, itertools
import numpy as np
import geo
import trigeo as TG
from geo import (GeoError, Line, Ray, Segment, Circle, Arc, Polygon, P, rot90, norm, unit, cross,
                 inter_ll, inter_lc, inter_cc, angle_deg)

OPS, PREDS, SHAPES = geo.EXT_OPS, geo.EXT_PREDS, geo.EXT_SHAPES

class Vec:
    kind = 'vector'
    def __init__(self, v): self.v = np.asarray(v, float)

def reg(*names):
    def deco(f):
        for n in names: OPS[n] = f
        return f
    return deco

def pred(*names):
    def deco(f):
        for n in names: PREDS[n] = f
        return f
    return deco

def args(model, a, env): return [model.ev(x, env) for x in a]
def is_true(v): return v in ('true', 1.0, True)
def degenerate(f, *x, **k):
    try: return f(*x, **k)
    except TG.Degenerate as err: raise GeoError('E_DEGENERATE', str(err))
def L(t): return Line(t[0], t[1])                  # trigeo line -> Line
def Cc(t): return Circle(t[0], t[1])               # trigeo circle -> Circle
def sig(x): return 1 / (1 + math.exp(-max(-30.0, min(30.0, x))))
def rot(v, deg):
    c, s = math.cos(math.radians(deg)), math.sin(math.radians(deg)); return np.array([c * v[0] - s * v[1], s * v[0] + c * v[1]])
def ccw_hinges(pts):
    """Convex polygon in counter-clockwise order: every turn is to the left (hinge <= 0 means ok)."""
    n = len(pts); sc = max(norm(p - q) for p, q in itertools.combinations(pts, 2)) or 1.0
    return [-cross(pts[(i + 1) % n] - pts[i], pts[(i + 2) % n] - pts[(i + 1) % n]) / sc ** 2 for i in range(n)]

# ================================================================== 1. tier 1 base shapes
def _shape(n, builder, implicit=None):
    return (n, builder, implicit)
SHAPES['iso_triangle'] = _shape(5, lambda t, o: (lambda B, C: [ (B + C) / 2 + math.exp(t[4]) * rot90(C - B), B, C])(P(t[0], t[1]), P(t[2], t[3])))
SHAPES['right_triangle'] = _shape(5, lambda t, o: (lambda A, B: [A, B, A + math.exp(t[4]) * rot90(B - A)])(P(t[0], t[1]), P(t[2], t[3])))
SHAPES['equilateral'] = _shape(4, lambda t, o: (lambda A, B: [A, B, A + rot(B - A, 60)])(P(t[0], t[1]), P(t[2], t[3])))
SHAPES['rectangle'] = _shape(5, lambda t, o: (lambda A, B, D: [A, B, B + D - A, D])(P(t[0], t[1]), P(t[2], t[3]), P(t[0], t[1]) + math.exp(t[4]) * rot90(P(t[2], t[3]) - P(t[0], t[1]))))
SHAPES['parallelogram'] = _shape(6, lambda t, o: (lambda A, B, D: [A, B, B + D - A, D])(P(t[0], t[1]), P(t[2], t[3]), P(t[4], t[5])),
                                 lambda pts, o: ccw_hinges(pts))
SHAPES['rhombus'] = _shape(5, lambda t, o: (lambda A, B: (lambda D: [A, B, B + D - A, D])(A + rot(B - A, 10 + 160 * sig(t[4]))))(P(t[0], t[1]), P(t[2], t[3])))
SHAPES['quadrilateral'] = _shape(8, lambda t, o: [P(t[0], t[1]), P(t[2], t[3]), P(t[4], t[5]), P(t[6], t[7])],
                                 lambda pts, o: [] if o.get('convex') == 'false' else ccw_hinges(pts))
def _cyclic(t, o):
    O, R, a0 = P(t[0], t[1]), math.exp(t[2]), t[3]
    w = np.exp(np.array([t[4], t[5], t[6], 0.0]) - max(t[4], t[5], t[6], 0.0)); g = 2 * math.pi * w / w.sum()
    ang = a0 + np.concatenate([[0], np.cumsum(g[:3])])
    return [O + R * P(math.cos(x), math.sin(x)) for x in ang]
SHAPES['cyclic_quad'] = _shape(7, _cyclic)
SHAPES['trapezoid'] = _shape(7, lambda t, o: (lambda A, B, D: [A, B, D + math.exp(t[6]) * (B - A), D])(P(t[0], t[1]), P(t[2], t[3]), P(t[4], t[5])),
                             lambda pts, o: ccw_hinges(pts))
def _iso_trap(t, o):
    A, B = P(t[0], t[1]), P(t[2], t[3]); u = B - A; M = (A + B) / 2; h = math.exp(t[4]) * rot90(u); k = sig(t[5]) * 0.9
    return [A, B, M + h + k * u / 2, M + h - k * u / 2]
SHAPES['iso_trapezoid'] = _shape(6, _iso_trap)
SHAPES['right_trapezoid'] = _shape(6, lambda t, o: (lambda A, B: (lambda D: [A, B, D + math.exp(t[5]) * (B - A), D])(A + math.exp(t[4]) * rot90(B - A)))(P(t[0], t[1]), P(t[2], t[3])))

# ================================================================== 1. tier 1 operations
@reg('divide')
def _(m, a, o, env): Pp, Q, k = args(m, a, env); return Pp + k * (Q - Pp)

@reg('along')
def _(m, a, o, env): r, d = args(m, a, env); return r.p + d * r.d

@reg('opposite_ray')
def _(m, a, o, env): Pp, Q = args(m, a, env); return Ray(Pp, Pp - Q)

@reg('dist')
def _(m, a, o, env):
    Pp, x = args(m, a, env)
    if isinstance(x, Line): return abs(cross(x.d, Pp - x.p))
    return norm(Pp - x)

def _tangent_points(Pp, c):
    d = norm(Pp - c.c)
    if d < c.r * (1 - 1e-12): raise GeoError('E_NO_INTERSECTION', 'point inside the circle: no tangent')
    al = math.acos(min(1.0, c.r / d)); u = unit(Pp - c.c)
    T1, T2 = c.c + c.r * rot(u, math.degrees(al)), c.c + c.r * rot(u, -math.degrees(al))
    # T1 is on the left of the ray from P to the centre (section 9)
    return [T1, T2] if cross(c.c - Pp, T1 - Pp) > 0 else [T2, T1]

def _choose(m, cands, o, env, what):
    """Section 9 options for operations with two answers."""
    if 'other_than' in o:
        X = m.ev(o['other_than'], env)
        if isinstance(X, Line): cands = [c for c in cands if not (isinstance(c, Line) and abs(cross(c.d, X.d)) < 1e-9 and abs(cross(X.d, c.p - X.p)) < 1e-7)]
        else: cands = [c for c in cands if norm((c if isinstance(c, np.ndarray) else c.p) - X) > 1e-7] if isinstance(cands[0], np.ndarray) else [c for c in cands if abs(cross(c.d, X - c.p)) > 1e-7]
    ref = lambda c: c if isinstance(c, np.ndarray) else (c.c if isinstance(c, Circle) else None)
    def dist_to(c, X):
        if isinstance(c, Line): return abs(cross(c.d, X - c.p))
        return norm(ref(c) - X)
    for key, sgn in (('same_side_as', 1), ('opposite_to', -1)):
        if key in o:
            X = m.ev(o[key], env); l = m.ev(o['wrt'], env)
            cands = [c for c in cands if sgn * cross(l.d, ref(c) - l.p) * cross(l.d, X - l.p) > 0]
    if 'near' in o: X = m.ev(o['near'], env); cands = sorted(cands, key=lambda c: dist_to(c, X))[:1]
    if 'far' in o: X = m.ev(o['far'], env); cands = sorted(cands, key=lambda c: -dist_to(c, X))[:1]
    if not cands: raise GeoError('E_NO_INTERSECTION', f'{what}: no answer satisfies the options')
    if len(cands) > 1: raise GeoError('E_AMBIGUOUS', f'{what}: {len(cands)} answers; add other_than, near, far or same_side_as')
    return cands[0]

@reg('tangent_points')
def _(m, a, o, env): Pp, c = args(m, a, env); return _tangent_points(Pp, c)

@reg('tangent_point')
def _(m, a, o, env): Pp, c = args(m, a, env); return _choose(m, _tangent_points(Pp, c), o, env, 'tangent_point')

@reg('arc_midpoint')
def _(m, a, o, env):
    arc = OPS['arc'](m, a, o, env) if o else None
    if arc is None: raise GeoError('E_BAD_OPTION', 'arc_midpoint needs minor, major, contains or excludes')
    ang = arc.a0 + arc.sweep / 2; return arc.c + arc.r * P(math.cos(ang), math.sin(ang))

@reg('arc')
def _(m, a, o, env):
    c, p, q = args(m, a, env)
    ap = math.atan2(p[1] - c.c[1], p[0] - c.c[0]); aq = math.atan2(q[1] - c.c[1], q[0] - c.c[0])
    s1 = (aq - ap) % (2 * math.pi)
    arcs = [Arc(c.c, c.r, ap, s1), Arc(c.c, c.r, aq, 2 * math.pi - s1)]
    if is_true(o.get('major')): return max(arcs, key=lambda x: x.sweep)
    if is_true(o.get('minor')): return min(arcs, key=lambda x: x.sweep)
    if 'contains' in o:
        X = m.ev(o['contains'], env); return [x for x in arcs if x.on_part(X, 1e-12)][0]
    if 'excludes' in o:
        X = m.ev(o['excludes'], env); return [x for x in arcs if not x.on_part(X, 1e-12)][0]
    raise GeoError('E_BAD_OPTION', 'arc needs major, minor, contains or excludes')

@reg('circle_tangent_at')
def _(m, a, o, env):
    Pp, l, Q = args(m, a, env); n = rot90(l.d); den = 2 * float(np.dot(n, Q - Pp))
    if abs(den) < 1e-12: raise GeoError('E_DEGENERATE', 'Q is on the line')
    t = float(np.dot(Q - Pp, Q - Pp)) / den; return Circle(Pp + t * n, abs(t))

@reg('circle_through')
def _(m, a, o, env): return Cc(degenerate(TG.circle_through, *args(m, a, env)))

# ================================================================== 2. tier 2: transformations and vectors
def transform(x, f, scale=1.0, flips=False):
    """Apply a point map f to a point, line, ray, segment, circle, arc or polygon."""
    if isinstance(x, np.ndarray): return f(x)
    if isinstance(x, Segment): return Segment(f(x.a), f(x.b))
    if isinstance(x, Ray): return Ray(f(x.p), f(x.p + x.d) - f(x.p))
    if isinstance(x, Line): return Line(f(x.p), f(x.p + x.d) - f(x.p), *( (f(x.a), f(x.b)) if x.a is not None else (None, None)))
    if isinstance(x, Arc):
        c = f(x.c); s, e = x.a0, x.a0 + x.sweep; mid = x.a0 + x.sweep / 2
        pt = lambda t: x.c + x.r * P(math.cos(t), math.sin(t))
        S, E, M = f(pt(s)), f(pt(e)), f(pt(mid)); r = norm(S - c)
        ang = lambda X: math.atan2(X[1] - c[1], X[0] - c[0])
        a0, a1, am = ang(S), ang(E), ang(M)
        sw = (a1 - a0) % (2 * math.pi)
        if (am - a0) % (2 * math.pi) > sw: a0, sw = a1, 2 * math.pi - sw
        return Arc(c, r, a0, sw)
    if isinstance(x, Circle): return Circle(f(x.c), x.r * abs(scale))
    if isinstance(x, Polygon): return Polygon([f(p) for p in x.pts])
    if isinstance(x, Vec): return Vec(f(x.v) - f(np.zeros(2)))
    raise GeoError('E_TYPE', 'cannot transform this object')

@reg('rotate', 'rotate_obj')
def _(m, a, o, env):
    x, O, deg = args(m, a, env); return transform(x, lambda p: O + rot(p - O, deg))

@reg('translate', 'translate_obj')
def _(m, a, o, env):
    x, v = args(m, a, env); v = v.v if isinstance(v, Vec) else v; return transform(x, lambda p: p + v)

@reg('homothety', 'homothety_obj')
def _(m, a, o, env):
    x, O, k = args(m, a, env); return transform(x, lambda p: O + k * (p - O), scale=k)

@reg('reflect_obj')
def _(m, a, o, env):
    x, l = args(m, a, env)
    if isinstance(l, Line): f = lambda p: 2 * (l.p + float(np.dot(p - l.p, l.d)) * l.d) - p
    else: f = lambda p: 2 * l - p          # reflection in a point
    return transform(x, f)

@reg('vector')
def _(m, a, o, env): Pp, Q = args(m, a, env); return Vec(Q - Pp)
@reg('vadd')
def _(m, a, o, env): u, v = args(m, a, env); return Vec(u.v + v.v)
@reg('vscale')
def _(m, a, o, env): k, v = args(m, a, env); return Vec(k * v.v)

@reg('angle_ray')
def _(m, a, o, env):
    B, A, deg = args(m, a, env); sg = -1 if o.get('side') == 'cw' else 1
    return Ray(B, rot(A - B, sg * deg))

@reg('excenter')
def _(m, a, o, env): return degenerate(TG.excenter, *args(m, a, env))
@reg('excircle')
def _(m, a, o, env): return Cc(degenerate(TG.excircle, *args(m, a, env)))

# ================================================================== 3. tier 3
def _radical_axis(c1, c2):
    d = c2.c - c1.c; L2 = float(np.dot(d, d))
    if L2 < 1e-20: raise GeoError('E_DEGENERATE', 'concentric circles have no radical axis')
    # points X with |X-c1|^2 - r1^2 = |X-c2|^2 - r2^2 ; foot on the centre line at c1 + t d
    t = (L2 + c1.r ** 2 - c2.r ** 2) / (2 * L2)
    return Line(c1.c + t * d, rot90(d))

@reg('radical_axis')
def _(m, a, o, env): c1, c2 = args(m, a, env); return _radical_axis(c1, c2)

@reg('radical_center')
def _(m, a, o, env):
    c1, c2, c3 = args(m, a, env); return inter_ll(_radical_axis(c1, c2), _radical_axis(c2, c3))[0]

@reg('power')
def _(m, a, o, env): Pp, c = args(m, a, env); return float(np.dot(Pp - c.c, Pp - c.c)) - c.r ** 2

@reg('symmedian')
def _(m, a, o, env): return L(degenerate(TG.symmedian, *args(m, a, env)))

@reg('isogonal')
def _(m, a, o, env): return degenerate(TG.isogonal_conjugate, *args(m, a, env))
@reg('isotomic')
def _(m, a, o, env): return degenerate(TG.isotomic_conjugate, *args(m, a, env))

def _invert_point(Pp, c):
    v = Pp - c.c; d2 = float(np.dot(v, v))
    if d2 < 1e-24: raise GeoError('E_DEGENERATE', 'cannot invert the centre')
    return c.c + c.r ** 2 * v / d2

@reg('invert')
def _(m, a, o, env):
    x, c = args(m, a, env)
    if isinstance(x, np.ndarray): return _invert_point(x, c)
    return OPS['invert_obj'](m, a, o, env)

@reg('invert_obj')
def _(m, a, o, env):
    x, c = args(m, a, env); O = c.c
    if isinstance(x, Line):
        F = x.p + float(np.dot(O - x.p, x.d)) * x.d; dd = norm(F - O)
        if dd < 1e-12: return Line(x.p, x.d)                                   # line through the centre: itself
        Fi = _invert_point(F, c); return Circle((O + Fi) / 2, norm(Fi - O) / 2)   # circle through the centre
    if isinstance(x, Circle):
        d = norm(x.c - O)
        if abs(d - x.r) < 1e-12 * max(1, x.r):                                 # circle through the centre: a line
            u = unit(x.c - O); Fi = _invert_point(O + 2 * x.r * u, c); return Line(Fi, rot90(u))
        u = unit(x.c - O) if d > 1e-12 else P(1, 0)
        A1, A2 = _invert_point(x.c + x.r * u, c), _invert_point(x.c - x.r * u, c)
        return Circle((A1 + A2) / 2, norm(A1 - A2) / 2)
    raise GeoError('E_TYPE', 'invert_obj needs a line or a circle')

@reg('polar')
def _(m, a, o, env):
    Pp, c = args(m, a, env); v = Pp - c.c; d2 = float(np.dot(v, v))
    if d2 < 1e-24: raise GeoError('E_DEGENERATE', 'the centre has no polar')
    return Line(c.c + c.r ** 2 * v / d2, rot90(v))

@reg('pole')
def _(m, a, o, env):
    l, c = args(m, a, env); F = l.p + float(np.dot(c.c - l.p, l.d)) * l.d; v = F - c.c; d2 = float(np.dot(v, v))
    if d2 < 1e-24: raise GeoError('E_DEGENERATE', 'a line through the centre has its pole at infinity')
    return c.c + c.r ** 2 * v / d2

@reg('harmonic')
def _(m, a, o, env):
    A, B, C = args(m, a, env); u = B - A; t = float(np.dot(C - A, u)) / float(np.dot(u, u))
    if abs(cross(u, C - A)) > 1e-9 * max(1, norm(u)) ** 2: raise GeoError('E_NOT_ON', 'C must be on line AB')
    if abs(2 * t - 1) < 1e-12: raise GeoError('E_DEGENERATE', 'C is the midpoint: conjugate at infinity')
    return A + t / (2 * t - 1) * u

def _common_tangents(c1, c2, internal):
    D = c2.c - c1.c; Ld = norm(D)
    if Ld < 1e-12: raise GeoError('E_DEGENERATE', 'concentric circles')
    d1, d2 = c1.r, (-c2.r if internal else c2.r)     # signed distances of the centres to the line
    q = (d2 - d1) / Ld
    if abs(q) > 1 + 1e-12: raise GeoError('E_NO_INTERSECTION', 'no such common tangent')
    uh = D / Ld; h = math.sqrt(max(0.0, 1 - q * q)); out = []
    for sg in (1, -1):
        n = q * uh + sg * h * rot90(uh)              # unit normal with n.(O2 - O1) = d2 - d1
        T1 = c1.c - d1 * n                           # touch point on c1
        out.append(Line(T1, rot90(n), T1, c2.c - d2 * n))
    return out

@reg('ext_tangents')
def _(m, a, o, env): c1, c2 = args(m, a, env); return _common_tangents(c1, c2, False)
@reg('int_tangents')
def _(m, a, o, env): c1, c2 = args(m, a, env); return _common_tangents(c1, c2, True)
@reg('ext_tangent')
def _(m, a, o, env): c1, c2 = args(m, a, env); return _choose(m, _common_tangents(c1, c2, False), o, env, 'ext_tangent')
@reg('int_tangent')
def _(m, a, o, env): c1, c2 = args(m, a, env); return _choose(m, _common_tangents(c1, c2, True), o, env, 'int_tangent')

@reg('tangent_circle')
def _(m, a, o, env):
    """Circle tangent to three lines or circles (Apollonius problem), in closed form.
    Unknowns (x, y, rho). A line gives  n.X - k = sigma * rho  (linear); a circle gives
    |X - c|^2 = (rho + s r)^2, and the difference of two circle equations is linear.
    Every sign choice gives at most two solutions; the options keep the wanted one."""
    objs = args(m, a, env)
    lines = [x for x in objs if isinstance(x, Line)]; circles = [x for x in objs if isinstance(x, Circle)]
    sols = []
    for sigs in itertools.product((1, -1), repeat=len(lines)):
        for cs in itertools.product((1, -1), repeat=len(circles)):
            rows, rhs = [], []
            for l, sg in zip(lines, sigs):
                n = rot90(l.d); rows.append([n[0], n[1], -sg]); rhs.append(float(np.dot(n, l.p)))
            for j in range(1, len(circles)):
                c0, cj = circles[0], circles[j]
                rows.append([2 * (c0.c - cj.c)[0], 2 * (c0.c - cj.c)[1], -2 * (cs[j] * cj.r - cs[0] * c0.r)])
                rhs.append(-(float(np.dot(cj.c, cj.c)) - float(np.dot(c0.c, c0.c)) - cj.r ** 2 + c0.r ** 2))
            M, b = np.array(rows), np.array(rhs)
            if len(rows) == 3:
                if abs(np.linalg.det(M)) < 1e-12: continue
                cand = [np.linalg.solve(M, b)]
            else:   # two linear equations + the first circle
                if np.linalg.matrix_rank(M, 1e-12) < 2: continue
                z0 = np.linalg.lstsq(M, b, rcond=None)[0]; z1 = np.linalg.svd(M)[2][-1]
                c0, s0 = circles[0], cs[0]
                # |X0 + l X1 - c|^2 = (rho0 + l rho1 + s r)^2
                dX, X1 = z0[:2] - c0.c, z1[:2]; e0, e1 = z0[2] + s0 * c0.r, z1[2]
                qa = float(np.dot(X1, X1)) - e1 * e1; qb = 2 * (float(np.dot(dX, X1)) - e0 * e1); qc = float(np.dot(dX, dX)) - e0 * e0
                if abs(qa) < 1e-14:
                    cand = [z0 - qc / qb * z1] if abs(qb) > 1e-14 else []
                else:
                    disc = qb * qb - 4 * qa * qc
                    if disc < -1e-12: continue
                    cand = [z0 + (-qb + sg * math.sqrt(max(disc, 0))) / (2 * qa) * z1 for sg in (1, -1)]
            for z in cand:
                X, rho = z[:2], z[2]
                if rho <= 1e-9: continue
                ok = all(abs(abs(cross(l.d, X - l.p)) - rho) < 1e-7 * max(1, rho) for l in lines) and \
                     all(min(abs(norm(X - c.c) - (rho + c.r)), abs(norm(X - c.c) - abs(rho - c.r))) < 1e-7 * max(1, rho) for c in circles)
                if ok and not any(norm(X - Y) < 1e-8 and abs(rho - r) < 1e-8 for Y, r in sols): sols.append((X, rho))
    # options
    for key in ('internal', 'external', 'contains'):
        if key in o:
            c = m.ev(o[key], env)
            test = {'internal': lambda X, r: abs(norm(X - c.c) - (c.r - r)) < 1e-7 * c.r and r < c.r,
                    'external': lambda X, r: abs(norm(X - c.c) - (c.r + r)) < 1e-7 * c.r,
                    'contains': lambda X, r: abs(norm(X - c.c) - (r - c.r)) < 1e-7 * c.r and r > c.r}[key]
            sols = [s for s in sols if test(*s)]
    if 'inside_angle' in o:
        nb, na, nc = o['inside_angle']['args']; B, A, C = env[nb], env[na], env[nc]
        def inside(X):
            return cross(B - A, X - A) * cross(B - A, C - A) > 0 and cross(C - A, X - A) * cross(C - A, B - A) > 0
        sols = [s for s in sols if inside(s[0])]
    for key, sgn in (('same_side_as', 1), ('opposite_to', -1)):
        if key in o:
            X0 = m.ev(o[key], env); l = m.ev(o['wrt'], env)
            sols = [s for s in sols if sgn * cross(l.d, s[0] - l.p) * cross(l.d, X0 - l.p) > 0]
    if 'near' in o: X0 = m.ev(o['near'], env); sols = sorted(sols, key=lambda s: norm(s[0] - X0))[:1]
    if not sols: raise GeoError('E_NO_INTERSECTION', 'no tangent circle satisfies the options')
    if len(sols) > 1: raise GeoError('E_AMBIGUOUS', f'{len(sols)} tangent circles; add internal/external/inside_angle/near')
    return Circle(*sols[0])

@reg('miquel')
def _(m, a, o, env):
    A, B, C, D = args(m, a, env)
    E = inter_ll(Line(A, B - A), Line(C, D - C))[0]; F = inter_ll(Line(B, C - B), Line(D, A - D))[0]
    c1, c2 = Cc(degenerate(TG.circle_through, E, B, C)), Cc(degenerate(TG.circle_through, F, C, D))
    cands = [p for p in inter_cc(c1, c2) if norm(p - C) > 1e-7]
    if not cands: raise GeoError('E_DEGENERATE', 'circles touch at C')
    return cands[0]

@reg('spiral_center')
def _(m, a, o, env):
    A, B, C, D = [complex(*p) for p in args(m, a, env)]
    den = A - B - C + D
    if abs(den) < 1e-12: raise GeoError('E_DEGENERATE', 'translation: no centre')
    z = (A * D - B * C) / den; return P(z.real, z.imag)

@reg('dangle')
def _(m, a, o, env):
    l1, l2 = args(m, a, env)
    return math.degrees(math.atan2(cross(l1.d, l2.d), float(np.dot(l1.d, l2.d)))) % 180

# ================================================================== 4. v1.2 items
@reg('parallelogram_vertex')
def _(m, a, o, env): A, B, C = args(m, a, env); return A + C - B

@reg('equilateral_point')
def _(m, a, o, env):
    A, B = args(m, a, env); X1, X2 = A + rot(B - A, 60), A + rot(B - A, -60)
    if 'opposite_to' in o or 'same_side_as' in o:
        key = 'opposite_to' if 'opposite_to' in o else 'same_side_as'; C = m.ev(o[key], env)
        same = cross(B - A, X1 - A) * cross(B - A, C - A) > 0
        return X1 if same == (key == 'same_side_as') else X2
    return X1                                  # default: on the left of A -> B

@reg('euler_line')
def _(m, a, o, env): return L(degenerate(TG.euler_line, *args(m, a, env)))

@reg('fixed_point_of')
def _(m, a, o, env): raise GeoError('E_BAD_OPTION', 'fixed_point_of needs "over X"')

# ================================================================== 5. triangle-centre library (closed form)
POINT_FUNCS = {
    'nine_point_center': TG.nine_point_center, 'euler_center': TG.nine_point_center,
    'symmedian_point': TG.symmedian_point, 'lemoine_point': TG.symmedian_point,
    'gergonne_point': TG.gergonne_point, 'nagel_point': TG.nagel_point, 'mittenpunkt': TG.mittenpunkt,
    'spieker_center': TG.spieker_center, 'feuerbach_point': TG.feuerbach_point, 'ex_feuerbach_point': TG.ex_feuerbach_point,
    'de_longchamps_point': TG.de_longchamps_point, 'schiffler_point': TG.schiffler_point, 'bevan_point': TG.bevan_point,
    'kosnita_point': TG.kosnita_point, 'steiner_point': TG.steiner_point, 'tarry_point': TG.tarry_point,
    'apollonius_point': TG.apollonius_point, 'apollonius_center': TG.apollonius_center,
    'humpty_point': TG.humpty_point, 'dumpty_point': TG.dumpty_point,
}
SECOND_FUNCS = {'fermat_point': TG.fermat_point, 'isodynamic_point': TG.isodynamic_point,
                'napoleon_point': TG.napoleon_point, 'brocard_point': TG.brocard_point}
LINE_FUNCS = {'median': TG.median, 'altitude': TG.altitude, 'brocard_axis': TG.brocard_axis, 'simson_line': TG.simson_line}
CIRCLE_FUNCS = {
    'nine_point_circle': TG.nine_point_circle, 'ninepoint_circle': TG.nine_point_circle, 'euler_circle': TG.nine_point_circle,
    'feuerbach_circle': TG.nine_point_circle, 'spieker_circle': TG.spieker_circle, 'brocard_circle': TG.brocard_circle,
    'apollonius_circle_ex': TG.apollonius_circle_ex, 'mixtilinear_incircle': TG.mixtilinear_incircle,
    'mixtilinear_excircle': TG.mixtilinear_excircle, 'pedal_circle': TG.pedal_circle, 'polar_circle': TG.polar_circle,
}
TRIANGLE_FUNCS = {
    'medial_triangle': TG.medial_triangle, 'antimedial_triangle': TG.antimedial_triangle, 'orthic_triangle': TG.orthic_triangle,
    'intouch_triangle': TG.intouch_triangle, 'contact_triangle': TG.intouch_triangle, 'extouch_triangle': TG.extouch_triangle,
    'excircle_touch': TG.excircle_touch, 'excentral_triangle': TG.excentral_triangle, 'tangential_triangle': TG.tangential_triangle,
    'pedal_triangle': TG.pedal_triangle, 'cevian_triangle': TG.cevian_triangle, 'anticevian_triangle': TG.anticevian_triangle,
}
def _pts(m, a, env):
    v = args(m, a, env)
    for x in v:
        if not isinstance(x, (np.ndarray, float)): raise GeoError('E_TYPE', 'points expected')
    return v
for name, f in POINT_FUNCS.items():
    OPS[name] = (lambda f: lambda m, a, o, env: degenerate(f, *_pts(m, a, env)))(f)
for name, f in SECOND_FUNCS.items():
    OPS[name] = (lambda f: lambda m, a, o, env: degenerate(f, *_pts(m, a, env), is_true(o.get('second'))))(f)
for name, f in LINE_FUNCS.items():
    OPS[name] = (lambda f: lambda m, a, o, env: L(degenerate(f, *_pts(m, a, env))))(f)
for name, f in CIRCLE_FUNCS.items():
    OPS[name] = (lambda f: lambda m, a, o, env: Cc(degenerate(f, *_pts(m, a, env))))(f)
for name, f in TRIANGLE_FUNCS.items():
    OPS[name] = (lambda f: lambda m, a, o, env: list(degenerate(f, *_pts(m, a, env))))(f)

@reg('apollonius_circle')
def _(m, a, o, env):
    v = args(m, a, env)
    if len(v) == 3 and isinstance(v[2], float): return Cc(degenerate(TG.apollonius_circle_pts, *v))   # XP/XQ = k
    return Cc(degenerate(TG.apollonius_circle, *v))                                                   # A-Apollonius circle

@reg('etc')
def _(m, a, o, env):
    n, A, B, C = args(m, a, env); return degenerate(TG.etc_center, int(round(n)), A, B, C)

# ================================================================== 6. tier C (coordinates); parabola not built
@reg('point_xy')
def _(m, a, o, env): x, y = args(m, a, env); return P(x, y)
@reg('origin')
def _(m, a, o, env): return P(0, 0)
@reg('x')
def _(m, a, o, env): return float(args(m, a, env)[0][0])
@reg('y')
def _(m, a, o, env): return float(args(m, a, env)[0][1])
@reg('line_eq')
def _(m, a, o, env):
    A_, B_, C_ = args(m, a, env); n = P(A_, B_); k = float(np.dot(n, n))
    if k < 1e-24: raise GeoError('E_DEGENERATE', 'a = b = 0')
    return Line(-C_ * n / k, rot90(n))
@reg('line_slope')
def _(m, a, o, env): k, q = args(m, a, env); return Line(P(0, q), P(1, k))
@reg('circle_eq')
def _(m, a, o, env): x0, y0, r = args(m, a, env); return Circle(P(x0, y0), r)
@reg('circle_gen')
def _(m, a, o, env):
    D, E, F = args(m, a, env); c = P(-D / 2, -E / 2); r2 = float(np.dot(c, c)) - F
    if r2 <= 0: raise GeoError('E_DEGENERATE', 'not a real circle');
    return Circle(c, math.sqrt(r2))
@reg('axis_x')
def _(m, a, o, env): return Line(P(0, 0), P(1, 0))
@reg('axis_y')
def _(m, a, o, env): return Line(P(0, 0), P(0, 1))
@reg('slope')
def _(m, a, o, env):
    l = args(m, a, env)[0]
    if abs(l.d[0]) < 1e-12: raise GeoError('E_DEGENERATE', 'vertical line')
    return float(l.d[1] / l.d[0])
@reg('y_intercept')
def _(m, a, o, env):
    l = args(m, a, env)[0]
    if abs(l.d[0]) < 1e-12: raise GeoError('E_DEGENERATE', 'vertical line')
    return float(l.p[1] - l.p[0] * l.d[1] / l.d[0])
for nm in ('parabola', 'point_at_x', 'sector', 'segment_region', 'region', 'difference'):
    OPS[nm] = (lambda nm: lambda m, a, o, env: (_ for _ in ()).throw(GeoError('E_NOT_IMPLEMENTED', nm + ' is not built in this prototype')))(nm)

# numbers
@reg('sin')
def _(m, a, o, env): return math.sin(math.radians(args(m, a, env)[0]))
@reg('cos')
def _(m, a, o, env): return math.cos(math.radians(args(m, a, env)[0]))
@reg('tan')
def _(m, a, o, env): return math.tan(math.radians(args(m, a, env)[0]))
@reg('max')
def _(m, a, o, env): return max(args(m, a, env))
@reg('min')
def _(m, a, o, env): return min(args(m, a, env))
@reg('abs')
def _(m, a, o, env): return abs(args(m, a, env)[0])

# ================================================================== predicates
def _E(m, a, env): return [m.ev(x, env) for x in a]
def _rel(x, y): return (x - y) / (abs(x) + abs(y) + 1e-12)
def _sc(env):
    pts = [v for v in env.values() if isinstance(v, np.ndarray)]
    return max([norm(p - q) for p, q in itertools.combinations(pts, 2)] + [1.0])

@pred('between')
def _(m, a, o, env):
    Pp, Q, R = _E(m, a, env); u = R - Pp; t = float(np.dot(Q - Pp, u)) / float(np.dot(u, u))
    return [cross(unit(u), Q - Pp)], [-t, t - 1]          # on the line, strictly between

def _side_pred(sgn):
    def f(m, a, o, env):
        Pp, Q, l = _E(m, a, env); v = cross(l.d, Pp - l.p) * cross(l.d, Q - l.p) / _sc(env) ** 2
        return [], [-sgn * v]
    return f
PREDS['same_side'] = _side_pred(1); PREDS['opposite_side'] = _side_pred(-1)

def _inside_val(Pp, obj, env):
    if isinstance(obj, Circle): return (norm(Pp - obj.c) - obj.r) / obj.r            # < 0 inside
    if isinstance(obj, Polygon):
        pts = obj.pts; n = len(pts); sg = 1 if TG.signed_area(pts[0], pts[1], pts[2]) > 0 else -1
        return max(-sg * cross(pts[(i + 1) % n] - pts[i], Pp - pts[i]) for i in range(n)) / _sc(env) ** 2
    raise GeoError('E_TYPE', 'inside needs a circle or a convex polygon')

@pred('inside')
def _(m, a, o, env): Pp, obj = _E(m, a, env); return [], [_inside_val(Pp, obj, env)]
@pred('outside')
def _(m, a, o, env): Pp, obj = _E(m, a, env); return [], [-_inside_val(Pp, obj, env)]

@pred('obtuse')
def _(m, a, o, env):
    A, B, C = _E(m, a, env); return [], [float(np.dot(unit(B - A), unit(C - A)))]     # angle at the first point > 90

@pred('convex')
def _(m, a, o, env):
    pts = _E(m, a, env); h = ccw_hinges(pts)
    if sum(1 for x in h if x > 0) > len(h) / 2: h = ccw_hinges(pts[::-1])   # clockwise order is also convex
    return [], h

@pred('congruent')
def _(m, a, o, env):
    X = _E(m, a, env); s = lambda i, j: norm(X[i] - X[j])
    return [s(0, 1) - s(3, 4), s(1, 2) - s(4, 5), s(0, 2) - s(3, 5)], []

@pred('is_equilateral')
def _(m, a, o, env): A, B, C = _E(m, a, env); return [norm(B - A) - norm(C - B), norm(C - B) - norm(A - C)], []
@pred('is_right_isosceles')
def _(m, a, o, env): A, B, C = _E(m, a, env); return [float(np.dot(B - A, C - A)), norm(B - A) - norm(C - A)], []
@pred('is_parallelogram')
def _(m, a, o, env): A, B, C, D = _E(m, a, env); return list(A + C - B - D), []
@pred('is_rectangle')
def _(m, a, o, env): A, B, C, D = _E(m, a, env); return list(A + C - B - D) + [float(np.dot(B - A, D - A))], []
@pred('is_rhombus')
def _(m, a, o, env): A, B, C, D = _E(m, a, env); return list(A + C - B - D) + [norm(B - A) - norm(D - A)], []
@pred('is_square')
def _(m, a, o, env):
    A, B, C, D = _E(m, a, env); return list(A + C - B - D) + [norm(B - A) - norm(D - A), float(np.dot(B - A, D - A))], []

@pred('inside_angle')
def _(m, a, o, env):
    Pp, A, O, B = _E(m, a, env); sc = _sc(env) ** 2
    return [], [-cross(A - O, Pp - O) * cross(A - O, B - O) / sc, -cross(B - O, Pp - O) * cross(B - O, A - O) / sc]

@pred('common_point')
def _(m, a, o, env):
    cs = _E(m, a, env); ot = m.ev(o['other_than'], env) if 'other_than' in o else None
    cands = [p for p in inter_cc(cs[0], cs[1]) if ot is None or norm(p - ot) > 1e-7]
    if not cands: raise GeoError('E_DEGENERATE', 'no second common point')
    return [min(max(abs(norm(p - c.c) - c.r) for c in cs[2:]) for p in cands)], []

@pred('isogonal_lines')
def _(m, a, o, env):
    l1, l2, A, O, B = _E(m, a, env); b = unit(unit(A - O) + unit(B - O))
    d1r = 2 * float(np.dot(l1.d, b)) * b - l1.d               # direction of l1 reflected in the bisector
    return [cross(l1.d, O - l1.p), cross(l2.d, O - l2.p), cross(d1r, l2.d)], []

@pred('passes_through')
def _(m, a, o, env):
    x, Pp = _E(m, a, env)
    return [cross(x.d, Pp - x.p) if isinstance(x, Line) else norm(Pp - x.c) - x.r], []
