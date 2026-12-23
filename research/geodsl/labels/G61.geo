# G61 = Đề tự luyện số 3 Bài 4
A, B, C = triangle()
require acute(A, B, C)
require scalene(A, B, C)
require lt(len(A, B), len(A, C))
O = circumcenter(A, B, C)
c_O = circumcircle(A, B, C)
D = point_on(arc(c_O, A, C, minor: true))
require eq(len(A, B), 2*len(A, D))
E = intersect(bisector(B, A, D), segment(B, C))
c_1 = circumcircle(A, E, C)
F = intersect(c_1, line(A, D), other_than: A)
draw polygon(A, B, C); c_O; segment(A, D); segment(A, E); c_1; line(A, F)
label c_O "(O)"

part a:
claim on(F, ext_bisector(B, C, D))
draw segment(C, D); line(C, F)

part b:
M = midpoint(A, E)
K = intersect(line(C, D), c_1, other_than: C)
claim is_isosceles(E, F, K)
claim is_isosceles(A, K, M)
draw line(C, K); polygon(E, F, K); polygon(A, K, M)

part c:
G = intersect(line(F, M), line(A, B))
claim eq(len(M, F), 2*len(M, G))
draw line(F, G)
