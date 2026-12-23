# G53 = Vĩnh Long Câu 4
O = free_point()
A = free_point()
c_O = circle(O, A)
B = point_on(c_O)
# AB is not a diameter
require not(collinear(A, B, O))
M = point_on(segment(A, B))
# chord CD perpendicular to AB at M; C on the minor arc AB (other side of AB from O)
C = intersect(perpendicular(M, line(A, B)), c_O, opposite_to: O, wrt: line(A, B))
D = intersect(perpendicular(M, line(A, B)), c_O, other_than: C)
# CD is not a diameter
require not(collinear(C, D, O))
H = foot(A, line(B, C))
E = intersect(line(A, H), line(D, C))
F = reflect(C, line(A, B))
K = intersect(ray(A, F), line(B, D))
N = intersect(line(B, F), line(A, D))
draw c_O; segment(A, B); line(C, E); line(B, H); line(A, E); segment(A, K); segment(B, D); line(B, N); segment(A, D)
mark right_angle(A, M, C); right_angle(A, H, C)
label c_O "(O)"

part a:
claim similar(A, F, M, D, F, K)
claim perpendicular(line(B, N), line(A, D))
draw segment(F, M); segment(D, F)

part b:
claim collinear(H, M, K)
draw line(H, K)
