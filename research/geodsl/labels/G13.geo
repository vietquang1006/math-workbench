A, B, C = triangle()
require acute(A, B, C)
require lt(len(A, B), len(A, C))
O = circumcenter(A, B, C)
c_O = circumcircle(A, B, C)
D = foot(A, line(B, C))
E = foot(B, line(C, A))
F = foot(C, line(A, B))
H = orthocenter(A, B, C)
I = intersect(parallel(A, line(B, C)), line(E, F))
J = intersect(tangent_at(A, c_O), line(B, C))
M = midpoint(B, C)
N = midpoint(A, H)
draw polygon(A, B, C); c_O; segment(A, D); segment(B, E); segment(C, F); line(A, I); line(E, I); line(B, J); segment(A, J)
label c_O "(O)"

part a:
claim eq(len(A, I)/len(A, J), len(E, F)/len(B, C))

part b:
claim similar(A, D, M, J, A, O)
claim perpendicular(line(I, N), line(A, M))
draw segment(A, M); segment(O, A); segment(I, N)

part c:
O' = mirror(O, M)
claim concyclic(D, N, I, O')
draw circumcircle(D, N, I)
