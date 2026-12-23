A, B, C = triangle()
require acute(A, B, C)
require lt(len(A, B), len(A, C))
O = circumcenter(A, B, C)
c_O = circumcircle(A, B, C)
F = intersect(perp_bisector(B, C), c_O, opposite_to: A, wrt: line(B, C))
E = intersect(perp_bisector(B, C), c_O, other_than: F)
D = intersect(line(B, C), line(A, F))
draw polygon(A, B, C); c_O; segment(E, F); segment(A, F)
label c_O "(O)"

part a:
claim eq(len(F, B)^2, len(F, D)*len(F, A))
draw segment(F, B)

part b:
I = intersect(circle(F, B), segment(A, F))
H = intersect(line(E, I), c_O, other_than: E)
T = intersect(line(F, H), line(B, C))
claim eq(angle(F, B, H), angle(F, T, B))
draw circle(F, B); line(E, H); line(F, T); segment(B, H)

part c:
claim concyclic(A, D, H, T)
draw circumcircle(A, D, H)
