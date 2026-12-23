# G68 = Đề tự luyện số 9 Bài 4
O = free_point()
B = free_point()
c_O = circle(O, B)
C = point_on(c_O)
# BC does not pass through O
require not(collinear(B, C, O))
A = point_on(c_O)
require acute(A, B, C)
require ne(len(A, B), len(A, C))
D = foot(A, line(B, C))
E = foot(B, line(C, A))
F = foot(C, line(A, B))
H = orthocenter(A, B, C)
# F lies between P and E
P = intersect(line(E, F), c_O, on: ray(E, F))
Q = intersect(line(E, F), c_O, other_than: P)
M = midpoint(B, C)
draw c_O; polygon(A, B, C); segment(A, D); segment(B, E); segment(C, F); line(P, Q)
label c_O "(O)"

part a:
claim eq(len(A, P)^2, len(A, Q)^2)
claim eq(len(A, Q)^2, len(A, H)*len(A, D))
draw segment(A, P); segment(A, Q)

part b:
w = circumcircle(P, Q, M)
claim concyclic(P, Q, M, D)
draw w
label w "$(\omega)$"

part c:
I = center(w)
claim on_fixed_circle(I) over A
