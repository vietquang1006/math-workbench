# G77 = Đề tự luyện số 17 Câu 4
A, B, C = triangle()
require acute(A, B, C)
require scalene(A, B, C)
require lt(len(A, B), len(A, C))
D = foot(A, line(B, C))
E = foot(B, line(C, A))
F = foot(C, line(A, B))
H = orthocenter(A, B, C)
M = midpoint(B, C)
N = midpoint(E, F)
I = midpoint(A, H)
J = intersect(line(A, H), line(E, F))
S = intersect(line(B, C), line(E, F))
draw polygon(A, B, C); segment(A, D); segment(B, E); segment(C, F); line(E, S); line(B, S)

part a:
claim eq(len(S, B)*len(S, C), len(S, E)*len(S, F))
claim eq(len(S, E)*len(S, F), len(S, J)*len(S, N))

part b:
claim coincide(J, orthocenter(I, B, C))
draw segment(I, B); segment(I, C)

part c:
P = reflect(N, line(B, C))
claim eq(angle(B, I, P), angle(C, I, M))
draw segment(I, P); segment(I, M)
