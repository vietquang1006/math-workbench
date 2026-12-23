# G75 = Đề tự luyện số 15 Câu 3
A, B, C = triangle()
require acute(A, B, C)
require scalene(A, B, C)
O = circumcenter(A, B, C)
c_O = circumcircle(A, B, C)
D = foot(A, line(B, C))
E = foot(B, line(C, A))
F = foot(C, line(A, B))
H = orthocenter(A, B, C)
M = midpoint(B, C)
K = intersect(bisector(B, A, C), c_O, other_than: A)
G = intersect(parallel(H, line(A, K)), segment(B, C))
N = intersect(circumcircle(A, E, F), c_O, other_than: A)
draw polygon(A, B, C); c_O; segment(A, D); segment(B, E); segment(C, F); segment(A, K); segment(H, G); circumcircle(A, E, F)
label c_O "(O)"

part a:
P = intersect(line(D, E), line(C, N))
claim is_isosceles(D, F, P)
draw line(D, P); line(C, P); polygon(D, F, P)

part b:
claim collinear(N, G, K)
draw line(N, K)
