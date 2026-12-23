"""trigeo: triangle centres, lines, circles and triangles from coordinates only.

Every function takes points as 2-D numpy arrays and returns:
  point  -> np.ndarray([x, y])
  line   -> (P, d): a point on the line and a unit direction
  circle -> (O, r): centre and radius
  triangle -> [P, Q, R]
No solver and no iteration: only closed-form formulas (barycentric coordinates,
intersections of lines, square roots). Functions raise Degenerate when the object
does not exist (point at infinity, isosceles triangle for the Steiner point, ...).

Conventions
  a = BC, b = CA, c = AB; s = semiperimeter; S = 2 * area (Conway notation)
  SA = (b^2 + c^2 - a^2) / 2, SB, SC likewise
  "vertex functions" act at the FIRST vertex: humpty(A, B, C) is the A-Humpty point,
  excenter(A, B, C) is the excentre opposite A. Rotate the arguments for B and C:
  humpty(B, C, A) is the B-Humpty point.
  bisector(P, V, Q) is the bisector of angle PVQ (vertex in the middle), as in the DSL.
"""
import math
import numpy as np

class Degenerate(Exception):
    pass

# ------------------------------------------------------------------ basic vector helpers
def pt(x, y): return np.array([float(x), float(y)])
def norm(v): return float(math.hypot(v[0], v[1]))
def unit(v):
    n = norm(v)
    if n < 1e-14: raise Degenerate('zero-length direction')
    return np.asarray(v, float) / n
def rot90(v): return np.array([-v[1], v[0]], float)
def cross(u, v): return float(u[0] * v[1] - u[1] * v[0])
def dot(u, v): return float(u[0] * v[0] + u[1] * v[1])

def line_through(P, Q): return (np.asarray(P, float), unit(np.asarray(Q, float) - P))

def intersect_lines(l1, l2):
    (p, d), (q, e) = l1, l2
    den = cross(d, e)
    if abs(den) < 1e-13: raise Degenerate('parallel lines')
    t = cross(q - p, e) / den
    return p + t * d

def foot(P, l):
    p, d = l
    return p + dot(P - p, d) * d

def reflect_point(P, l): return 2 * foot(P, l) - P

# ------------------------------------------------------------------ triangle data
def sides(A, B, C): return norm(B - C), norm(C - A), norm(A - B)

def signed_area(A, B, C): return cross(B - A, C - A) / 2

def check_triangle(A, B, C):
    a, b, c = sides(A, B, C)
    if abs(signed_area(A, B, C)) < 1e-12 * max(a, b, c, 1e-300) ** 2: raise Degenerate('collinear vertices')

def conway(A, B, C):
    a, b, c = sides(A, B, C)
    SA, SB, SC = (b*b + c*c - a*a) / 2, (c*c + a*a - b*b) / 2, (a*a + b*b - c*c) / 2
    S = 2 * abs(signed_area(A, B, C))
    return a, b, c, SA, SB, SC, S

def from_bary(A, B, C, u, v, w):
    s = u + v + w
    if abs(s) < 1e-12 * (abs(u) + abs(v) + abs(w)): raise Degenerate('point at infinity')
    return (u * A + v * B + w * C) / s

def to_bary(P, A, B, C):
    """Signed (normalised) barycentric coordinates of P."""
    T = signed_area(A, B, C)
    return signed_area(P, B, C) / T, signed_area(A, P, C) / T, signed_area(A, B, P) / T

# ------------------------------------------------------------------ classical centres
def centroid(A, B, C): return (A + B + C) / 3                                   # X(2)

def incenter(A, B, C):                                                           # X(1)
    a, b, c = sides(A, B, C); return from_bary(A, B, C, a, b, c)

def circumcenter(A, B, C):                                                       # X(3)
    check_triangle(A, B, C)
    a, b, c, SA, SB, SC, S = conway(A, B, C)
    return from_bary(A, B, C, a*a*SA, b*b*SB, c*c*SC)

def orthocenter(A, B, C): return A + B + C - 2 * circumcenter(A, B, C)           # X(4)

def nine_point_center(A, B, C): return (circumcenter(A, B, C) + orthocenter(A, B, C)) / 2   # X(5)

