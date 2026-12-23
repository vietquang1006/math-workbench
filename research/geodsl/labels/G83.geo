# G83 = Đề tự luyện số 23 Câu 1.2
m = param(-10, 10)
d1 = line_slope(1, 2)
d2 = line_slope(-2, -1)
d3 = line_slope(2*m - 1, 3 - m)
require concurrent(d1, d2, d3)
# note: at the m that makes the three lines concurrent, (d_3) is the same line as (d_1), so three distinct concurrent lines may not exist
find m
draw axis_x(); axis_y(); d1; d2; d3
label d1 "$(d_1)$"
label d2 "$(d_2)$"
label d3 "$(d_3)$"
