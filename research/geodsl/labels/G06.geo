m = param(-10, 10)
require ne(3*m - 2, 0)
d = line_slope(m/(3*m - 2), (m - 1)/(3*m - 2))
A = intersect(d, axis_x())
B = intersect(d, axis_y())
require eq(len(A, B), sqrt(2))
find m
draw axis_x(); axis_y(); d
