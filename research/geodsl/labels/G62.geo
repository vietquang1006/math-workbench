A, B, C = triangle()
require acute(A, B, C)
D = foot(A, line(B, C))
E = foot(B, line(C, A))
F = foot(C, line(A, B))
H = orthocenter(A, B, C)
w1 = circle_tangent_at(A, line(A, C), D)
K = intersect(w1, line(A, B), other_than: A)
w2 = circle_tangent_at(A, line(A, B), D)
L = intersect(w2, line(A, C), other_than: A)
draw polygon(A, B, C); segment(A, D); segment(B, E); segment(C, F); w1; w2
label w1 "$\omega$"
label w2 "$\omega'$"

part a:
claim perpendicular(line(D, K), line(D, F))
claim perpendicular(line(D, L), line(D, E))
draw segment(D, K); segment(D, F); segment(D, L); segment(D, E)

part b:
N = midpoint(L, K)
claim perpendicular(line(A, N), line(E, F))
draw segment(L, K); line(A, N); segment(E, F)

part c:
P = mirror(A, center(w1))
Q = mirror(A, center(w2))
M = midpoint(P, Q)
claim concyclic(K, D, M, L)
draw segment(A, P); segment(A, Q); segment(P, Q)
