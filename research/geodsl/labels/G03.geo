O = free_point()
A = free_point()
c_O = circle(O, A)
B = point_on(c_O)
require not(collinear(A, B, O))
M = intersect(tangent_at(A, c_O), tangent_at(B, c_O))
# ray Mx between rays MA and MO: it goes through a point X of segment AO
X = point_on(segment(A, O))
hide X
C = intersect(ray(M, X), c_O, near: M)
D = intersect(ray(M, X), c_O, far: M)
E = midpoint(C, D)
draw c_O; segment(M, A); segment(M, B); segment(M, D); segment(A, B)
label c_O "(O)"

part a:
claim concyclic(M, A, E, O, B)
claim eq(angle(A, E, M), angle(M, E, B))
draw circumcircle(M, A, O); segment(E, A); segment(E, B); segment(O, E)

part b:
H = intersect(line(A, B), line(M, O))
F = intersect(line(C, H), c_O, other_than: C)
claim eq(len(M, C)*len(M, D), len(M, H)*len(M, O))
claim parallel(line(D, F), line(A, B))
draw segment(M, O); segment(C, F); segment(D, F)

part c:
P = intersect(line(D, F), ray(M, A))
Q = intersect(line(D, F), ray(M, B))
I = intersect(line(E, P), line(A, D))
J = intersect(line(E, Q), line(B, D))
K = midpoint(I, J)
claim collinear(H, K, D)
draw line(P, Q); line(E, P); line(E, Q); segment(A, D); segment(B, D); segment(I, J); segment(H, D)