def symmedian_point(A, B, C):                                                    # X(6), Lemoine point
    a, b, c = sides(A, B, C); return from_bary(A, B, C, a*a, b*b, c*c)
lemoine_point = symmedian_point

def gergonne_point(A, B, C):                                                     # X(7)
    a, b, c = sides(A, B, C); s = (a + b + c) / 2
    return from_bary(A, B, C, 1 / (s - a), 1 / (s - b), 1 / (s - c))

def nagel_point(A, B, C):                                                        # X(8)
    a, b, c = sides(A, B, C); s = (a + b + c) / 2
    return from_bary(A, B, C, s - a, s - b, s - c)

def mittenpunkt(A, B, C):                                                        # X(9)
    a, b, c = sides(A, B, C); s = (a + b + c) / 2
    return from_bary(A, B, C, a * (s - a), b * (s - b), c * (s - c))

def spieker_center(A, B, C):                                                     # X(10)
    a, b, c = sides(A, B, C); return from_bary(A, B, C, b + c, c + a, a + b)

def feuerbach_point(A, B, C):                                                    # X(11)
    """Point where the incircle touches the nine-point circle (inside it)."""
    I, r = incircle(A, B, C); N = nine_point_center(A, B, C)
    if norm(I - N) < 1e-12 * r: raise Degenerate('equilateral triangle: incircle = nine-point circle')
    return I + r * unit(I - N)

def ex_feuerbach_point(A, B, C):
    """Point where the excircle opposite A touches the nine-point circle (outside it)."""
    J, ra = excircle(A, B, C); N, rn = nine_point_circle(A, B, C)
    return N + rn * unit(J - N)

def fermat_point(A, B, C, second=False):                                         # X(13), X(14)
    a, b, c, SA, SB, SC, S = conway(A, B, C); k = math.sqrt(3)
    if not second:
        return from_bary(A, B, C, 1 / (k*SA + S), 1 / (k*SB + S), 1 / (k*SC + S))
    return from_bary(A, B, C, 1 / (k*SA - S), 1 / (k*SB - S), 1 / (k*SC - S))

def isodynamic_point(A, B, C, second=False):                                     # X(15), X(16)
    a, b, c = sides(A, B, C); al, be, ga = angles(A, B, C); sg = -1 if second else 1
    f = lambda x, t: x * math.sin(t + sg * math.pi / 3)
    return from_bary(A, B, C, f(a, al), f(b, be), f(c, ga))

def _equilateral_apex(P, Q, away_from):
    """Apex of the equilateral triangle on PQ, on the side of line PQ away from `away_from`."""
    M = (P + Q) / 2; h = rot90(Q - P) * (math.sqrt(3) / 2)
    X1, X2 = M + h, M - h
    return X1 if cross(Q - P, X1 - P) * cross(Q - P, away_from - P) < 0 else X2

def napoleon_point(A, B, C, second=False):                                       # X(17), X(18)
    """Lines from each vertex to the centre of the equilateral triangle on the opposite side
    (outward for the first point, inward for the second) meet here."""
    def centre(P, Q, R):
        apex = _equilateral_apex(P, Q, R)                       # outward apex
        if second: apex = reflect_point(apex, line_through(P, Q))   # inward apex
        return (P + Q + apex) / 3
    Na, Nb = centre(B, C, A), centre(C, A, B)
    return intersect_lines(line_through(A, Na), line_through(B, Nb))

def de_longchamps_point(A, B, C): return 2 * circumcenter(A, B, C) - orthocenter(A, B, C)   # X(20)

def schiffler_point(A, B, C):                                                    # X(21)
    """Common point of the Euler lines of ABC, IBC, ICA, IAB."""
    a, b, c = sides(A, B, C)
    f = lambda a, b, c: a / (b * (a*a + c*c - b*b) + c * (a*a + b*b - c*c))
    return from_bary(A, B, C, f(a, b, c), f(b, c, a), f(c, a, b))

def bevan_point(A, B, C): return 2 * circumcenter(A, B, C) - incenter(A, B, C)   # X(40)

def kosnita_point(A, B, C): return isogonal_conjugate(nine_point_center(A, B, C), A, B, C)  # X(54)

