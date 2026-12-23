A, B, C = triangle()
require lt(len(A, B), len(A, C))
O = incenter(A, B, C)
c_O = incircle(A, B, C)
D = foot(O, line(A, B))
E = foot(O, line(A, C))
F = foot(O, line(B, C))
H = foot(F, line(D, E))
draw polygon(A, B, C); c_O; polygon(D, E, F); segment(F, H)
label c_O "(O)"

part a:
claim concyclic(B, D, O, F)
draw circumcircle(B, D, O)

part b:
claim eq(len(B, F)*len(E, H), len(F, H)*len(O, F))
claim eq(angle(B, H, F), angle(F, H, C))
draw segment(B, H); segment(C, H)

part c:
N = point_on(arc(c_O, E, F, minor: true))
P = foot(N, line(D, E))
Q = foot(N, line(D, F))
optimize max len(P, Q) over N
find angle(E, O, N)
draw segment(N, P); segment(N, Q); segment(P, Q)
