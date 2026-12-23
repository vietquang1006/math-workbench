A, B, C = triangle()
O = circumcenter(A, B, C)
c_O = circumcircle(A, B, C)
c_2 = tangent_circle(line(A, B), line(B, C), c_O, internal: c_O, inside_angle: (A, B, C))
O' = center(c_2)
N = foot(O', line(A, B))
E = foot(O', line(B, C))
M = intersect(ray(O, O'), c_O)
S = intersect(line(M, N), c_O, other_than: M)
T = intersect(line(M, E), c_O, other_than: M)
draw polygon(A, B, C); c_O; c_2; line(M, S); line(M, T)
label c_O "(O)"
label c_2 "(O')"

part a:
claim parallel(line(S, T), line(N, E))
draw segment(N, E)

part b:
P = intersect(line(S, T), line(A, B))
Q = intersect(line(S, T), line(B, C))
claim eq(len(B, P)^2, len(B, Q)^2)
claim eq(len(B, Q)^2, len(T, Q)*len(P, S))
draw line(S, T)

part c:
I = incenter(A, B, C)
claim is_rhombus(I, P, B, Q)
draw polygon(I, P, B, Q)
