A, B, C = triangle()
require acute(A, B, C)
require lt(len(A, B), len(A, C))
I = incenter(A, B, C)
c_I = incircle(A, B, C)
D = foot(I, line(B, C))
E = foot(I, line(C, A))
F = foot(I, line(A, B))
M = foot(E, line(D, F))
N = foot(F, line(D, E))
I' = reflect(I, line(E, F))
draw polygon(A, B, C); c_I; polygon(D, E, F); segment(E, M); segment(F, N)
label c_I "(I)"

part a:
claim parallel(line(M, N), line(B, C))
claim coincide(I', orthocenter(A, E, F))
draw segment(M, N); segment(I, I')

part b:
claim eq(angle(D, F, I'), angle(M, E, C))
claim perpendicular(line(I', M), line(M, C))
draw segment(I', M); segment(M, C)

part c:
S = intersect(line(I', C), line(D, E))
T = intersect(line(I, D), line(M, C))
claim concyclic(I', M, N, S, T)
draw line(I', C); segment(I, T); circumcircle(M, N, S)
