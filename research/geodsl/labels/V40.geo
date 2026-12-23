# V40 = Bài toán 21.1 (Ninh Bình)
A, B, C = triangle()
require acute(A, B, C)
require scalene(A, B, C)
H = foot(A, line(B, C))
X = point_on(segment(B, C))
# angle CAX = angle BAY: AY is the reflection of AX in the bisector of angle BAC
Y = intersect(line(A, reflect(X, bisector(B, A, C))), segment(B, C))
K = foot(B, line(A, X))
S = foot(B, line(A, Y))
T = foot(C, line(A, X))
L = foot(C, line(A, Y))
draw line(A, X); line(A, Y); segment(A, H)
style dashed segment(B, K); segment(B, S); segment(C, T); segment(C, L)
draw segment(B, K); segment(B, S); segment(C, T); segment(C, L)
mark right_angle(A, H, C)
mark angle_mark(C, A, X, arcs: 1); angle_mark(B, A, Y, arcs: 1)

part a:
P = intersect(line(T, L), line(S, K))
claim concurrent(line(A, H), line(T, L), line(S, K))
draw line(T, L); line(S, K); line(A, H)

part b:
U = intersect(line(K, L), line(S, T))
claim on_fixed_line(U) over X
draw line(K, L); line(S, T)
