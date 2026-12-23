# G46 - TP Ho Chi Minh, Bai 2.2 (test set)
# Cho hình vuông ABCD có độ dài cạnh bằng 1.
A, B, C, D = square()
require eq(len(A, B), 1)
# Xét điểm M di động trên BC sao cho diện tích tam giác ABM bằng x, với 0 < x < 1/2.
M = point_on(segment(B, C))
x = area(A, B, M)
# Lấy điểm N trên đoạn thẳng CD sao cho góc AMN = 90°.
N = intersect(perpendicular(M, line(A, M)), segment(C, D))
# Tìm x để diện tích tam giác BDN nhỏ nhất.
optimize min area(B, D, N) over M
find x
draw segment(A, M); segment(M, N); polygon(B, D, N)
style fill: c2, opacity: 0.25 polygon(B, D, N)
style dashed segment(B, D)
mark right_angle(A, M, N)
