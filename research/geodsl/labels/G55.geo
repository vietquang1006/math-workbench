# G55 = Đồng Tháp Bài 7
# trapezoid AHKD with right angles at H and K: HA parallel to KD
H, A, D, K = right_trapezoid()
require eq(len(A, H), 1)
require eq(len(D, K), 2.4)
require eq(len(H, K), 4.8)
# choice: B and C are in the order H, B, C, K on segment HK (path ABCD as in the usual figure)
B = point_on(segment(H, K))
C = point_on(segment(B, K))
draw polygon(A, H, K, D); segment(A, B); segment(B, C); segment(C, D)
mark right_angle(A, H, K); right_angle(H, K, D)

part a:
x = len(H, B)
y = len(C, K)
# flight time (hours): AB at 30 km/h, CD at 40 km/h, BC at 50 km/h
t = len(A, B)/30 + len(C, D)/40 + len(B, C)/50

part b:
optimize min t over B, C
find t
