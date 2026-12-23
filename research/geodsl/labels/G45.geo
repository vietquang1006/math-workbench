A, B, C, D = cyclic_quad()
O = circumcenter(A, B, C)
c_O = circumcircle(A, B, C)
K = intersect(line(A, C), line(B, D))
E = point_on(arc(c_O, B, C, minor: true))
G = intersect(line(K, E), circumcircle(A, B, K), other_than: K)
H = intersect(line(K, E), circumcircle(C, D, K), other_than: K)
F = intersect(line(K, E), c_O, other_than: E)
draw c_O; polygon(A, B, C, D); segment(A, C); segment(B, D); line(E, F); circumcircle(A, B, K); circumcircle(C, D, K)
label c_O "(O)"

part a:
claim similar(A, D, F, A, E, G)
draw polygon(A, D, F); polygon(A, E, G)

part b:
claim eq(len(E, G), len(H, F))
