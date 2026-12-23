# G79 = Đề tự luyện số 19 Câu 4
A, B, C = triangle()
require acute(A, B, C)
require gt(len(A, B), len(A, C))
O = circumcenter(A, B, C)
c_O = circumcircle(A, B, C)
D = foot(A, line(B, C))
E = foot(B, line(C, A))
F = foot(C, line(A, B))
H = orthocenter(A, B, C)
K = mirror(A, O)
N = intersect(line(A, K), line(E, F))
draw polygon(A, B, C); c_O; segment(A, D); segment(B, E); segment(C, F); segment(A, K); segment(E, F)
label c_O "(O)"

part a:
claim concyclic(B, K, N, F)
claim eq(angle(A, K, D), angle(A, H, N))
draw segment(B, K); segment(K, D); segment(H, N)

part b:
M = intersect(parallel(C, line(A, B)), line(B, E))
Q = intersect(line(B, C), line(H, K))
P = intersect(line(E, F), line(Q, M))
# choice: the statement names no vertex of the right angle; the engine figure has the right angle at C (angle BPC is not 90 degrees)
claim perpendicular(line(C, B), line(C, P))
draw segment(C, M); line(B, M); line(H, K); line(Q, P); line(E, P); segment(B, P); segment(C, P)
