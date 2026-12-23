B = free_point()
C = free_point()
O = midpoint(B, C)
c_O = circle(O, B)
A = point_on(c_O)
require lt(len(A, B), len(A, C))
H = point_on(segment(O, C))
E = intersect(perpendicular(H, line(B, C)), line(A, C))
F = intersect(perpendicular(H, line(B, C)), line(A, B))
D = intersect(line(B, E), c_O, other_than: B)
I = intersect(line(A, D), line(B, C))
G = intersect(tangent_at(A, c_O), line(E, F))
draw c_O; polygon(A, B, C); line(F, H); line(B, D); line(A, D); segment(A, G)
label c_O "(O)"

part a:
claim collinear(F, D, C)
claim similar(F, A, D, F, C, B)
draw segment(F, C)

part b:
claim coincide(G, midpoint(E, F))
optimize min len(O, I) + 4*len(O, H) over H
find len(O, H)/len(O, B)

part c:
S = intersect(parallel(B, line(F, C)), line(C, A))
K = intersect(line(F, H), line(A, D))
claim parallel(line(O, S), line(C, K))
draw segment(B, S); line(C, S); segment(O, S); segment(C, K)
