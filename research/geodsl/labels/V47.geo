# V47 = Bài toán 24.2 (TP. Quảng Ninh)
O = free_point()
B = free_point()
c_O = circle(O, B)
C = point_on(c_O)
A = point_on(arc(c_O, B, C, major: true))
require acute(A, B, C)
require scalene(A, B, C)
K = intersect(bisector(B, A, C), line(B, C))
H = orthocenter(A, B, C)
E = intersect(line(B, H), line(A, K))
F = intersect(line(C, H), line(A, K))
G = intersect(circumcircle(K, B, E), line(A, B), other_than: B)
L = intersect(circumcircle(K, C, F), line(A, C), other_than: C)
draw polygon(A, B, C); c_O; line(A, K); line(B, H); line(C, H)
label c_O "(O)"
view base: (B, C)

part a:
claim eq(len(A, G), len(A, L))
claim eq(len(A, G), (len(A, B)^2 + len(A, C)^2 - len(B, C)^2) / (len(A, B) + len(A, C)))
draw circumcircle(K, B, E); circumcircle(K, C, F)

part b:
Q = intersect(line(G, L), line(B, C))
S = intersect(line(B, L), line(C, G))
claim passes_fixed_point(line(Q, S)) over A
J = fixed_point_of(line(Q, S)) over A
draw line(G, L); line(B, L); line(C, G); line(Q, S)
