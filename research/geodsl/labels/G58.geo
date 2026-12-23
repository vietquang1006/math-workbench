# G58 - An Giang, Cau 5 (test set)
# Cho nửa đường tròn tâm O có đường kính BC = 6 cm.
B = free_point()
C = free_point()
require eq(len(B, C), 6)
O = midpoint(B, C)
s = semicircle(B, C)
# H nằm trên đoạn thẳng OB; đường vuông góc với BC tại H cắt nửa đường tròn tại A.
H = point_on(segment(O, B))
A = intersect(perpendicular(H, line(B, C)), s)
# G là trung điểm của AC.
G = midpoint(A, C)
view base: (B, C)
draw s; segment(B, C); segment(A, H); segment(A, B); segment(A, C); segment(A, O)
mark right_angle(A, H, C)

part a:
claim concyclic(A, G, O, H)
find circumcenter(A, G, O)
draw segment(G, O)

part b:
# D trên đoạn AC với HD = HA.
D = intersect(circle(H, A), segment(A, C), other_than: A)
E = intersect(line(D, H), line(A, B))
I = intersect(line(D, H), line(A, O))
K = intersect(line(A, H), line(E, C))
F = intersect(line(A, O), line(B, D))
claim eq(len(A, E)^2, 2*len(E, I)*len(H, D))
claim similar(A, K, E, A, F, D)
draw segment(E, D); segment(E, C); segment(B, D); segment(E, A); segment(H, K)
mark equal((H, A), (H, D), ticks: 1)

part c:
x = len(B, H)
optimize max area(A, B, K, C) over H
find x
draw polygon(A, B, K, C)
style fill: c2, opacity: 0.2 polygon(A, B, K, C)