def steiner_point(A, B, C):                                                      # X(99)
    a, b, c = sides(A, B, C)
    d = (b*b - c*c, c*c - a*a, a*a - b*b)
    if min(abs(x) for x in d) < 1e-12 * max(a, b, c) ** 2: raise Degenerate('isosceles triangle: Steiner point at a vertex')
    return from_bary(A, B, C, 1 / d[0], 1 / d[1], 1 / d[2])

def tarry_point(A, B, C): return 2 * circumcenter(A, B, C) - steiner_point(A, B, C)   # X(98), antipode of X(99)

def brocard_point(A, B, C, second=False):
    """First Brocard point: angle(PAB) = angle(PBC) = angle(PCA); second: angle(PAC) = angle(PBA) = angle(PCB)."""
    a, b, c = sides(A, B, C)
    if not second: return from_bary(A, B, C, c*c*a*a, a*a*b*b, b*b*c*c)
    return from_bary(A, B, C, a*a*b*b, b*b*c*c, c*c*a*a)

def apollonius_circle_ex(A, B, C):
    """Apollonius circle: the circle that touches the three excircles and contains them."""
    J = [excenter(A, B, C), excenter(B, C, A), excenter(C, A, B)]
    R = [excircle(A, B, C)[1], excircle(B, C, A)[1], excircle(C, A, B)[1]]
    # |X - J_i|^2 = (rho - r_i)^2; differences are linear in (X, rho)
    M = np.array([[2 * (J[0] - J[i])[0], 2 * (J[0] - J[i])[1]] for i in (1, 2)])
    rhs0 = np.array([dot(J[0], J[0]) - dot(J[i], J[i]) - R[0]**2 + R[i]**2 for i in (1, 2)])
    rhs1 = np.array([2 * (R[0] - R[i]) for i in (1, 2)])
    X0 = np.linalg.solve(M, rhs0); X1 = np.linalg.solve(M, rhs1)      # X = X0 + rho * X1
    D = X0 - J[0]
    qa, qb, qc = dot(X1, X1) - 1, 2 * dot(D, X1) + 2 * R[0], dot(D, D) - R[0]**2
    disc = qb * qb - 4 * qa * qc
    roots = [(-qb + sg * math.sqrt(max(disc, 0))) / (2 * qa) for sg in (1, -1)]
    rho = max(roots)
    if rho <= max(R): raise Degenerate('no enclosing circle')
    return X0 + rho * X1, rho

def apollonius_center(A, B, C): return apollonius_circle_ex(A, B, C)[0]         # X(970)

def apollonius_point(A, B, C):                                                   # X(181)
    """Lines from each vertex to the point where the Apollonius circle touches the opposite excircle meet here."""
    X, rho = apollonius_circle_ex(A, B, C)
    Ta = X + rho * unit(excenter(A, B, C) - X)
    Tb = X + rho * unit(excenter(B, C, A) - X)
    return intersect_lines(line_through(A, Ta), line_through(B, Tb))

# ------------------------------------------------------------------ vertex centres
def excenter(A, B, C):
    a, b, c = sides(A, B, C); return from_bary(A, B, C, -a, b, c)

def humpty_point(A, B, C):
    """A-Humpty point: second common point of the circle through A tangent to BC at B and the circle
    through A tangent to BC at C (so angle(PBC) = angle(PAB), angle(PCB) = angle(PAC)). It is on the
    A-median, it is the foot of the orthocentre on the A-median, and it lies on circle (BHC)."""
    return foot(orthocenter(A, B, C), line_through(A, (B + C) / 2))

def dumpty_point(A, B, C):
    """A-Dumpty point: on the A-symmedian with angle(PAB) = angle(PCA) and angle(PAC) = angle(PBA);
    it is the foot of the circumcentre on the A-symmedian (midpoint of the symmedian chord) and lies on circle (BOC)."""
    return foot(circumcenter(A, B, C), symmedian(A, B, C))

def isogonal_conjugate(P, A, B, C):
    a, b, c = sides(A, B, C); u, v, w = to_bary(P, A, B, C)
    if min(abs(u), abs(v), abs(w)) < 1e-13: raise Degenerate('point on a sideline: conjugate at infinity or at a vertex')
    return from_bary(A, B, C, a*a / u, b*b / v, c*c / w)

