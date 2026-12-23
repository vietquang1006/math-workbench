# G87 = Đề tự luyện số 25 Câu 4
A, B, C = triangle()
require acute(A, B, C)
require lt(len(A, B), len(B, C))
require lt(len(B, C), len(C, A))
I = midpoint(A, B)
J = midpoint(A, C)
M = midpoint(B, C)
c_I = circle(I, A)
c_J = circle(J, A)
D = intersect(c_I, c_J, other_than: A)
draw polygon(A, B, C); c_I; c_J
label c_I "$(I;IA)$"
label c_J "$(J;JA)$"

part a:
claim is_parallelogram(A, I, M, J)
claim collinear(B, D, C)
draw polygon(A, I, M, J); segment(A, D)

part b:
K = intersect(tangent_at(A, c_I), line(M, J))
P = intersect(tangent_at(A, c_I), c_J, other_than: A)
Q = intersect(tangent_at(A, c_J), c_I, other_than: A)
E = mirror(A, D)
claim concyclic(A, D, M, K)
claim eq(angle(P, A, Q) + angle(P, E, Q), 180)
draw line(K, P); line(A, Q); line(M, K); segment(D, E); segment(P, E); segment(Q, E); circumcircle(A, D, M)

part c:
S = intersect(line(P, Q), line(B, C))
T = intersect(line(P, Q), line(A, D))
claim eq(len(T, P)*len(S, Q), len(T, Q)*len(S, P))
draw line(P, S); line(B, S); line(A, T)
