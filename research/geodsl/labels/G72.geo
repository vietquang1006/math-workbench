# G72 = Đề tự luyện số 12 Câu 4
O = free_point()
B = free_point()
c_O = circle(O, B)
C = point_on(c_O)
# BC does not pass through O
require not(collinear(B, C, O))
A = point_on(c_O)
require acute(A, B, C)
D = foot(A, line(B, C))
E = foot(B, line(C, A))
F = foot(C, line(A, B))
H = orthocenter(A, B, C)
P = intersect(perpendicular(O, bisector(B, A, C)), line(A, B))
Q = intersect(perpendicular(O, bisector(B, A, C)), line(A, C))
J = intersect(bisector(B, A, C), line(B, C))
K = intersect(line(A, J), c_O, other_than: A)
draw c_O; polygon(A, B, C); segment(A, D); segment(B, E); segment(C, F); line(P, Q); segment(A, K)
label c_O "(O)"

part a:
claim is_rhombus(A, P, K, Q)
draw polygon(A, P, K, Q)

part b:
M = midpoint(B, C)
N = intersect(line(A, K), line(E, F))
G = intersect(perpendicular(N, line(E, F)), perpendicular(J, line(B, C)))
claim collinear(A, G, M)
draw segment(E, F); line(N, G); line(J, G); segment(A, M)

part c:
optimize max len(D, E) + len(D, F) + len(E, F) over A
# choice: the value is asked in terms of R, so it is given as a ratio to R
find (len(D, E) + len(D, F) + len(E, F))/radius(c_O)
draw polygon(D, E, F)