def isotomic_conjugate(P, A, B, C):
    u, v, w = to_bary(P, A, B, C)
    if min(abs(u), abs(v), abs(w)) < 1e-13: raise Degenerate('point on a sideline')
    return from_bary(A, B, C, 1 / u, 1 / v, 1 / w)

# ------------------------------------------------------------------ lines
def bisector(P, V, Q):          # internal bisector of angle PVQ, as (V, d)
    return (np.asarray(V, float), unit(unit(P - V) + unit(Q - V)))

def ext_bisector(P, V, Q):
    V0, d = bisector(P, V, Q); return (V0, rot90(d))

def perp_bisector(P, Q): return ((P + Q) / 2, unit(rot90(Q - P)))

def median(A, B, C): return line_through(A, (B + C) / 2)

def altitude(A, B, C): return (np.asarray(A, float), unit(rot90(C - B)))

def symmedian(A, B, C): return line_through(A, symmedian_point(A, B, C))

def euler_line(A, B, C):
    O, H = circumcenter(A, B, C), orthocenter(A, B, C)
    if norm(O - H) < 1e-12 * max(sides(A, B, C)): raise Degenerate('equilateral triangle: no Euler line')
    return line_through(O, H)

def brocard_axis(A, B, C): return line_through(circumcenter(A, B, C), symmedian_point(A, B, C))

def simson_line(P, A, B, C):
    """Line through the feet of P on the sides (P on the circumcircle)."""
    F = [foot(P, line_through(B, C)), foot(P, line_through(C, A)), foot(P, line_through(A, B))]
    i, j = max([(0, 1), (0, 2), (1, 2)], key=lambda ij: norm(F[ij[0]] - F[ij[1]]))
    return line_through(F[i], F[j])

# ------------------------------------------------------------------ circles
def circle_through(P, Q, R):
    O = circumcenter(P, Q, R); return O, norm(P - O)
circumcircle = circle_through

def incircle(A, B, C):
    I = incenter(A, B, C); return I, abs(signed_area(A, B, C)) / (sum(sides(A, B, C)) / 2)

def excircle(A, B, C):
    a, b, c = sides(A, B, C); s = (a + b + c) / 2
    return excenter(A, B, C), abs(signed_area(A, B, C)) / (s - a)

def nine_point_circle(A, B, C):
    O, R = circumcircle(A, B, C); return nine_point_center(A, B, C), R / 2
euler_circle = feuerbach_circle = nine_point_circle

def spieker_circle(A, B, C):
    return spieker_center(A, B, C), incircle(A, B, C)[1] / 2

def brocard_circle(A, B, C):
    O, K = circumcenter(A, B, C), symmedian_point(A, B, C); return (O + K) / 2, norm(O - K) / 2

def apollonius_circle_pts(P, Q, k):
    """Locus of X with XP / XQ = k (k > 0, k != 1)."""
    if k <= 0 or abs(k - 1) < 1e-12: raise Degenerate('k = 1 gives the perpendicular bisector')
    O = (P - k * k * Q) / (1 - k * k); return O, k * norm(P - Q) / abs(1 - k * k)

def apollonius_circle(A, B, C):
    """A-Apollonius circle: locus of X with XB / XC = AB / AC; it goes through A and the feet of both bisectors from A."""
    a, b, c = sides(A, B, C); return apollonius_circle_pts(B, C, c / b)

def _tangent_circle_in_angle(A, B, C, external):
    """Circle tangent to lines AB and AC (inside angle BAC) and tangent to the circumcircle:
    internally (mixtilinear incircle) or externally (mixtilinear excircle)."""
    O, R = circumcircle(A, B, C)
    u1, u2 = unit(B - A), unit(C - A); u = unit(u1 + u2); s = abs(cross(u1, u))
    sg = 1 if external else -1
    # |A - O + t u| = R + sg * t * s, with |A - O| = R  ->  t = 2 (sg R s - u.(A - O)) / (1 - s^2)
    t = 2 * (sg * R * s - dot(u, A - O)) / (1 - s * s)
    return A + t * u, t * s

