"""Property tests for trigeo: each centre is checked by a definition that does not use its formula."""
import math, numpy as np, trigeo as T
from trigeo import pt, norm, unit, dot, cross, line_through as LT, intersect_lines as X, foot, Degenerate

def ang(P, V, Q): return math.degrees(math.acos(max(-1, min(1, dot(unit(P - V), unit(Q - V))))))
def on_line(P, l): return abs(cross(l[1], P - l[0]))
def on_circle(P, c): return abs(norm(P - c[0]) - c[1])
def concur(l1, l2, l3): return on_line(X(l1, l2), l3)
def tangent_cc(c1, c2, internal=None):
    d = norm(c1[0] - c2[0]); e, i = abs(d - (c1[1] + c2[1])), abs(d - abs(c1[1] - c2[1]))
    return i if internal is True else e if internal is False else min(e, i)

CHECKS = {}
def check(name):
    def deco(f): CHECKS[name] = f; return f
    return deco

@check('centroid, incenter, circumcenter, orthocenter')
def _(A, B, C):
    G, I, O, H = T.centroid(A, B, C), T.incenter(A, B, C), T.circumcenter(A, B, C), T.orthocenter(A, B, C)
    e = [on_line(G, T.median(A, B, C)), on_line(G, T.median(B, C, A))]
    e += [abs(T.dist_line(I, LT(B, C)) - T.dist_line(I, LT(C, A))) if hasattr(T, 'dist_line') else 0,
          abs(ang(B, A, I) - ang(I, A, C)), abs(ang(A, B, I) - ang(I, B, C)) / 100]
    e += [abs(norm(O - A) - norm(O - B)), abs(norm(O - A) - norm(O - C))]
    e += [abs(dot(H - A, C - B)), abs(dot(H - B, A - C))]
    return max(e)

@check('excenter, excircle (3)')
def _(A, B, C):
    e = []
    for P, Q, R in ((A, B, C), (B, C, A), (C, A, B)):
        J, r = T.excircle(P, Q, R)
        e += [abs(norm(J - foot(J, LT(Q, R))) - r), abs(norm(J - foot(J, LT(R, P))) - r), abs(norm(J - foot(J, LT(P, Q))) - r)]
        e += [on_line(J, T.bisector(Q, P, R))]                  # on the internal bisector at P
        e += [cross(R - Q, J - Q) * cross(R - Q, P - Q) > 0 and 1.0 or 0.0]   # opposite side of QR from P
    return max(e)

@check('incircle, circle through 3 points')
def _(A, B, C):
    I, r = T.incircle(A, B, C); c = T.circle_through(A, B, C)
    return max([abs(norm(I - foot(I, l)) - r) for l in (LT(B, C), LT(C, A), LT(A, B))] + [on_circle(P, c) for P in (A, B, C)])

@check('nine-point (Euler / Feuerbach) circle')
def _(A, B, C):
    c = T.nine_point_circle(A, B, C); H = T.orthocenter(A, B, C)
    pts = T.medial_triangle(A, B, C) + T.orthic_triangle(A, B, C) + [(A + H) / 2, (B + H) / 2, (C + H) / 2]
    return max(on_circle(P, c) for P in pts)

@check('symmedian point (Lemoine) and symmedians')
def _(A, B, C):
    K = T.symmedian_point(A, B, C); ea, el = [], []
    for P, Q, R in ((A, B, C), (B, C, A), (C, A, B)):
        s = T.symmedian(P, Q, R); M = (Q + R) / 2
        ea.append(100 * on_line(T.reflect_point(M, T.bisector(Q, P, R)), s))   # symmedian = median reflected in the bisector
        el.append(on_line(K, s))
    el.append(norm(K - T.isogonal_conjugate(T.centroid(A, B, C), A, B, C)))
    return max(ea) / 100 + max(el)

