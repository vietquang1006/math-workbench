A = free_point()
B = free_point()
O = midpoint(A, B)
c_O = circle(O, A)
I = midpoint(A, O)
F = rotate(B, O, 90)
E = intersect(line(F, I), c_O, other_than: F)
d = perpendicular(E, line(E, I))
M = intersect(tangent_at(A, c_O), d)
N = intersect(tangent_at(B, c_O), d)
require same_side(M, E, line(A, B))
require same_side(N, E, line(A, B))
draw c_O; segment(A, B); segment(F, E); segment(A, M); segment(B, N); line(M, N)
label c_O "(O)"

part a:
claim concyclic(A, M, E, I)
draw segment(M, I); circumcircle(A, M, I)

part b:
find area(O, M, N)/len(O, A)^2
draw polygon(O, M, N)
