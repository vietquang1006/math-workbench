A, B, C, D = cyclic_quad()
require eq(angle(A, B, D), 80)
find angle(A, C, D)
draw circumcircle(A, B, C); segment(B, D); segment(A, C)
