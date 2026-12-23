# V55 = Bài toán 29.3 (Thanh Hóa)
A, B, C = triangle()
require acute(A, B, C)
require lt(len(A, B), len(A, C))
O = circumcenter(A, B, C)
c_O = circumcircle(A, B, C)
I = incenter(A, B, C)
E = intersect(perpendicular(I, line(A, I)), line(A, B))
F = intersect(perpendicular(I, line(A, I)), line(A, C))
c_1 = circumcircle(A, E, F)
G = intersect(c_1, c_O, other_than: A)
H = intersect(c_1, line(A, I), other_than: A)
draw c_O; c_1; line(A, H); line(E, F)
label c_O "(O)"

part a:
c_O1 = tangent_circle(line(A, B), line(A, C), c_O, internal: c_O, inside_angle: (B, A, C))
O1 = center(c_O1)
T = intersect(ray(O, O1), c_O)
claim concyclic(G, T, H, I)
draw c_O1; circumcircle(G, H, I)
label c_O1 "$(O_1)$"

part b:
J = intersect(tangent_at(G, c_O), line(B, C))
K = intersect(line(A, J), c_O, other_than: A)
D = foot(I, line(B, C))
claim tangent(circumcircle(D, J, K), circumcircle(G, H, I))
draw circumcircle(D, J, K); circumcircle(G, H, I); line(A, J); segment(G, J); segment(I, D)
mark right_angle(I, D, C)
