# G74 = Đề tự luyện số 14 Câu 4
A = free_point()
B = free_point()
O = midpoint(A, B)
c_O = circle(O, A)
M = free_point()
require inside(M, c_O)
N = intersect(bisector(A, M, B), c_O, on: bisector(A, M, B))
P = intersect(ext_bisector(A, M, B), line(N, A))
Q = intersect(ext_bisector(A, M, B), line(N, B))
S = intersect(line(M, B), circle_diam(P, N), other_than: M)
R = intersect(line(M, A), circle_diam(N, Q), other_than: M)
C = intersect(parallel(R, line(P, Q)), line(N, A))
D = intersect(parallel(S, line(P, Q)), line(N, B))
draw c_O; segment(A, B); segment(M, A); segment(M, B); segment(M, N); line(P, Q); line(N, P); line(N, Q); circle_diam(P, N); circle_diam(N, Q); line(M, S); line(M, R); segment(R, C); segment(S, D)
label c_O "(O)"

part a:
claim eq(angle(B, N, S), angle(C, N, R))
draw segment(N, S); segment(N, R)

part b:
claim parallel(line(A, B), line(C, D))
draw segment(C, D)

part c:
I = intersect(line(D, C), line(R, S))
claim collinear(N, O, I)
draw line(R, S); line(D, I); line(N, I)
