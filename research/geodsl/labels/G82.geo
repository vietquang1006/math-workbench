# G82 = Đề tự luyện số 22 Câu 4
A, B, C = triangle()
require acute(A, B, C)
require lt(len(A, B), len(A, C))
O = circumcenter(A, B, C)
c_O = circumcircle(A, B, C)
M = midpoint(A, B)
N = midpoint(A, C)
# P on the minor arc AB (not containing C), Q on the minor arc AC (not containing B)
P = intersect(line(M, N), c_O, opposite_to: C, wrt: line(A, B))
Q = intersect(line(M, N), c_O, opposite_to: B, wrt: line(A, C))
D = point_on(segment(B, C))
I = intersect(circumcircle(B, D, P), line(A, B), other_than: B)
K = intersect(line(D, I), line(A, C))
draw polygon(A, B, C); c_O; line(P, Q); circumcircle(B, D, P); line(D, K)
label c_O "(O)"

part a:
claim concyclic(A, I, P, K)
draw segment(P, A); segment(P, K)

part b:
claim eq(len(P, K)/len(P, D), len(Q, B)/len(Q, A))
draw segment(P, D); segment(Q, B); segment(Q, A)

part c:
G = intersect(line(C, P), circumcircle(B, D, P), other_than: P)
E = intersect(line(I, G), line(B, C))
claim constant(len(C, D)/len(C, E)) over D
draw line(C, P); line(I, E); line(B, E)
