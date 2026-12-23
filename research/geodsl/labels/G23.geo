A, B, C, D = cyclic_quad()
require lt(angle(D, C, B), angle(A, D, C))
require lt(angle(A, D, C), 90)
P = intersect(perpendicular(A, line(A, D)), perpendicular(B, line(B, C)))
require inside(P, polygon(A, B, C, D))
Q = parallelogram_vertex(A, P, B)
K = foot(Q, line(A, B))
draw circumcircle(A, B, C); polygon(A, B, C, D); polygon(P, A, Q, B); segment(Q, K)
mark right_angle(P, A, D); right_angle(P, B, C)

part a:
claim eq(angle(K, Q, B), angle(B, C, D))

part b:
H = foot(P, line(C, D))
claim eq(len(H, D)/len(H, C), len(K, B)/len(K, A))
draw segment(P, H)

part c:
R = intersect(parallel(D, line(A, H)), parallel(C, line(B, H)))
L = intersect(line(R, H), line(A, B))
claim concyclic(D, C, K, L)
draw segment(D, R); segment(C, R); segment(A, H); segment(B, H); line(R, L); circumcircle(D, C, K)
