# G64 = Đề tự luyện số 6 Câu 3
O = free_point()
X = free_point()
hide X
c_O = circle(O, X)
P = free_point()
require inside(P, c_O)
A = point_on(c_O)
B = intersect(line(A, P), c_O, other_than: A)
C = point_on(c_O)
D = intersect(line(C, P), c_O, other_than: C)
d = line_through(P)
M = intersect(d, segment(A, C))
N = intersect(d, segment(B, D))
draw c_O; segment(A, B); segment(C, D); segment(A, C); segment(B, D); line(M, N)
label c_O "(O)"

part a:
require perpendicular(d, line(O, P))
claim coincide(P, midpoint(M, N))
draw segment(O, P)

part b:
# M lies between E and P
E = intersect(d, c_O, on: ray(P, M))
F = intersect(d, c_O, other_than: E)
claim eq(1/len(P, E) + 1/len(P, N), 1/len(P, F) + 1/len(P, M))
draw line(E, F)
