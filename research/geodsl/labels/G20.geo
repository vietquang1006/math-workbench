# G20 = Hà Nội (chuyên Toán) Câu IV
A, B, C = iso_triangle()
require acute(A, B, C)
H = foot(A, line(B, C))
O = point_on(segment(A, H))
require gt(len(O, H), len(O, A))
c_O = circle(O, B)
T = intersect(line(A, B), c_O, other_than: B)
E = point_on(segment(A, B))
require gt(len(A, E), len(A, T))
N = intersect(perp_bisector(C, E), line(A, H))
draw polygon(A, B, C); segment(A, H); c_O; line(A, T); segment(C, E); perp_bisector(C, E)
label c_O "(O)"

part a:
claim concyclic(A, E, N, C)
draw circumcircle(A, E, C)

part b:
K = intersect(parallel(A, line(B, C)), perp_bisector(C, E))
F = midpoint(E, T)
claim perpendicular(line(O, F), line(F, K))
draw line(A, K); segment(O, F); segment(F, K)

part c:
# common point of (O), the circle with diameter NK and line TK: the second point of line TK on (O)
X = intersect(line(T, K), c_O, other_than: T)
hide X
claim on(X, circle_diam(N, K))
draw circle_diam(N, K); line(T, K)
