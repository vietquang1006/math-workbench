O = free_point()
A = free_point()
c_O = circle(O, A)
B = point_on(c_O)
require not(collinear(A, B, O))
C = point_on(arc(c_O, A, B, major: true))
require acute(A, B, C)
require lt(len(C, A), len(C, B))
D = foot(C, line(A, B))
I = mirror(C, O)
E = foot(B, line(C, I))
draw c_O; polygon(A, B, C); segment(C, D); segment(C, I); segment(B, E)
label c_O "(O)"

part a:
claim concyclic(B, C, D, E)

part b:
claim eq(len(C, D)*len(C, I), len(C, A)*len(C, B))
claim parallel(line(D, E), line(A, I))
draw segment(D, E); segment(A, I)

part c:
F = foot(A, line(C, I))
claim fixed_point(circumcenter(D, E, F)) over C
draw circumcircle(D, E, F); segment(A, F)
