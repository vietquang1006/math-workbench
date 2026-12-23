A, B, C = triangle()
require acute(A, B, C)
require lt(len(A, B), len(A, C))
O = circumcenter(A, B, C)
c_O = circumcircle(A, B, C)
D = intersect(bisector(B, A, C), perp_bisector(B, C))
draw polygon(A, B, C); c_O; segment(A, D); perp_bisector(B, C)
label c_O "(O)"

part a:
claim concyclic(A, B, D, C)

part b:
M = midpoint(B, C)
H = orthocenter(A, B, C)
claim tangent(circle(M, D), circle_diam(A, H))
draw circle(M, D); circle_diam(A, H)
