A, B, C = triangle()
require acute(A, B, C)
require lt(len(A, B), len(A, C))
D = foot(A, line(B, C))
E = foot(B, line(C, A))
F = foot(C, line(A, B))
H = orthocenter(A, B, C)
M = foot(D, line(B, H))
N = foot(D, line(C, H))
draw polygon(A, B, C); segment(A, D); segment(B, E); segment(C, F); segment(D, M); segment(D, N)

part a:
claim eq(len(A, E)*len(A, C), len(A, F)*len(A, B))
claim parallel(line(M, N), line(E, F))
draw segment(M, N); segment(E, F)

part b:
O = midpoint(A, D)
c_O = circle_diam(A, D)
P = intersect(c_O, line(A, B), other_than: A)
Q = intersect(c_O, line(A, C), other_than: A)
claim collinear(M, N, P, Q)
draw c_O; line(P, Q)
label c_O "(O)"

part c:
S = intersect(circle_diam(D, C), line(O, C), other_than: C)
T = intersect(line(D, S), line(A, C))
claim eq(len(A, C)*len(T, Q), len(A, T)*len(Q, C))
draw circle_diam(D, C); segment(O, C); line(D, T)
