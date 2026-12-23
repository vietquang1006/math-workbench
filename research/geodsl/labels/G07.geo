A, B, C = triangle()
require obtuse(A, B, C)
H = orthocenter(A, B, C)
O = circumcenter(A, B, C)
c_O = circumcircle(A, B, C)
S = intersect(tangent_at(A, c_O), line(B, C))
M = midpoint(B, C)
I = midpoint(A, H)
draw polygon(A, B, C); c_O; segment(S, A); line(B, S); segment(A, M); line(A, H)
label c_O "(O)"

part a:
claim coincide(I, orthocenter(S, A, M))
draw segment(S, I)

part b:
K = intersect(line(A, M), circle_diam(A, H), other_than: A)
claim tangent(line(S, K), circumcircle(B, C, K))
draw circle_diam(A, H); circumcircle(B, C, K); segment(S, K)
