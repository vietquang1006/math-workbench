A, B, C = triangle()
require acute(A, B, C)
require lt(len(A, B), len(A, C))
O = circumcenter(A, B, C)
c_O = circumcircle(A, B, C)
I = incenter(A, B, C)
Q = intersect(perpendicular(I, line(A, I)), line(B, C))
P = intersect(line(A, I), c_O, other_than: A)
H = intersect(line(Q, P), c_O, other_than: P)
M = midpoint(B, C)
D = foot(I, line(B, C))
E = mirror(D, M)
K = mirror(I, O)
draw polygon(A, B, C); c_O; segment(A, P); line(Q, I); line(B, Q); line(Q, H); segment(I, D)
label c_O "(O)"

part a:
claim eq(len(Q, I)^2, len(Q, B)*len(Q, C))

part b:
claim perpendicular(line(I, H), line(P, Q))
claim perpendicular(line(K, E), line(B, C))
draw segment(I, H); segment(I, K); segment(K, E)

part c:
claim concyclic(A, Q, P, E)
claim parallel(line(I, M), line(A, E))
draw segment(A, E); segment(I, M); circumcircle(A, Q, P)
