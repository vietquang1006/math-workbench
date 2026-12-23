A, B, C = triangle()
require acute(A, B, C)
require scalene(A, B, C)
O = circumcenter(A, B, C)
c_O = circumcircle(A, B, C)
I = incenter(A, B, C)
c_I = incircle(A, B, C)
H = orthocenter(A, B, C)
D = foot(I, line(B, C))
E = foot(I, line(C, A))
F = foot(I, line(A, B))
P = intersect(line(B, I), line(E, F))
Q = intersect(line(C, I), line(E, F))
K = intersect(line(C, P), line(B, Q))
M = intersect(line(A, I), c_O, other_than: A)
N = intersect(circumcircle(A, E, F), c_O, other_than: A)
draw polygon(A, B, C); c_O; c_I; line(E, F); line(B, P); line(C, Q); line(C, K); line(B, K); segment(A, M); circumcircle(A, E, F)
label c_O "(O)"
label c_I "(I)"

part a:
claim collinear(N, D, M)
X = intersect(line(A, O), line(N, I))
claim on(X, c_O)
draw line(N, M); line(A, X); line(N, X)

part b:
L = intersect(circumcircle(N, O, M), line(N, I), other_than: N)
claim perpendicular(line(O, L), line(E, F))
draw circumcircle(N, O, M); segment(O, L)

part c:
J = intersect(circumcircle(N, K, O), line(H, K), other_than: K)
claim collinear(O, I, J)
draw circumcircle(N, K, O); line(H, K); line(O, J)
