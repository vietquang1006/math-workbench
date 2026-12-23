A, B, C = triangle()
require acute(A, B, C)
require scalene(A, B, C)
O = circumcenter(A, B, C)
c_O = circumcircle(A, B, C)
H = orthocenter(A, B, C)
D = foot(A, line(B, C))
E = foot(B, line(C, A))
F = foot(C, line(A, B))
draw polygon(A, B, C); c_O; segment(A, D); segment(B, E); segment(C, F); polygon(D, E, F)
label c_O "(O)"

part a:
claim coincide(H, incenter(D, E, F))

part b:
K = intersect(line(A, O), line(E, F))
L = intersect(line(A, O), line(B, C))
M = intersect(line(A, O), c_O, other_than: A)
N = intersect(tangent_at(M, c_O), line(A, D))
claim parallel(line(N, L), line(H, K))
draw segment(A, M); line(M, N); line(A, N); segment(N, L); segment(H, K)

part c:
T = intersect(line(A, D), c_O, other_than: A)
P, Q = intersections(circumcircle(A, F, T), line(B, C))
claim eq(len(C, P), len(C, Q))
draw circumcircle(A, F, T); line(P, Q)