def mixtilinear_incircle(A, B, C): return _tangent_circle_in_angle(A, B, C, False)
def mixtilinear_excircle(A, B, C): return _tangent_circle_in_angle(A, B, C, True)

def pedal_circle(P, A, B, C): return circle_through(*pedal_triangle(P, A, B, C))

def polar_circle(A, B, C):
    """Centre H, radius^2 = -4 R^2 cos A cos B cos C (exists only for an obtuse triangle)."""
    O, R = circumcircle(A, B, C); al, be, ga = angles(A, B, C)
    k = -4 * R * R * math.cos(al) * math.cos(be) * math.cos(ga)
    if k <= 0: raise Degenerate('polar circle exists only for an obtuse triangle')
    return orthocenter(A, B, C), math.sqrt(k)

# ------------------------------------------------------------------ triangles
def medial_triangle(A, B, C): return [(B + C) / 2, (C + A) / 2, (A + B) / 2]
def antimedial_triangle(A, B, C): return [B + C - A, C + A - B, A + B - C]
def orthic_triangle(A, B, C):
    return [foot(A, line_through(B, C)), foot(B, line_through(C, A)), foot(C, line_through(A, B))]
def intouch_triangle(A, B, C):
    I = incenter(A, B, C); return [foot(I, line_through(B, C)), foot(I, line_through(C, A)), foot(I, line_through(A, B))]
contact_triangle = intouch_triangle
def excircle_touch(A, B, C):
    """Points where the excircle opposite A touches lines BC, CA, AB."""
    J = excenter(A, B, C); return [foot(J, line_through(B, C)), foot(J, line_through(C, A)), foot(J, line_through(A, B))]
def extouch_triangle(A, B, C):
    return [excircle_touch(A, B, C)[0], excircle_touch(B, C, A)[0], excircle_touch(C, A, B)[0]]
def excentral_triangle(A, B, C): return [excenter(A, B, C), excenter(B, C, A), excenter(C, A, B)]
def tangential_triangle(A, B, C):
    O = circumcenter(A, B, C)
    tA, tB, tC = [(X, unit(rot90(X - O))) for X in (A, B, C)]
    return [intersect_lines(tB, tC), intersect_lines(tC, tA), intersect_lines(tA, tB)]
def pedal_triangle(P, A, B, C):
    return [foot(P, line_through(B, C)), foot(P, line_through(C, A)), foot(P, line_through(A, B))]
def cevian_triangle(P, A, B, C):
    u, v, w = to_bary(P, A, B, C)
    return [from_bary(A, B, C, 0, v, w), from_bary(A, B, C, u, 0, w), from_bary(A, B, C, u, v, 0)]
def anticevian_triangle(P, A, B, C):
    u, v, w = to_bary(P, A, B, C)
    return [from_bary(A, B, C, -u, v, w), from_bary(A, B, C, u, -v, w), from_bary(A, B, C, u, v, -w)]

# ------------------------------------------------------------------ misc
def angles(A, B, C):
    def ang(P, V, Q): return math.acos(max(-1.0, min(1.0, dot(unit(P - V), unit(Q - V)))))
    return ang(B, A, C), ang(C, B, A), ang(A, C, B)

ETC = {   # Kimberling's Encyclopedia of Triangle Centers numbers
    1: incenter, 2: centroid, 3: circumcenter, 4: orthocenter, 5: nine_point_center, 6: symmedian_point,
    7: gergonne_point, 8: nagel_point, 9: mittenpunkt, 10: spieker_center, 11: feuerbach_point,
    13: fermat_point, 14: lambda A, B, C: fermat_point(A, B, C, True),
    15: isodynamic_point, 16: lambda A, B, C: isodynamic_point(A, B, C, True),
    17: napoleon_point, 18: lambda A, B, C: napoleon_point(A, B, C, True),
    20: de_longchamps_point, 21: schiffler_point, 40: bevan_point, 54: kosnita_point,
    98: tarry_point, 99: steiner_point, 181: apollonius_point, 970: apollonius_center,
}
def etc_center(n, A, B, C):
    if n not in ETC: raise Degenerate(f'X({n}) is not in this library')
    return ETC[n](A, B, C)
