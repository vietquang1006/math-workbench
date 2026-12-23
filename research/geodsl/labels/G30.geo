# G30 = Hà Tĩnh Câu 15
O = free_point()
c_O = circle_r(O, 2)
M = free_point()
require gt(len(O, M), 2)
# A = MO ∩ (O), A between M and O
A = intersect(segment(M, O), c_O)
d = line_through(M)
# N between M and P
N = intersect(d, c_O, near: M)
P = intersect(d, c_O, far: M)
I = intersect(perpendicular(N, line(M, P)), tangent_at(A, c_O))
B = tangent_point(I, c_O, other_than: A)
F = intersect(line(M, P), line(O, B))
draw c_O; segment(M, O); line(M, P); line(N, I); line(A, I); segment(I, B); line(O, F)
mark right_angle(I, N, P)
label c_O "(O)"

part a:
claim eq(len(M, N)*len(M, P), len(M, O)^2 - radius(c_O)^2)
# note: claim "triangle AMI similar to triangle BNA" left out, statement is wrong or unclear (AMI has a right angle at A, BNA has no right angle)
draw segment(M, I); segment(B, N); segment(B, A); segment(N, A)

part b:
c_2 = circumcircle(M, I, F)
O' = center(c_2)
J = intersect(line(O, O'), line(M, P))
claim perpendicular(line(I, O'), line(I, J))
draw c_2; line(O, J); segment(I, O'); segment(I, J)
label c_2 "(O')"
