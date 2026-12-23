A, B, C = right_triangle()
require lt(len(A, B), len(A, C))
D = intersect(bisector(B, A, C), line(B, C))
E = foot(D, line(A, B))
F = foot(D, line(A, C))
I = intersect(line(D, E), line(B, F))
K = intersect(line(C, E), line(D, F))
draw polygon(A, B, C); segment(A, D); segment(D, E); segment(D, F); segment(B, F); segment(C, E)

part a:
claim eq(len(I, E)/len(I, D), len(E, B)/len(E, A))

part b:
claim parallel(line(I, K), line(B, C))
draw segment(I, K)

part c:
claim perpendicular(line(A, K), line(B, F))
draw line(A, K)
