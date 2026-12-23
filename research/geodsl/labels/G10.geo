# G10 = Hưng Yên Câu IV.2
A, B, C = triangle()
require acute(A, B, C)
require lt(len(A, B), len(A, C))
O = circumcenter(A, B, C)
c_O = circumcircle(A, B, C)
M = midpoint(B, C)
D = intersect(bisector(B, A, C), line(B, C))
P = intersect(line(A, D), c_O, other_than: A)
E = mirror(D, M)
H = intersect(line(A, O), perpendicular(D, line(B, C)))
F = intersect(line(A, D), perpendicular(E, line(B, C)))
draw polygon(A, B, C); c_O; segment(A, P); line(A, H); segment(H, D); line(A, F); segment(F, E)
mark right_angle(H, D, C); right_angle(F, E, C)
label c_O "(O)"

part a:
w = circumcircle(B, H, C)
claim concyclic(B, H, C, F)
draw w
label w "$(\omega)$"

part b:
T = intersect(line(A, D), w, other_than: F)
Q = intersect(circumcircle(M, T, P), line(T, H), other_than: T)
claim tangent(line(Q, A), c_O)
draw circumcircle(M, T, P); line(T, Q); line(Q, A)
