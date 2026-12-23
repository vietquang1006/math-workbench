# G38 = Gia Lai Câu 4
A, B, C = triangle()
require acute(A, B, C)
require lt(len(A, B), len(A, C))
O = circumcenter(A, B, C)
c_O = circumcircle(A, B, C)
D = foot(A, line(B, C))
E = foot(B, line(C, A))
F = foot(C, line(A, B))
H = orthocenter(A, B, C)
N = mirror(A, O)
I = midpoint(A, H)
M = midpoint(B, C)
draw polygon(A, B, C); c_O; segment(A, D); segment(B, E); segment(C, F); segment(A, N)
label c_O "(O)"

part a:
claim is_parallelogram(B, H, C, N)
claim eq(angle(E, F, D), angle(E, M, C))
draw polygon(B, H, C, N); segment(E, F); segment(F, D); segment(E, M)

part b:
G = intersect(line(A, M), line(O, H))
claim perpendicular(line(I, M), line(E, F))
claim coincide(G, centroid(A, B, C))
draw segment(A, M); segment(O, H); segment(I, M)

part c:
c_I = circumcircle(A, E, F)
K = intersect(c_I, c_O, other_than: A)
T = intersect(tangent_at(A, c_I), tangent_at(K, c_I))
claim concurrent(line(T, M), line(A, H), line(E, F))
draw c_I; segment(T, A); segment(T, K); line(T, M); line(E, F)
label c_I "(I)"
