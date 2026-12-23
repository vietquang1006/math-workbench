# G78 = Đề tự luyện số 18 Câu 4
A, B, C = triangle()
require acute(A, B, C)
require lt(len(A, B), len(A, C))
O = circumcenter(A, B, C)
c_O = circumcircle(A, B, C)
D = intersect(parallel(A, line(B, C)), c_O, other_than: A)
M = midpoint(B, C)
S = intersect(line(D, M), c_O, other_than: D)
draw polygon(A, B, C); c_O; segment(A, D); line(D, S)
label c_O "(O)"

part a:
claim similar(A, C, S, B, M, S)
draw segment(A, S); segment(C, S); segment(B, S)

part b:
J = midpoint(A, S)
T = intersect(line(B, J), c_O, other_than: B)
claim parallel(line(C, T), line(A, S))
draw line(B, T); segment(C, T)

part c:
E = foot(D, line(B, C))
F = foot(B, line(C, D))
K = foot(C, line(B, D))
H = orthocenter(B, C, D)
L = foot(H, line(K, F))
# the common point of AE and DL
X = intersect(line(A, E), line(D, L))
hide X
claim on(X, c_O)
draw polygon(B, C, D); segment(D, E); segment(B, F); segment(C, K); segment(K, F); segment(H, L); line(A, X); line(D, X)
