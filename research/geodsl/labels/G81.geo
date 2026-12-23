# G81 = Đề tự luyện số 21 Câu 4
A, B, C = triangle()
require acute(A, B, C)
O = circumcenter(A, B, C)
c_O = circumcircle(A, B, C)
D = foot(A, line(B, C))
E = foot(B, line(C, A))
F = foot(C, line(A, B))
H = orthocenter(A, B, C)
draw polygon(A, B, C); c_O; segment(A, D); segment(B, E); segment(C, F)
label c_O "(O)"

part a:
claim eq(angle(E, D, A), angle(A, D, F))
draw segment(D, E); segment(D, F)

part b:
claim eq(len(H, D)/len(A, D) + len(H, E)/len(B, E) + len(H, F)/len(C, F), 1)

part c:
M = intersect(ray(E, F), c_O, on: ray(E, F))
P = circumcenter(B, M, F)
Q = circumcenter(C, M, E)
claim perpendicular(line(A, M), line(P, Q))
draw segment(E, M); circumcircle(B, M, F); circumcircle(C, M, E); segment(A, M); segment(P, Q)
