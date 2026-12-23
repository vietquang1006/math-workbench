A, B, C, D = rhombus()
require lt(angle(B, A, D), 90)
M = point_on(segment(A, D))
Q = intersect(line(C, M), line(A, B))
draw polygon(A, B, C, D); line(C, Q); line(A, Q)

part a:
claim similar(B, C, Q, D, M, C)

part b:
N = point_on(segment(A, B))
R = intersect(line(C, N), line(A, D))
claim eq(len(B, N)/len(B, Q), len(D, M)/len(D, R))
draw line(C, R); line(A, R)

part c:
O = intersect(perpendicular(B, line(A, B)), perpendicular(D, line(A, D)))
c_O = circle(O, B)
T1 = tangent_point(R, c_O, other_than: D)
T2 = tangent_point(Q, c_O, other_than: B)
P = intersect(line(R, T1), line(Q, T2))
S = intersect(line(A, P), line(Q, R))
claim collinear(C, S, midpoint(M, N))
draw c_O; line(R, P); line(Q, P); line(A, P); segment(Q, R); line(C, S); segment(M, N)
label c_O "(O)"
