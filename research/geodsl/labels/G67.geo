# G67 = Đề tự luyện số 8 Câu 3
O = free_point()
c_O = circle_r(O, 2)
A = free_point()
require gt(len(O, A), 2*radius(c_O))
B, C = tangent_points(A, c_O)
D = intersect(parallel(C, line(A, B)), c_O, other_than: C)
E = intersect(line(A, D), c_O, other_than: D)
G = intersect(line(A, D), line(B, C))
M = intersect(perpendicular(G, line(O, G)), line(A, B))
N = intersect(perpendicular(G, line(O, G)), line(A, C))
draw c_O; line(A, B); line(A, C); segment(C, D); segment(A, D); segment(B, C); segment(O, G); line(M, N)
label c_O "(O)"

part a:
claim is_isosceles(O, M, N)
draw segment(O, M); segment(O, N)

part b:
I = midpoint(D, E)
K = intersect(line(O, A), line(B, C))
claim eq(len(I, E)^2, len(I, A)*len(I, G))
draw segment(O, A); segment(O, I)

part c:
H = intersect(ray(B, E), line(A, C))
claim collinear(C, E, midpoint(H, G))
draw segment(B, H); line(C, E); segment(H, G)
