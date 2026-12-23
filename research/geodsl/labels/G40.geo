a = param(-10, 10)
b = param(-10, 10)
require ne(a, 0)
A = point_xy(1, 3)
B = point_xy(2, 4)
d = line_slope(a, b)
require on(A, d)
require on(B, d)
find a
find b
draw axis_x(); axis_y(); d
