a = param(0.01, 10)
b = param(0.01, 10)
I = point_xy(1, 2)
d = line_slope(a, b)
require on(I, d)
O = origin()
A = intersect(d, axis_x())
B = intersect(d, axis_y())
require eq(len(O, A), len(O, B))
find a
find b
draw axis_x(); axis_y(); d; polygon(O, A, B)
