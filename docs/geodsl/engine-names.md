# Names the engine accepts (v1.3 prototype)

Generated from the engine code. Meanings are in `1_GeoDSL_reference.md` (sections 4–8 and 14–16). Use only these names.

## Statements

`let` (written as `X = ...`), `require`, `claim`, `draw`, `mark`, `label`, `hide`, `style`, `view`, `part`, `find`, `optimize`. Invariants: `claim ... over X`, `J = fixed_point_of(obj) over X`.

## Free objects (the solver moves these)

`free_point`, `triangle`, `square`, `point_on`, `line_through`, `param`; base shapes: `cyclic_quad`, `equilateral`, `iso_trapezoid`, `iso_triangle`, `parallelogram`, `quadrilateral`, `rectangle`, `rhombus`, `right_trapezoid`, `right_triangle`, `trapezoid`.

## Core operations

`angle`, `arc`, `area`, `bisector`, `center`, `centroid`, `circle`, `circle_diam`, `circle_r`, `circumcenter`, `circumcircle`, `ext_bisector`, `foot`, `incenter`, `incircle`, `intersect`, `intersections`, `len`, `line`, `midpoint`, `mirror`, `orthocenter`, `parallel`, `perp_bisector`, `perpendicular`, `polygon`, `radius`, `ray`, `reflect`, `segment`, `semicircle`, `sqrt`, `tangent_at`

Arithmetic in expressions: `+ - * / ^`, `sqrt(...)`, `pi`.

## More operations (ext.py and the triangle library)

`abs`, `along`, `altitude`, `angle_ray`, `anticevian_triangle`, `antimedial_triangle`, `apollonius_center`, `apollonius_circle`, `apollonius_circle_ex`, `apollonius_point`, `arc`, `arc_midpoint`, `axis_x`, `axis_y`, `bevan_point`, `brocard_axis`, `brocard_circle`, `brocard_point`, `cevian_triangle`, `circle_eq`, `circle_gen`, `circle_tangent_at`, `circle_through`, `contact_triangle`, `cos`, `dangle`, `de_longchamps_point`, `dist`, `divide`, `dumpty_point`, `equilateral_point`, `etc`, `euler_center`, `euler_circle`, `euler_line`, `ex_feuerbach_point`, `excenter`, `excentral_triangle`, `excircle`, `excircle_touch`, `ext_tangent`, `ext_tangents`, `extouch_triangle`, `fermat_point`, `feuerbach_circle`, `feuerbach_point`, `fixed_point_of`, `gergonne_point`, `harmonic`, `homothety`, `homothety_obj`, `humpty_point`, `int_tangent`, `int_tangents`, `intouch_triangle`, `invert`, `invert_obj`, `isodynamic_point`, `isogonal`, `isotomic`, `kosnita_point`, `lemoine_point`, `line_eq`, `line_slope`, `max`, `medial_triangle`, `median`, `min`, `miquel`, `mittenpunkt`, `mixtilinear_excircle`, `mixtilinear_incircle`, `nagel_point`, `napoleon_point`, `nine_point_center`, `nine_point_circle`, `ninepoint_circle`, `opposite_ray`, `origin`, `orthic_triangle`, `parallelogram_vertex`, `pedal_circle`, `pedal_triangle`, `point_at_x`, `point_xy`, `polar`, `polar_circle`, `pole`, `power`, `radical_axis`, `radical_center`, `reflect_obj`, `rotate`, `rotate_obj`, `schiffler_point`, `simson_line`, `sin`, `slope`, `spieker_center`, `spieker_circle`, `spiral_center`, `steiner_point`, `symmedian`, `symmedian_point`, `tan`, `tangent_circle`, `tangent_point`, `tangent_points`, `tangential_triangle`, `tarry_point`, `translate`, `translate_obj`, `vadd`, `vector`, `vscale`, `x`, `y`, `y_intercept`

## Predicates (for require and claim)

`acute`, `between`, `coincide`, `collinear`, `common_point`, `concurrent`, `concyclic`, `congruent`, `convex`, `eq`, `ge`, `gt`, `inside`, `inside_angle`, `is_equilateral`, `is_isosceles`, `is_parallelogram`, `is_rectangle`, `is_rhombus`, `is_right_isosceles`, `is_square`, `isogonal_lines`, `le`, `lt`, `ne`, `not`, `obtuse`, `on`, `opposite_side`, `outside`, `parallel`, `passes_through`, `perpendicular`, `same_side`, `scalene`, `similar`, `tangent`

Invariant claims (with `over X`): `on_fixed_line`, `on_fixed_circle`, `fixed_point`, `constant`, `passes_fixed_point`, or any predicate.

`passes_through(obj, P)` exists in the engine but not in the spec text; `on(P, obj)` does the same.

## Style words

`style` keys: `color`, `fill`, `opacity`; words: `dashed`, `dotted`, `normal`, `solid`, `thick`, `thin`.

## Not built: do not use

`parabola`, `region`, `sector`, `segment_region`, `difference` (E_NOT_IMPLEMENTED).
