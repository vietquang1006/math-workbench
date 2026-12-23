A, B, C = triangle()
require acute(A, B, C)
require lt(len(A, B), len(A, C))
O = circumcenter(A, B, C)
c_O = circumcircle(A, B, C)
I = incenter(A, B, C)
M = intersect(line(A, I), line(B, C))
K = intersect(line(A, I), c_O, other_than: A)
P = arc_midpoint(c_O, B, C, contains: A)
D = foot(I, line(B, C))
G = intersect(line(A, D), c_O, other_than: A)
H = intersect(line(P, G), line(I, D))
draw polygon(A, B, C); c_O; segment(A, K); segment(A, G); line(P, G); line(I, H)
label c_O "(O)"

part a:
claim eq(len(K, B), len(K, C))
claim eq(len(K, C), len(K, I))
claim concyclic(I, B, H, C)
draw circumcircle(I, B, C)

part b:
w = circumcircle(I, B, C)
N = intersect(line(P, H), w, other_than: H)
Q = intersect(line(A, I), w, other_than: I)
U = midpoint(B, C)
claim eq(angle(N, U, B), angle(B, U, H))
claim collinear(N, Q, U)
draw segment(U, N); segment(U, H); line(N, U)
