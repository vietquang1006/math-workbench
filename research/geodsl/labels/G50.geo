O = free_point()
c_O = circle_r(O, 2)
A = free_point()
require gt(len(O, A), 3)
B, C = tangent_points(A, c_O)
# ray AE between rays AB and AO: it goes through a point X of segment BO
X = point_on(segment(B, O))
hide X
D = intersect(ray(A, X), c_O, near: A)
E = intersect(ray(A, X), c_O, far: A)
H = intersect(line(A, O), line(B, C))
K = midpoint(D, E)
draw c_O; segment(A, B); segment(A, C); segment(A, E); segment(A, O); segment(B, C)
label c_O "(O)"

part a:
claim concyclic(A, B, O, C, K)
draw circumcircle(A, B, O); segment(O, K)

part b:
I = intersect(line(A, E), line(B, C))
claim eq(len(A, H)*len(A, O), len(A, I)*len(A, K))

part c:
F = intersect(line(C, K), c_O, other_than: C)
claim parallel(line(B, F), line(A, E))
draw line(C, F); segment(B, F)
