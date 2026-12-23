A, B, C = triangle()
require lt(len(A, B), len(A, C))
require lt(len(A, C), len(B, C))
I = incenter(A, B, C)
c_I = incircle(A, B, C)
D = foot(I, line(B, C))
E = foot(I, line(C, A))
F = foot(I, line(A, B))
P = foot(C, line(B, I))
draw polygon(A, B, C); c_I; line(B, P); segment(C, P)
label c_I "(I)"

part a:
claim eq(2*angle(P, I, C) + angle(B, A, C), 180)
claim collinear(P, E, F)
draw line(E, F)

part b:
L = intersect(ray(D, I), line(E, F))
K = intersect(ray(D, I), line(P, C))
M = midpoint(B, C)
N = midpoint(I, K)
claim perpendicular(line(M, N), line(E, F))
claim eq(len(D, I)/len(D, N) + len(N, L)/len(N, I), 1)
draw line(D, K); segment(M, N)
