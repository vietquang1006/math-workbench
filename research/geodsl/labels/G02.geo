A, B, C = triangle()
require acute(A, B, C)
require lt(len(A, B), len(A, C))
O = circumcenter(A, B, C)
c_O = circumcircle(A, B, C)
I = incenter(A, B, C)
M = intersect(ray(A, I), c_O, other_than: A)
d = perpendicular(I, line(A, I))
S = intersect(d, line(B, C))
E = intersect(d, line(A, B))
F = intersect(d, line(A, C))
K = intersect(line(S, M), c_O, other_than: M)
draw polygon(A, B, C); c_O; segment(A, M); line(E, F); line(S, K)
label c_O "(O)"

part a:
claim perpendicular(line(O, M), line(B, C))
claim on(midpoint(B, C), line(O, M))
draw segment(O, M)

part b:
claim eq(len(M, B), len(M, I))
draw segment(M, B); segment(B, I)

part c:
claim eq(len(S, I)^2, len(S, B)*len(S, C))
claim perpendicular(line(S, M), line(I, K))
draw segment(I, K)

part d:
H = intersect(line(I, K), line(B, C))
P = intersect(ray(M, H), c_O, other_than: M)
claim concyclic(A, P, E, F)
draw line(I, H); segment(M, P); circumcircle(A, E, F)
