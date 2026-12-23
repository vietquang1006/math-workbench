A, B, C = triangle()
require acute(A, B, C)
require le(len(A, B), len(A, C))
O = circumcenter(A, B, C)
c_O = circumcircle(A, B, C)
E = intersect(bisector(B, A, C), line(B, C))
M = foot(A, line(B, C))
N = foot(B, line(C, A))
P = foot(C, line(A, B))
H = orthocenter(A, B, C)
F = intersect(line(A, O), line(B, C))
K = intersect(line(A, H), line(P, N))
draw polygon(A, B, C); c_O; segment(A, E); segment(A, M); segment(B, N); segment(C, P); segment(A, F); segment(P, N)
label c_O "(O)"

part a:
claim eq(angle(M, P, H), angle(H, P, N))
draw segment(P, M)

part b:
claim similar(A, K, P, A, F, C)

part c:
claim le(len(E, F)*len(E, B), len(E, M)*len(E, C))
