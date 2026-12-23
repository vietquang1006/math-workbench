# G86 = Đề tự luyện số 24 Câu 3
A, B, C = triangle()
I = incenter(A, B, C)
c_I = incircle(A, B, C)
D = foot(I, line(B, C))
E = foot(I, line(C, A))
F = foot(I, line(A, B))
M = foot(D, line(E, F))
P = intersect(parallel(M, line(A, B)), line(D, F))
Q = intersect(parallel(M, line(A, C)), line(D, E))
draw polygon(A, B, C); c_I; polygon(D, E, F); segment(D, M); line(M, P); line(M, Q)
label c_I "(I)"

part a:
claim concyclic(D, E, M, P)

part b:
K = intersect(line(A, D), line(P, Q))
claim eq(len(K, P), len(K, Q))
draw segment(A, D); segment(P, Q)

part c:
H = intersect(line(E, P), line(F, Q))
N = intersect(line(A, M), line(B, C))
L = intersect(line(I, N), line(H, D))
claim perpendicular(line(K, L), line(B, C))
draw line(E, H); line(F, H); line(A, N); line(I, N); line(H, D); line(K, L)
