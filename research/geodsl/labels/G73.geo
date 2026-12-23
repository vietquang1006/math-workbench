# G73 = Đề tự luyện số 13 Câu 3.1
A, B, C, D = square()
O = midpoint(A, C)
c_O = circle(O, A)
M = point_on(arc(c_O, A, B, minor: true))
c_1 = circle(O, midpoint(A, B))
# choice: the statement does not say which tangent gives P (on AB) and which gives Q (on CD); MP is the tangent that touches c_1 on the side of B (with the other pairing the claims of part a are false)
E = tangent_point(M, c_1, near: B)
F = tangent_point(M, c_1, other_than: E)
P = intersect(line(M, E), line(A, B))
Q = intersect(line(M, F), line(C, D))
S = intersect(line(M, E), line(A, D))
T = intersect(line(M, F), line(A, D))
H = intersect(line(P, T), line(Q, S))
draw c_O; polygon(A, B, C, D); c_1; line(M, P); line(M, Q); line(A, D); segment(P, T); segment(Q, S)
label c_O "(O)"
label c_1 "$c_1$"

part a:
claim is_square(O, E, M, F)
claim perpendicular(line(O, H), line(A, D))
draw polygon(O, E, M, F); segment(O, H)

part b:
claim on(midpoint(S, T), perpendicular(O, line(P, Q)))
draw segment(P, Q); perpendicular(O, line(P, Q))
