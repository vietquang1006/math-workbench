# G76 = Đề tự luyện số 16 Câu 4
A, B, C = right_triangle()
D = foot(A, line(B, C))
I = midpoint(A, D)
E = reflect(D, line(I, C))
F = reflect(D, line(I, B))
K = intersect(line(B, F), line(C, E))
L = intersect(line(A, K), line(B, C))
H = foot(K, line(B, C))
M = midpoint(H, K)
draw polygon(A, B, C); segment(A, D); segment(I, C); segment(I, B); line(B, K); line(C, K); line(A, L); segment(K, H)
mark right_angle(B, A, C); right_angle(A, D, C); right_angle(K, H, C)

part a:
claim eq(len(B, D), len(C, L))

part b:
claim eq(4*area(A, B, C), 3*area(K, B, C))

part c:
P = foot(D, line(A, B))
Q = foot(D, line(A, C))
claim perpendicular(line(P, Q), line(D, M))
draw segment(D, P); segment(D, Q); segment(P, Q); segment(D, M)
