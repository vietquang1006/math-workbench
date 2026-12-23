# G80 = Đề tự luyện số 20 Câu 4
A = free_point()
B = free_point()
O = midpoint(A, B)
c_O = circle(O, A)
C = point_on(c_O)
# the chord CD meets the diameter AB at I
I = point_on(segment(A, B))
D = intersect(line(C, I), c_O, other_than: C)
require not(collinear(C, D, O))
require not(perpendicular(line(C, D), line(A, B)))
H = foot(I, line(A, C))
K = foot(I, line(A, D))
draw c_O; segment(A, B); segment(C, D); segment(A, C); segment(A, D); segment(I, H); segment(I, K)
mark right_angle(I, H, A); right_angle(I, K, A)
label c_O "(O)"

part a:
claim similar(I, H, K, B, C, D)
draw segment(H, K); segment(B, C); segment(B, D)

part b:
claim gt(area(A, C, D), 4*area(H, I, K))

part c:
T = intersect(tangent_at(A, c_O), line(C, D))
E = intersect(line(B, C), ray(T, O))
F = intersect(line(B, D), ray(T, O))
P = intersect(line(A, F), c_O, other_than: A)
Q = intersect(line(A, E), c_O, other_than: A)
claim is_rectangle(C, D, P, Q)
draw segment(A, T); line(T, D); line(T, O); line(B, E); line(B, F); line(A, F); line(A, E); polygon(C, D, P, Q)
