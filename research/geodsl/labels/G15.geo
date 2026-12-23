A = free_point()
B = free_point()
O = midpoint(A, B)
c_O = circle(O, A)
C = rotate(B, O, 90)
D = mirror(C, O)
M = point_on(arc(c_O, B, C, minor: true))
E = intersect(line(A, M), line(C, D))
N = intersect(tangent_at(D, c_O), line(B, M))
P = foot(B, line(D, N))
draw c_O; segment(A, B); segment(C, D); segment(A, M); line(B, N); line(D, N); segment(B, P)
label c_O "(O)"

part a:
claim concyclic(M, N, D, E)
draw circumcircle(M, N, D)

part b:
claim parallel(line(E, N), line(C, B))
claim eq(len(A, M)*len(B, N), 2*len(O, A)^2)
draw segment(E, N); segment(C, B)

part c:
optimize max area(B, N, C) over M
find angle(B, O, M)
draw polygon(B, N, C)
