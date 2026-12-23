# G59 - De tu luyen so 1, Cau 4 (test set)
# Cho tam giác ABC nhọn thỏa mãn AB < AC.
A, B, C = triangle()
require acute(A, B, C)
require lt(len(A, B), len(A, C))
# Đường tròn (I) nội tiếp tiếp xúc với BC, CA, AB lần lượt tại D, E, F.
I = incenter(A, B, C)
c_I = incircle(A, B, C)
D = foot(I, line(B, C))
E = foot(I, line(C, A))
F = foot(I, line(A, B))
# M = AI ∩ DF, N = AI ∩ DE.
M = intersect(line(A, I), line(D, F))
N = intersect(line(A, I), line(D, E))
draw c_I; line(A, I); segment(D, F); segment(D, E); segment(E, F)
label c_I "(I)"

part a:
claim perpendicular(line(C, M), line(A, I))
draw segment(C, M)
mark right_angle(C, M, I)

part b:
K = midpoint(B, C)
claim is_isosceles(K, M, N, apex: K)
draw segment(K, M); segment(K, N)
mark equal((K, M), (K, N), ticks: 1)

part c:
c_K = circle(K, M)
S = intersect(tangent_at(M, c_K), tangent_at(N, c_K))
claim parallel(line(A, S), line(I, D))
draw c_K; segment(M, S); segment(N, S); line(A, S); segment(I, D)
style dashed c_K
label c_K "(K)"
