# G21 = Hà Nội (chuyên Tin) Câu IV
A, B, C = triangle()
require acute(A, B, C)
require lt(len(A, B), len(A, C))
O = circumcenter(A, B, C)
c_O = circumcircle(A, B, C)
M = midpoint(B, C)
# ME < MF
E = intersect(line(M, O), c_O, near: M)
F = intersect(line(M, O), c_O, far: M)
D = foot(E, line(A, C))
H = orthocenter(A, B, C)
S = midpoint(H, E)
draw polygon(A, B, C); c_O; segment(E, F); segment(E, D); segment(H, E)
mark right_angle(E, D, C)
label c_O "(O)"

part a:
claim similar(B, A, F, M, D, C)
draw segment(A, F); segment(B, F); segment(M, D)

part b:
Q = intersect(line(A, H), c_O, other_than: A)
T = intersect(line(Q, F), line(B, C))
claim on(S, line(M, D))
claim perpendicular(line(T, S), line(S, O))
draw segment(A, Q); line(Q, T); line(B, T); segment(T, S); segment(S, O); line(M, S)

part c:
P = intersect(perpendicular(S, line(B, S)), line(A, C))
claim eq(len(P, A), len(P, F))
draw segment(B, S); line(S, P); segment(P, F)
