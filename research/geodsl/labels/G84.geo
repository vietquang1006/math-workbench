# G84 = Đề tự luyện số 23 Câu 3
O = free_point()
B = free_point()
c_O = circle(O, B)
C = point_on(c_O)
# BC < 2R: BC is not a diameter
require not(collinear(B, C, O))
A = point_on(c_O)
require acute(A, B, C)
H = orthocenter(A, B, C)
draw c_O; polygon(A, B, C)
label c_O "(O)"

part a:
M = intersect(ext_bisector(B, H, C), line(A, B))
N = intersect(ext_bisector(B, H, C), line(A, C))
claim is_isosceles(A, M, N)
draw segment(B, H); segment(C, H); line(M, N)

part b:
E = foot(B, line(C, A))
F = foot(C, line(A, B))
S = intersect(line(A, H), c_O, other_than: A)
X = intersect(line(S, E), c_O, other_than: S)
claim collinear(B, X, midpoint(E, F))
draw segment(B, E); segment(C, F); segment(A, S); line(S, X); segment(E, F); line(B, X)

part c:
K = intersect(circumcircle(A, M, N), bisector(B, A, C), other_than: A)
claim on_fixed_circle(K) over A
draw circumcircle(A, M, N); segment(A, K)
