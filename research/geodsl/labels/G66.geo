# G66 = Đề tự luyện số 8 Câu 1b
# right angle at B
B, A, C = right_triangle()
require eq(len(A, B), 5)
require eq(len(B, C), 26)
M = point_on(segment(B, C))
# time A to M at 12 km/h, then M to C at 13 km/h
optimize min len(A, M)/12 + len(M, C)/13 over M
find len(B, M)
view base: (B, C)
draw polygon(A, B, C); segment(A, M)
mark right_angle(A, B, C)