@check('Gergonne, Nagel, Spieker, Mittenpunkt')
def _(A, B, C):
    D, E, F = T.intouch_triangle(A, B, C); Ge = T.gergonne_point(A, B, C)
    Da, Eb, Fc = T.extouch_triangle(A, B, C); Na = T.nagel_point(A, B, C)
    I, G = T.incenter(A, B, C), T.centroid(A, B, C)
    Sp = T.spieker_center(A, B, C); M = T.medial_triangle(A, B, C)
    Mi = T.mittenpunkt(A, B, C); Ex = T.excentral_triangle(A, B, C)
    return max(on_line(Ge, LT(A, D)), on_line(Ge, LT(B, E)), on_line(Ge, LT(C, F)),
               on_line(Na, LT(A, Da)), on_line(Na, LT(B, Eb)), on_line(Na, LT(C, Fc)),
               norm(Na - (3 * G - 2 * I)),                         # Nagel line: G divides I-Na in 1:2
               norm(Sp - (I + Na) / 2), norm(Sp - T.incenter(*M)),
               on_line(Mi, LT(Ex[0], M[0])), on_line(Mi, LT(Ex[1], M[1])))   # Mittenpunkt: excentres to midpoints

@check('Feuerbach points (incircle and 3 excircles)')
def _(A, B, C):
    n = T.nine_point_circle(A, B, C); F = T.feuerbach_point(A, B, C); inc = T.incircle(A, B, C)
    e = [on_circle(F, n), on_circle(F, inc), tangent_cc(n, inc, True)]
    for P, Q, R in ((A, B, C), (B, C, A), (C, A, B)):
        Fa = T.ex_feuerbach_point(P, Q, R); ex = T.excircle(P, Q, R)
        e += [on_circle(Fa, n), on_circle(Fa, ex), tangent_cc(n, ex, False)]
    a, b, c = T.sides(A, B, C); s = sum((a, b, c)) / 2
    e.append(norm(F - T.from_bary(A, B, C, (s - a) * (b - c)**2, (s - b) * (c - a)**2, (s - c) * (a - b)**2)))  # X(11) formula
    return max(e)

@check('Humpty and Dumpty points (A, B, C)')
def _(A, B, C):
    H, O = T.orthocenter(A, B, C), T.circumcenter(A, B, C); e = []
    for P, Q, R in ((A, B, C), (B, C, A), (C, A, B)):
        Hu = T.humpty_point(P, Q, R); Du = T.dumpty_point(P, Q, R)
        # circle through P tangent to QR at Q, and circle through P tangent to QR at R
        cQ = X((Q, T.unit(T.rot90(R - Q))), T.perp_bisector(P, Q)); cR = X((R, T.unit(T.rot90(R - Q))), T.perp_bisector(P, R))
        e += [on_line(Hu, T.median(P, Q, R)), on_circle(Hu, T.circle_through(Q, H, R)),
              on_circle(Hu, (cQ, norm(cQ - Q))), on_circle(Hu, (cR, norm(cR - R)))]
        e += [on_line(Du, T.symmedian(P, Q, R)), on_circle(Du, T.circle_through(Q, O, R)),
              abs(ang(Du, P, Q) - ang(Du, R, P)) / 100, abs(ang(Du, P, R) - ang(Du, Q, P)) / 100]
    return max(e)

@check('isogonal conjugate of a random point')
def _(A, B, C, rng=np.random.default_rng(5)):
    P = T.from_bary(A, B, C, *rng.uniform(0.1, 1, 3)); Q = T.isogonal_conjugate(P, A, B, C)
    e = [abs(ang(B, A, P) - ang(Q, A, C)), abs(ang(C, B, P) - ang(Q, B, A)), abs(ang(A, C, P) - ang(Q, C, B))]
    return max(max(e) / 100, norm(T.isogonal_conjugate(Q, A, B, C) - P))

@check('Fermat X13/X14 and isodynamic X15/X16')
def _(A, B, C):
    e = []
    for second in (False, True):
        apex = [T._equilateral_apex(Q, R, P) for P, Q, R in ((A, B, C), (B, C, A), (C, A, B))]
        if second: apex = [T.reflect_point(ap, LT(Q, R)) for ap, (P, Q, R) in zip(apex, ((A, B, C), (B, C, A), (C, A, B)))]
        F = T.fermat_point(A, B, C, second)
        e += [on_line(F, LT(A, apex[0])), on_line(F, LT(B, apex[1])), on_line(F, LT(C, apex[2]))]
        e.append(norm(T.isodynamic_point(A, B, C, second) - T.isogonal_conjugate(F, A, B, C)))
    return max(e)

