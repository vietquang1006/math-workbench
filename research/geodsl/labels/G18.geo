A = free_point()
B = free_point()
O = midpoint(A, B)
c_O = circle(O, A)
C = rotate(B, O, 90)
D = mirror(C, O)
K = point_on(segment(O, D))
M = intersect(perpendicular(K, line(A, K)), line(B, C))
G = intersect(line(A, M), line(C, D))
draw c_O; segment(A, B); segment(C, D); segment(B, C); segment(A, K); segment(K, M); segment(A, M)
label c_O "(O)"

part a:
claim is_right_isosceles(K, A, M)
mark right_angle(A, K, M)

part b:
N = intersect(line(A, K), line(B, D))
claim eq(angle(C, M, A), angle(A, M, N))
draw segment(B, D); segment(M, N)

part c:
F = intersect(line(G, N), line(K, M))
E = intersect(line(A, F), line(M, N))
I = circumcenter(A, M, N)
claim concyclic(I, F, E, B)
draw segment(G, N); segment(A, E); circumcircle(F, E, B)
