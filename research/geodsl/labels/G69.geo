# G69 = Đề tự luyện số 10 Câu 3
# BC fixed and A on the major arc BC (part c moves A)
O = free_point()
B = free_point()
c_O = circle(O, B)
C = point_on(c_O)
A = point_on(arc(c_O, B, C, major: true))
require acute(A, B, C)
D = foot(A, line(B, C))
K = mirror(A, O)
E = foot(B, line(A, K))
F = foot(C, line(A, K))
draw c_O; polygon(A, B, C); segment(A, D); line(A, K); segment(B, E); segment(C, F)
mark right_angle(A, D, C); right_angle(B, E, A); right_angle(C, F, A)
label c_O "(O)"
view base: (B, C)

part a:
claim concyclic(A, B, D, E)
claim concyclic(A, C, F, D)
draw segment(D, E); segment(D, F)

part b:
claim similar(A, B, C, D, E, F)
claim perpendicular(line(D, F), line(A, B))
draw segment(E, F)

part c:
claim fixed_point(circumcenter(D, E, F)) over A
draw circumcircle(D, E, F)
