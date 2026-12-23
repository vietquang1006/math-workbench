t = param(0, 55)
A = point_xy(0, 62.2)
B = point_xy(55, -70)
M = point_xy(t, 0.2)
N = point_xy(t, 0)
optimize min len(A, M) + len(M, N) + len(N, B) over t
find len(A, M) + len(M, N) + len(N, B)
draw line_eq(0, 1, -0.2); axis_x(); segment(A, M); segment(M, N); segment(N, B)
