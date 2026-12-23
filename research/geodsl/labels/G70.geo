# G70 = Đề tự luyện số 11 Câu 6
A, B, C = triangle()
require acute(A, B, C)
require eq(angle(B, A, C), 45)
O = circumcenter(A, B, C)
c_O = circumcircle(A, B, C)
D = foot(A, line(B, C))
E = foot(B, line(C, A))
F = foot(C, line(A, B))
H = orthocenter(A, B, C)
K = intersect(perpendicular(O, line(A, O)), line(A, B))
L = intersect(perpendicular(O, line(A, O)), line(A, C))
draw polygon(A, B, C); c_O; segment(A, D); segment(B, E); segment(C, F); segment(A, O); line(K, L)
label c_O "(O)"

part a:
claim parallel(line(E, F), line(K, L))
draw segment(E, F)

part b:
claim eq(len(O, K) + len(K, H), len(O, L) + len(L, H))
draw segment(K, H); segment(L, H)
