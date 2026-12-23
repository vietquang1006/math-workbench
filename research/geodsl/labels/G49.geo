# G49 = Đồng Nai Bài 4
A, B, C = triangle()
require acute(A, B, C)
require lt(len(A, B), len(A, C))
O = circumcenter(A, B, C)
c_O = circumcircle(A, B, C)
D = foot(A, line(B, C))
E = foot(D, line(A, B))
F = foot(D, line(A, C))
draw polygon(A, B, C); c_O; segment(A, D); segment(D, E); segment(D, F)
mark right_angle(A, D, C); right_angle(D, E, A); right_angle(D, F, A)
label c_O "(O)"

part a:
claim concyclic(B, C, F, E)
draw segment(E, F)

part b:
G = mirror(A, O)
I = midpoint(G, D)
claim eq(len(I, E), len(I, F))
draw segment(A, G); segment(G, D); segment(I, E); segment(I, F)

part c:
R = intersect(line(A, D), c_O, other_than: A)
P, Q = intersections(line(E, F), c_O)
claim coincide(D, incenter(P, Q, R))
draw segment(D, R); line(P, Q); polygon(P, Q, R)
