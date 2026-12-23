A, B, C = triangle()
require acute(A, B, C)
require lt(len(A, B), len(A, C))
O = circumcenter(A, B, C)
c_O = circumcircle(A, B, C)
H = foot(A, line(B, C))
I = incenter(A, B, C)
M = intersect(line(A, I), c_O, other_than: A)
F = mirror(A, O)
N = intersect(line(M, F), line(A, H))
K = intersect(line(M, F), line(B, C))
draw polygon(A, B, C); c_O; segment(A, H); segment(A, M); segment(A, F); line(M, K)
label c_O "(O)"

part a:
claim is_isosceles(I, N, F, apex: I)
claim is_isosceles(M, I, C, apex: M)
draw segment(I, N); segment(I, F); segment(M, C); segment(I, C)

part b:
claim concyclic(N, H, I, K)
draw circumcircle(N, H, I)

part c:
require eq(len(A, B) + len(A, C), 2*len(B, C))
D = intersect(line(F, I), c_O, other_than: F)
S = intersect(line(A, D), line(B, C))
claim is_parallelogram(S, I, K, M)
draw line(F, D); line(A, S); polygon(S, I, K, M)