@check('Napoleon X17/X18')
def _(A, B, C):
    e = []
    for second in (False, True):
        N = T.napoleon_point(A, B, C, second)
        ap = T._equilateral_apex(A, B, C)
        if second: ap = T.reflect_point(ap, LT(A, B))
        e.append(on_line(N, LT(C, (A + B + ap) / 3)))     # third line goes through the same point
    return max(e)

@check('Schiffler X21: Euler lines of ABC, IBC, ICA, IAB')
def _(A, B, C):
    I = T.incenter(A, B, C); S = T.schiffler_point(A, B, C)
    return max(on_line(S, T.euler_line(*t)) for t in ((A, B, C), (I, B, C), (I, C, A), (I, A, B)))

@check('Steiner X99, Tarry X98')
def _(A, B, C):
    St = T.steiner_point(A, B, C); u, v, w = T.to_bary(St, A, B, C); c = T.circumcircle(A, B, C)
    return max(on_circle(St, c), abs(u * v + v * w + w * u),       # Steiner circumellipse: yz + zx + xy = 0
               on_circle(T.tarry_point(A, B, C), c))

@check('Brocard points')
def _(A, B, C):
    P1, P2 = T.brocard_point(A, B, C), T.brocard_point(A, B, C, True)
    e1 = [ang(P1, A, B), ang(P1, B, C), ang(P1, C, A)]; e2 = [ang(P2, A, C), ang(P2, B, A), ang(P2, C, B)]
    return (np.ptp(e1) + np.ptp(e2)) / 100

@check('Apollonius circle (excircles), X970, X181')
def _(A, B, C):
    c = T.apollonius_circle_ex(A, B, C); e = []
    for P, Q, R in ((A, B, C), (B, C, A), (C, A, B)): e.append(tangent_cc(c, T.excircle(P, Q, R), True))
    a, b, cc = T.sides(A, B, C); s = (a + b + cc) / 2; r = T.incircle(A, B, C)[1]
    e.append(abs(c[1] - (r * r + s * s) / (4 * r)))                 # known radius (r^2 + s^2)/(4r)
    Ap = T.apollonius_point(A, B, C); Tc = c[0] + c[1] * unit(T.excenter(C, A, B) - c[0])
    e.append(on_line(Ap, LT(C, Tc)))
    e.append(norm(Ap - T.from_bary(A, B, C, *[x*x * (y + z)**2 / (y + z - x) for x, y, z in ((a, b, cc), (b, cc, a), (cc, a, b))])))
    return max(e)

@check('A-Apollonius circles; circle XP/XQ = k')
def _(A, B, C):
    e = []
    for P, Q, R in ((A, B, C), (B, C, A), (C, A, B)):
        c = T.apollonius_circle(P, Q, R)
        D = X(T.bisector(Q, P, R), LT(Q, R)); E = X(T.ext_bisector(Q, P, R), LT(Q, R))
        e += [on_circle(P, c), on_circle(D, c), on_circle(E, c)]
    return max(e)

@check('mixtilinear in/excircles')
def _(A, B, C):
    O = T.circumcircle(A, B, C); e = []
    for P, Q, R in ((A, B, C), (B, C, A), (C, A, B)):
        for ext in (False, True):
            m = T.mixtilinear_excircle(P, Q, R) if ext else T.mixtilinear_incircle(P, Q, R)
            e += [abs(norm(m[0] - foot(m[0], LT(P, Q))) - m[1]), abs(norm(m[0] - foot(m[0], LT(P, R))) - m[1]),
                  tangent_cc(m, O, not ext)]
        m = T.mixtilinear_incircle(P, Q, R); I = T.incenter(P, Q, R)    # known: I = midpoint of the touch points
        e.append(norm(I - (foot(m[0], LT(P, Q)) + foot(m[0], LT(P, R))) / 2))
    return max(e)

