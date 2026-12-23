A, B, C = triangle()
require acute(A, B, C)
require lt(len(A, B), len(A, C))
M = midpoint(B, C)
N = midpoint(C, A)
P = midpoint(A, B)
c_1 = circumcircle(A, P, N)
# angle PAF = angle MAC: AF is the reflection of AM in the bisector of angle A
F = intersect(line(A, reflect(M, bisector(B, A, C))), c_1, other_than: A)
require on(F, arc(c_1, P, N, minor: true))
D = intersect(line(A, M), perp_bisector(A, B))
draw polygon(A, B, C); c_1; segment(A, M); segment(A, F); segment(P, N); segment(P, D)
mark angle_mark(P, A, F, arcs: 1); angle_mark(M, A, C, arcs: 1)

part a:
claim similar(A, P, F, A, M, C)
draw segment(P, F)

part b:
claim eq(len(P, D), len(P, B)*tan(angle(N, P, F)))
draw segment(N, F)

part c:
claim collinear(B, F, D)
draw segment(B, D)
