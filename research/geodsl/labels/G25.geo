A, B, C = triangle()
require acute(A, B, C)
require gt(len(B, C), len(B, A))
I = incenter(A, B, C)
c_I = incircle(A, B, C)
M = foot(I, line(A, B))
N = foot(I, line(B, C))
E = foot(I, line(C, A))
K = intersect(ray(B, I), segment(N, E))
draw polygon(A, B, C); c_I; segment(N, E); segment(B, K)
label c_I "(I)"

part a:
claim eq(angle(B, I, A), angle(B, N, E))
claim perpendicular(line(A, K), line(K, B))
draw segment(A, K); segment(A, I)

part b:
T = intersect(ray(B, I), segment(A, C))
claim eq(len(K, T)*len(B, N), len(K, B)*len(E, T))

part c:
d = perpendicular(A, line(A, I))
F = intersect(ray(N, E), d)
D = intersect(ray(N, M), d)
H = intersect(line(A, I), line(M, E))
O = intersect(line(H, F), line(D, I))
claim concyclic(A, O, I, F)
draw line(D, F); segment(N, F); segment(N, D); segment(M, E); line(H, F); line(D, I); circumcircle(A, I, F)
