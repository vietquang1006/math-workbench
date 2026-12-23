A = free_point()
B = free_point()
O = midpoint(A, B)
s = semicircle(A, B)
C = point_on(segment(O, B))
d = perpendicular(C, line(A, B))
M = intersect(d, s)
N = point_on(arc(circle(O, A), M, B, minor: true))
F = intersect(ray(A, N), d)
E = intersect(ray(B, N), d)
D = intersect(line(A, E), s, other_than: A)
draw s; segment(A, B); line(C, E); segment(A, F); segment(B, E); segment(A, E)
label s "(O)"

part a:
claim eq(len(E, N)*len(A, B), len(E, A)*len(N, D))
draw segment(N, D)

part b:
claim coincide(F, incenter(C, D, N))
draw polygon(C, D, N)

part c:
I = circumcenter(A, E, F)
claim on_fixed_line(I) over N
draw circumcircle(A, E, F)
