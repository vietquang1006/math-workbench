A, B, C = triangle()
require acute(A, B, C)
require lt(len(A, B), len(A, C))
O = circumcenter(A, B, C)
c_O = circumcircle(A, B, C)
D = foot(A, line(B, C))
E = foot(B, line(C, A))
F = foot(C, line(A, B))
H = orthocenter(A, B, C)
draw polygon(A, B, C); c_O; segment(A, D); segment(B, E); segment(C, F)
label c_O "(O)"

part a:
claim concyclic(B, C, E, F)
claim eq(len(A, B)*len(A, F), len(A, C)*len(A, E))
draw segment(E, F)

part b:
P = intersect(perpendicular(O, line(A, O)), line(A, B))
Q = intersect(perpendicular(O, line(A, O)), line(A, C))
claim parallel(line(P, Q), line(E, F))
draw segment(A, O); line(P, Q)

part c:
require eq(angle(B, A, C), 45)
claim eq(len(H, P) + len(P, Q) + len(Q, H), 2*radius(c_O))
draw polygon(H, P, Q)