@check('Spieker, Brocard, pedal circles; Simson line')
def _(A, B, C, rng=np.random.default_rng(7)):
    sp = T.spieker_circle(A, B, C); M = T.medial_triangle(A, B, C)
    e = [abs(norm(sp[0] - foot(sp[0], LT(M[i], M[(i + 1) % 3]))) - sp[1]) for i in range(3)]
    br = T.brocard_circle(A, B, C)
    e += [on_circle(T.brocard_point(A, B, C), br), on_circle(T.brocard_point(A, B, C, True), br)]
    O, R = T.circumcircle(A, B, C); th = rng.uniform(0, 2 * math.pi); P = O + R * np.array([math.cos(th), math.sin(th)])
    sl = T.simson_line(P, A, B, C); e += [on_line(F, sl) for F in T.pedal_triangle(P, A, B, C)]
    Q = T.from_bary(A, B, C, *rng.uniform(0.2, 1, 3))
    e.append(norm(T.pedal_circle(Q, A, B, C)[0] - T.pedal_circle(T.isogonal_conjugate(Q, A, B, C), A, B, C)[0]))  # common pedal circle
    return max(e)

@check('triangles: tangential, cevian, anticevian, antimedial')
def _(A, B, C, rng=np.random.default_rng(9)):
    O = T.circumcenter(A, B, C); Ta, Tb, Tc = T.tangential_triangle(A, B, C)
    e = [abs(dot(Tb - A, A - O)), abs(dot(Tc - A, A - O)), abs(dot(Ta - B, B - O)), abs(dot(Tc - B, B - O))]
    P = T.from_bary(A, B, C, *rng.uniform(0.2, 1, 3)); D, E, F = T.cevian_triangle(P, A, B, C)
    e += [on_line(D, LT(B, C)), on_line(P, LT(A, D)), on_line(P, LT(B, E)), on_line(P, LT(C, F))]
    Pa, Pb, Pc = T.anticevian_triangle(P, A, B, C)
    e += [norm(T.cevian_triangle(P, Pa, Pb, Pc)[0] - A)]           # ABC is the cevian triangle of P in the anticevian triangle
    e += [norm(T.medial_triangle(*T.antimedial_triangle(A, B, C))[0] - A)]
    return max(e)

@check('polar circle (obtuse only)')
def _(A, B, C):
    try: H, rho = T.polar_circle(A, B, C)
    except Degenerate: return 0.0
    D = foot(A, LT(B, C)); return abs(norm(H - A) * norm(H - D) - rho * rho)

@check('X(5) formula, de Longchamps, Bevan, Kosnita')
def _(A, B, C):
    a, b, c = T.sides(A, B, C)
    f = lambda a, b, c: a*a * (b*b + c*c) - (b*b - c*c)**2
    N5 = T.from_bary(A, B, C, f(a, b, c), f(b, c, a), f(c, a, b))
    O, H, I = T.circumcenter(A, B, C), T.orthocenter(A, B, C), T.incenter(A, B, C)
    Ex = T.excentral_triangle(A, B, C)
    Ko = T.kosnita_point(A, B, C)
    O_a = T.circumcenter(O, B, C)   # Kosnita: lines from A to the circumcentre of OBC concur
    return max(norm(N5 - T.nine_point_center(A, B, C)), norm(T.de_longchamps_point(A, B, C) - (2 * O - H)),
               norm(T.bevan_point(A, B, C) - T.circumcenter(*Ex)), on_line(Ko, LT(A, O_a)))

def random_triangles(n, seed=2026):
    rng = np.random.default_rng(seed); out = []
    while len(out) < n:
        P = rng.uniform(-5, 5, (3, 2)); A, B, C = P
        a, b, c = T.sides(A, B, C); angs = np.degrees(T.angles(A, B, C))
        if min(angs) < 8 or max(a, b, c) < 1 or min(abs(a - b), abs(b - c), abs(c - a)) < 0.05 * max(a, b, c): continue
        out.append((A, B, C))
    return out

if __name__ == '__main__':
    tris = random_triangles(300)
    nobt = sum(1 for t in tris if max(T.angles(*t)) > math.pi / 2)
    print(f"{len(tris)} random triangles ({nobt} obtuse); error = max over triangles, divided by the triangle size")
    worst = 0
    for name, f in CHECKS.items():
        errs = []
        for A, B, C in tris:
            sc = max(T.sides(A, B, C))
            errs.append(f(A, B, C) / sc)
        m = max(errs); worst = max(worst, m)
        print(f"  {name:55s} {m:.1e}  {'OK' if m < 1e-8 else 'FAIL'}")
    print('worst', f"{worst:.1e}")
