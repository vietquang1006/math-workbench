# G65 = Đề tự luyện số 7 Câu 3
M, A, B = triangle()
require acute(M, A, B)
O = circumcenter(M, A, B)
c_O = circumcircle(M, A, B)
H = foot(M, line(A, B))
E = foot(H, line(M, A))
F = foot(H, line(M, B))
D = intersect(perpendicular(M, line(E, F)), line(A, B))
draw polygon(M, A, B); c_O; segment(M, H); segment(H, E); segment(H, F); segment(E, F); line(M, D); line(A, D)
mark right_angle(M, H, B); right_angle(H, E, M); right_angle(H, F, M)
label c_O "(O)"
view base: (A, B)

part a:
claim eq(angle(E, M, D), angle(B, H, F))
claim collinear(M, O, D)

part b:
claim eq(len(M, A)/len(M, B), sqrt(len(A, H)/len(B, H)*len(A, D)/len(B, D)))
