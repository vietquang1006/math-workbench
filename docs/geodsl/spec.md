# GeoDSL v1.3: full reference

This file is the full language specification. It was written in steps, so read it in this way:

- Sections 1 to 12 are version 1 (the base language).
- Sections 14, 15 and 16 add versions 1.1, 1.2 and 1.3. **When a later section changes an earlier one, the later section is correct.** For example, `find`, `optimize`, `part` and the invariant claims (`over X`) are in section 14, not in section 2.
- Section 13 is a list of design questions from the start. The "Default" column is what was decided.
- The engine in `kit/engine/` is the final judge. If this text and the engine do not agree, the engine is correct. `docs/4_engine_names.md` lists every name the engine accepts.
- Not built in the engine (they give E_NOT_IMPLEMENTED): `parabola`, `region`, `sector`, `segment_region`, `difference` (shaded regions). Do not use them. A problem that needs them is UNSUPPORTED (see `docs/2_labelling_rules.md`).
- Some text mentions JSON. Write only the text view (the `.geo` form). Do not write JSON.

---

# Geometry DSL spec, version 1.1 (draft)

2026-12-19

This spec defines the language that the LLM writes and the engine reads. It is the contract for phase 3 (core engine). Names follow JGEX where possible; drawing follows GCLC; conditions follow GeoLingua.

## 1. Conventions

| Item | Rule |
|---|---|
| Point names | One capital letter, then optional digits, primes or a subscript: `A`, `A1`, `A'`, `A''`, `H_a`. The name is also the label on the figure. |
| Other names | Lines, circles, numbers: a lowercase letter, then letters, digits or `_`: `d`, `d1`, `c_O`, `r`. In the text view, `(O)` is short for the circle named `c_O`; `(O; R)` is not allowed (write `circle_r(O, R)`). |
| Reserved words | Operation and predicate names in sections 4–8, and `require`, `claim`, `draw`, `mark`, `label`, `style`, `view`, `hide`. |
| Length unit | Free units. Coordinates are numbers; the view step scales the figure. In tier C (coordinates), 1 unit = 1 on the axes. |
| Angles | Degrees. `angle(A, B, C)` is the non-oriented angle at B, from 0° to 180°. Oriented angles appear only in tier 3. |
| Number literals | Decimal (`2.5`), fractions as expressions (`1/3`), `sqrt(2)`, `pi`. |
| Tolerance | A condition holds when its normalised error is below 1e−6 (lengths divided by the figure diameter; angles in radians). Degenerate test: distance below 1e−9 times the figure diameter. |
| Encoding | UTF-8. Comments start with `#` in the text view and use the `note` field in JSON. |

## 2. Program structure

A program is an ordered list of statements. A name must be defined before it is used, and each name is defined once. The JSON form and the text view hold the same statements; the parser turns both into one AST.

| Kind | Text view | Meaning |
|---|---|---|
| `let` | `M = midpoint(B, C)` · `A, B, C = triangle()` | Define one or more named objects |
| `require` | `require lt(len(A, B), len(A, C))` | Condition the solver must make true |
| `claim` | `claim perpendicular(line(O, A), line(D, E))` | Statement to check (from "prove that"); the solver does not use it |
| `draw` | `draw segment(A, D); c``_O` | Make objects visible; several items with `;` |
| `mark` | `mark right_angle(A, D, B)` | Right-angle box, angle arc, equal ticks |
| `label` | `label H at sw` · `label c_O "(O)"` | Label text and position |
| `hide` | `hide E` | Do not draw this point or its label |
| `style` | `style dashed segment(O, A)` | Line style and colour |
| `view` | `view base: (B, C), axes: off` | Frame and orientation |

**JSON form**

```json
{
  "dsl": "geo/1",
  "meta": { "lang": "vi", "problem": "Cho tam giác ABC ...", "source": "" },
  "statements": [
    { "kind": "let", "ids": ["A", "B", "C"], "op": "triangle", "args": [] },
    { "kind": "let", "ids": ["D"], "op": "foot", "args": ["A", { "op": "line", "args": ["B", "C"] }] },
    { "kind": "require", "pred": "lt", "args": [{ "op": "len", "args": ["A", "B"] }, { "op": "len", "args": ["A", "C"] }] },
    { "kind": "draw", "items": [{ "op": "polygon", "args": ["A", "B", "C"] }] },
    { "kind": "mark", "items": [{ "op": "right_angle", "args": ["A", "D", "B"] }] }
  ]
}
```

- An **argument** is a name (`"A"`), a number (`2.5`) or an inline expression (`{"op", "args", "opts"}`). Inline expressions have no name and cannot be used again.
- **Options** go in `opts` (JSON) or as `key: value` after the arguments (text): `intersect(c_O, line(A, D), other_than: A)`.
- **Arithmetic** in the text view (`2*len(A, C)`, `angle(A, B, C)/2`) becomes `add`, `sub`, `mul`, `div`, `neg` nodes in JSON.

**Text view grammar**

```text
program  := { (stmt | comment) NEWLINE }
stmt     := let | "require" call | "claim" call | "draw" calls | "mark" calls
          | "label" NAME [STRING] ["at" DIR] | "hide" NAME {"," NAME}
          | "style" STYLE {STYLE} calls | "view" opts
let      := NAME {"," NAME} "=" call
calls    := item {";" item}
item     := call | NAME
call     := OP "(" [items] ")"
items    := arg {"," arg} ["," opts] | opts
arg      := NAME | num | call | "(" NAME "," NAME ")"
opts     := KEY ":" value {"," KEY ":" value}
num      := term {("+" | "-") term}
term     := factor {("*" | "/") factor}
factor   := NUMBER | NAME | call | "(" num ")" | "-" factor
DIR      := n | ne | e | se | s | sw | w | nw | auto
comment  := "#" any text
```

## 3. Types and degrees of freedom

| Type | Stored as | Notes |
|---|---|---|
| `Num` | number | Length, angle in degrees, ratio, free parameter |
| `Point` | (x, y) |  |
| `Line` | point + unit direction | Infinite |
| `Ray` | origin + unit direction | `ray(P, Q)`: starts at P, goes through Q |
| `Segment` | two end points |  |
| `Circle` | centre + radius |  |
| `Arc` | circle + start and end points | Counter-clockwise from start to end |
| `Polygon` | list of points | Used to draw, fill and test `inside` |
| `Vector` | (dx, dy) | Tier 2 |

**Sub-types:** `Line`, `Ray` and `Segment` are all `LineLike`. Operations that need a line (`foot`, `parallel`, `perpendicular`, `intersect`) accept any `LineLike` and use its full line. Operations that need the part (`point_on`, `between`, `inside`) use the part. `Circle` and `Arc` are `CircleLike` in the same way.

**Degrees of freedom (DoF).** The solver changes only the free parameters. Every other object is computed exactly from them.

| Object | Free parameters |
|---|---|
| `free_point()` | 2 (x, y) |
| `triangle()` | 6 |
| `iso_triangle()`, `right_triangle()` | 5 |
| `square()`, `equilateral()` | 4 (position, size and rotation only) |
| `point_on(obj)` | 1 (position along the object) |
| `param(lo, hi)` | 1 (number) |
| `circle_r(O, r)` with a free `r` | 1 |
| All constructions in section 4 | 0 |

The view step removes position, rotation and scale, so a triangle has only 2 shape parameters that matter. The solver fixes the rest before it starts.

## 4. Tier 1 operations (grade 7–9)

Vertices of a shape are in counter-clockwise order. `l` = any `LineLike`, `c` = any `CircleLike`, `k`, `d`, `r` = `Num`.

**Base shapes (free parameters)**

| Operation | Returns | Meaning | JGEX |
|---|---|---|---|
| `free_point()` | Point | Any point | `free` |
| `A, B, C = triangle()` | 3 Points | Any triangle | `triangle` |
| `A, B, C = iso_triangle()` | 3 Points | AB = AC (apex is the first point) | `iso_triangle` |
| `A, B, C = right_triangle()` | 3 Points | Right angle at the first point | `r_triangle` |
| `A, B, C = equilateral()` | 3 Points | Equilateral triangle | `ieq_triangle` |
| `A, B, C, D = quadrilateral()` | 4 Points | Convex quadrilateral; `convex: false` allows others | `quadrangle` |
| `square()`, `rectangle()`, `parallelogram()`, `rhombus()` | 4 Points | As named | `isquare`, `rectangle`, —, — |
| `trapezoid()`, `iso_trapezoid()`, `right_trapezoid()` | 4 Points | AB ∥ CD; right angles at A and D for `right_trapezoid` | `trapezoid`, `iso_trapezoid`, `r_trapezoid` |

**Points**

| Operation | Returns | Meaning | JGEX |
|---|---|---|---|
| `point_on(obj)` | Point | Free point on a line, ray, segment, circle or arc (1 parameter) | `on_line`, `on_circle` |
| `midpoint(P, Q)` | Point | Midpoint of PQ | `midpoint` |
| `foot(P, l)` | Point | Foot of the perpendicular from P to l | `foot` |
| `divide(P, Q, k)` | Point | P + k·(Q − P); `divide(A, B, 1/3)` gives AM = AB/3 | GCLC `towards` |
| `along(r, d)` | Point | Point on ray r at distance d from its origin | `lconst` (similar) |
| `reflect(P, l)` | Point | Reflection of P in line l | `reflect` |
| `mirror(P, O)` | Point | Point symmetric to P through O | `mirror` |
| `intersect(a, b)` | Point | Intersection of two objects; options in section 9 | `intersection_ll`, `_lc`, `_cc` |
| `P, Q = intersections(a, b)` | 2 Points | Both intersection points of a line or circle with a circle | — |
| `circumcenter(A, B, C)`, `incenter`, `orthocenter`, `centroid` | Point | Triangle centres | `circle`, `incenter`, `orthocenter`, `centroid` |
| `center(c)` | Point | Centre of a circle | — |
| `T1, T2 = tangent_points(P, c)` | 2 Points | Points where the two tangents from P touch c | `tangent` |

**Lines and rays**

| Operation | Returns | Meaning | JGEX |
|---|---|---|---|
| `line(P, Q)`, `segment(P, Q)`, `ray(P, Q)` | Line, Segment, Ray | Through P and Q; the ray starts at P | — |
| `opposite_ray(P, Q)` | Ray | Ray from P away from Q (“tia đối của tia PQ”) | — |
| `parallel(P, l)` | Line | Through P, parallel to l | `on_pline` |
| `perpendicular(P, l)` | Line | Through P, perpendicular to l | `on_tline` |
| `perp_bisector(P, Q)` | Line | Perpendicular bisector of PQ | `on_bline` |
| `bisector(A, B, C)` | Ray | Internal bisector of angle ABC, from B | `angle_bisector` |
| `ext_bisector(A, B, C)` | Line | External bisector of angle ABC, through B | — |
| `tangent_at(P, c)` | Line | Tangent to c at P (P must be on c) | `lc_tangent` |

**Circles and other objects**

| Operation | Returns | Meaning | JGEX |
|---|---|---|---|
| `circle(O, P)` | Circle | Centre O, through P | `on_circle` |
| `circle_r(O, r)` | Circle | Centre O, radius r | — |
| `circle_diam(P, Q)` | Circle | Circle with diameter PQ | `on_dia` |
| `circumcircle(A, B, C)`, `incircle(A, B, C)` | Circle | As named | `on_circum`, — |
| `arc(c, P, Q)` | Arc | Arc of c from P to Q; option `contains: R` or `minor: true` | — |
| `polygon(P1, ..., Pn)` | Polygon | For drawing, filling and `inside` | — |

## 5. Tier C operations (coordinate geometry)

A program that uses any operation here is a **coordinate program**: the view keeps the axes, does not rotate or scale the figure, and shows `x` and `y` axes by default.

| Operation | Returns | Meaning |
|---|---|---|
| `point_xy(x, y)` | Point | Fixed point, e.g. `A = point_xy(1, 2)` for A(1; 2) |
| `line_eq(a, b, c)` | Line | ax + by + c = 0 |
| `line_slope(k, m)` | Line | y = kx + m |
| `circle_eq(a, b, r)` | Circle | (x − a)² + (y − b)² = r² |
| `circle_gen(D, E, F)` | Circle | x² + y² + Dx + Ey + F = 0 |
| `param(lo, hi)` | Num | A free number between lo and hi (1 parameter), e.g. m in y = mx + 1. The canvas shows it as a slider. |
| `x(P)`, `y(P)` | Num | Coordinates of a point |
| `origin()` | Point | (0, 0) |

Points given only by a condition (“M on d with MA = MB”) use `point_on` and `require`, as in other tiers. Conics (ellipse, parabola, hyperbola) and graphs of functions are not in version 1.

## 6. Tier 2 and tier 3 operations (reserved)

These names are fixed now, so that the parser and the LLM prompt do not change later. The engine returns `E_NOT_IMPLEMENTED` until each one is built.

**Tier 2 (grade 10–12)**

| Operation | Returns | Meaning |
|---|---|---|
| `rotate(P, O, deg)` | Point | Rotation of P about O; positive = counter-clockwise |
| `translate(P, v)` | Point | P + v |
| `homothety(P, O, k)` | Point | O + k·(P − O) |
| `vector(P, Q)`, `vadd(u, v)`, `vscale(k, v)` | Vector | Vector arithmetic; `translate(A, vscale(2/3, vector(A, B)))` gives AM = 2/3 AB as vectors |
| `angle_ray(B, A, deg)` | Ray | Ray from B that makes `deg` with BA; option `side: ccw / cw` |
| `excenter(A, B, C)`, `excircle(A, B, C)` | Point, Circle | Opposite the first vertex |
| `ninepoint_circle(A, B, C)` | Circle | Nine-point circle |
| `rotate_obj`, `translate_obj`, `homothety_obj`, `reflect_obj` | same type | Apply the transformation to a line, circle or polygon |

**Tier 3 (olympiad)**

| Operation | Returns | Meaning |
|---|---|---|
| `radical_axis(c1, c2)` | Line | Radical axis |
| `power(P, c)` | Num | Power of a point |
| `symmedian(A, B, C)` | Line | Symmedian from the first vertex |
| `isogonal(P, A, B, C)` | Point | Isogonal conjugate |
| `invert(P, c)`, `invert_obj(x, c)` | Point, Line or Circle | Inversion in circle c |
| `polar(P, c)`, `pole(l, c)` | Line, Point | Pole and polar |
| `harmonic(A, B, C)` | Point | Harmonic conjugate of C with respect to A, B |
| `ext_tangents(c1, c2)`, `int_tangents(c1, c2)` | 2 Lines | Common tangents |
| `tangent_circle(a, b, c)` | Circle | Circle tangent to three lines or circles; option `which` |
| `miquel(A, B, C, D)` | Point | Miquel point of a complete quadrilateral |
| `spiral_center(A, B, C, D)` | Point | Centre of the spiral similarity that maps AB to CD |
| `dangle(l1, l2)` | Num | Oriented angle between lines, modulo 180° |

## 7. Numbers and predicates

**Number expressions (****Num****)**

| Expression | Meaning |
|---|---|
| `len(P, Q)` | Length of PQ |
| `angle(A, B, C)` | Angle ABC in degrees, 0–180 |
| `dist(P, l)` | Distance from P to a line |
| `radius(c)` | Radius |
| `area(P1, ..., Pn)` | Area of a polygon |
| `+ - * /`, `sqrt`, `sin`, `cos`, `tan` | Arithmetic; trigonometry in degrees |

**Predicates.** The same predicates work in `require` (the solver makes them true) and in `claim` (the engine only checks them).

| Predicate | True when |
|---|---|
| `eq(a, b)`, `lt(a, b)`, `gt(a, b)`, `le(a, b)`, `ge(a, b)` | Compare two numbers. `eq(len(A, B), 2*len(A, C))`, `eq(angle(B, A, C), 60)` |
| `collinear(P1, P2, P3, ...)` | All points on one line |
| `concyclic(P1, P2, P3, P4, ...)` | All points on one circle |
| `concurrent(l1, l2, l3, ...)` | All lines through one point |
| `parallel(l1, l2)`, `perpendicular(l1, l2)` | As named |
| `on(P, obj)` | P is on the line, ray, segment, circle or arc |
| `tangent(a, b)` | A line and a circle, or two circles, touch |
| `between(P, Q, R)` | Q is strictly between P and R on segment PR |
| `same_side(P, Q, l)`, `opposite_side(P, Q, l)` | Position of two points relative to line l |
| `inside(P, obj)`, `outside(P, obj)` | Relative to a polygon or circle |
| `acute(A, B, C)` | Triangle ABC is acute |
| `obtuse(A, B, C)` | Angle at the first point is obtuse |
| `convex(P1, ..., Pn)` | Polygon is convex |
| `similar(A, B, C, D, E, F)`, `congruent(A, B, C, D, E, F)` | Triangles, vertices in the given order |

**Automatic requirements.** The engine adds these without a statement: all named points are distinct; the vertices of a shape are not collinear; every intersection exists. If one of them fails, the solver treats it like a failed `require`.

## 8. Draw, mark, label, style and view

**Default visibility**

- Every named point is drawn as a dot with its label, unless a `hide` statement names it.
- Base shapes (`triangle()`, `square()`, ...) draw their sides.
- Other lines, rays, segments and circles are drawn only when a `draw` statement names them. A line is clipped to the frame; `draw line(A, B``, extend: 0.2)` gives a short line past A and B, as textbooks do.

**How l****ines ****a****re**** drawn.** A drawn line, segment, ray or side of a shape goes from the farthest named point on it in one direction to the farthest in the other direction, and stops there. Example: if M = AI ∩ DF lies beyond D, line AI is drawn from A to M and segment FD from F to M. Nothing is drawn past these end points. Exceptions: `extend: k` adds a margin of k times the length at both ends; a line with fewer than two named points on it is clipped to the figure box; `reach: false` keeps a segment between its own two points.

**Marks**

| Mark | Example | Draws |
|---|---|---|
| `right_angle(A, B, C)` | `mark right_angle(A, D, B)` | Small square at the middle point |
| `angle_mark(A, B, C)` | `mark angle_mark(B, A, C, arcs: 2, label: "$\alpha$")` | 1–3 arcs at B, optional label |
| `equal(...)` | `mark equal((A, M), (M, B), ticks: 1)` | Same number of ticks on each segment |
| `parallel_marks(...)` | `mark parallel_marks((A, B), (C, D))` | Arrow heads on parallel segments |

**Labels.** `label P` uses automatic placement. `label P at sw` forces one of 8 directions (n, ne, e, se, s, sw, w, nw). `label c_O "(O)"` sets the text; text can hold LaTeX math, e.g. `"$H_a$"`.

**Styles**

| Word | Values |
|---|---|
| Line | `solid` (default), `dashed`, `dotted` |
| Width | `thin`, `normal` (default), `thick` |
| Colour | `color: c1` … `c8` (theme colours that map to TikZ colours on export) |
| Fill | `fill: c1` … `c8`, `opacity: 0.2` (polygons and circles) |

Example: `style dashed segment(O, A); segment(O, B)`.

**View options**

| Option | Values | Default |
|---|---|---|
| `base` | `(B, C)`: BC horizontal, the rest above it | First base shape: its second and third vertices (e.g. BC in triangle ABC) |
| `axes`, `grid` | `on` / `off` | `on` in coordinate programs, else `off` |
| `size` | Width of the exported figure in cm | 8 |
| `margin` | Space around the figure, as a fraction | 0.1 |

## 9. Rules for two-solution operations

Some operations have two answers: `intersect` with a circle, `intersections`, `tangent_points`, `angle_ray` and `tangent_circle`.

**Options for ****intersect**

| Option | Picks the answer that | Example |
|---|---|---|
| `other_than: X` | is not X (second intersection) | `E = intersect(line(A, H), c_O, other_than: A)` |
| `near: X` / `far: X` | is nearer to / farther from X | `T = intersect(d, c_O, near: B)` |
| `on: part` | lies on a ray or segment | `M = intersect(line(A, D), c_O, on: ray(A, D))` |
| `same_side_as: P, wrt: l` | is on the same side of line l as P | `…, same_side_as: A, wrt: line(B, C)` |
| `opposite_to: P, wrt: l` | is on the other side of line l | “D và A nằm khác phía đối với BC” |

**Order of named pairs.** `P, Q = intersections(l, c)`: P comes first along the direction of l. `P, Q = intersections(c1, c2)`: P is on the left of the line from the centre of c1 to the centre of c2. `T1, T2 = tangent_points(P, c)`: T1 is on the left of the ray from P to the centre.

**No option given.** The solver treats each choice as a binary variable. It tries the combinations (all of them up to 6 choices, i.e. 64 cases; a greedy search above that) and keeps the ones where every `require` and every `claim` holds. If several remain, it keeps the one with the best layout score.

**When the user drags a point,** each choice keeps the answer nearest to its last position, so the figure does not jump.

**Special cases.** A line that touches a circle gives one double point (allowed only with `tangent(...)` in the program). No intersection gives `E_NO_INTERSECTION`.

## 10. Validation rules and error codes

Every error is one JSON object. The same text goes to the user and back to the LLM, so it names the statement and says how to fix it.

```json
{ "code": "E_UNKNOWN_OP", "stmt": 4, "line": 5, "text": "H = intersection(line(A, D), line(B, E))",
  "message": "Unknown operation 'intersection'.", "hint": "Did you mean 'intersect'?" }
```

| Code | Stage | Meaning | Goes back to LLM |
|---|---|---|---|
| `E_PARSE` | Parse | Text view or JSON cannot be read | Yes |
| `E_SCHEMA` | Parse | JSON does not match the schema | Yes |
| `E_BAD_NAME`, `E_RESERVED_NAME` | Validate | Name breaks the rules in section 1 | Yes |
| `E_UNDEFINED_NAME` | Validate | Name used before it is defined | Yes |
| `E_DUPLICATE_NAME` | Validate | Name defined twice | Yes |
| `E_UNKNOWN_OP` | Validate | Operation or predicate does not exist; hint gives the nearest name | Yes |
| `E_ARITY` | Validate | Wrong number of arguments | Yes |
| `E_TYPE` | Validate | Wrong argument type, e.g. a point where a line is needed | Yes |
| `E_OUTPUT_COUNT` | Validate | Number of names on the left does not match the result, e.g. `A, B = triangle()` | Yes |
| `E_BAD_OPTION` | Validate | Unknown option or wrong value | Yes |
| `E_NOT_IMPLEMENTED` | Validate | Reserved tier 2 or 3 operation that is not built yet | No: show to user |
| `E_NO_INTERSECTION` | Construct | Objects do not meet | Yes |
| `E_DEGENERATE` | Construct | Points coincide, or vertices are collinear | Yes |
| `E_NOT_ON` | Construct | Point must be on an object but is not, e.g. `tangent_at` | Yes |
| `E_UNSAT` | Solve | The `require` conditions cannot all hold; lists the 3 worst | Yes |
| `E_CLAIM_FALSE` | Verify | A `claim` is false in the solved figure; gives its value | Yes |
| `E_TIMEOUT` | Solve | Solver stopped after the time limit (default 3 s) | No: show to user |

**Order of checks.** Parse → validate all statements (collect all errors, not only the first) → construct → solve → verify. The engine stops at the first stage that has errors.

## 11. Worked examples

These three examples also go into the LLM prompt as few-shot examples.

### Example 1: grade 9, Vietnamese

**Problem.** Cho tam giác ABC nhọn (AB < AC) nội tiếp đường tròn (O). Các đường cao AD, BE, CF cắt nhau tại H. Gọi M là trung điểm của BC. a) Chứng minh tứ giác BCEF nội tiếp. b) Chứng minh OA ⊥ EF. c) Chứng minh AH = 2OM.

```text
# Cho tam giác ABC nhọn (AB < AC) nội tiếp đường tròn (O)
A, B, C = triangle()
require acute(A, B, C)
require lt(len(A, B), len(A, C))
O = circumcenter(A, B, C)
c_O = circumcircle(A, B, C)
# Các đường cao AD, BE, CF cắt nhau tại H
D = foot(A, line(B, C))
E = foot(B, line(C, A))
F = foot(C, line(A, B))
H = orthocenter(A, B, C)
# M là trung điểm của BC
M = midpoint(B, C)
# a), b), c)
claim concyclic(B, C, E, F)
claim perpendicular(line(O, A), line(E, F))
claim eq(len(A, H), 2*len(O, M))
draw c_O; segment(A, D); segment(B, E); segment(C, F); segment(E, F); segment(O, A); segment(O, M)
style dashed segment(O, A); segment(O, M)
mark right_angle(A, D, B); right_angle(B, E, C); right_angle(C, F, A)
label c_O "(O)"
```

How the text maps to the program:

1. “tam giác ABC” is a base shape, so `triangle()` makes three free points and draws the sides.
2. “nhọn” and “AB < AC” are not constructions; they limit the shape, so they become `require` statements. The solver moves A, B, C until both hold.
3. “nội tiếp đường tròn (O)” defines both the centre O and the circle `c_O`, which is the name for “(O)”.
4. Each “đường cao” gives a foot point. H can use `orthocenter` (exact) instead of intersecting two altitudes.
5. Each “chứng minh” becomes a `claim`. The engine checks all three in the solved figure. If one is false, the LLM probably misread the problem.
6. The `draw`, `style`, `mark` and `label` lines make the figure look as in a textbook: auxiliary segments are dashed, and the right angles are marked.

### Example 2: coordinate geometry, English

**Problem.** In the plane Oxy, let A(1; 3), B(−2; −1), C(4; −1) and the line d: x − y + 1 = 0. a) Find the foot H of the altitude from A in triangle ABC. b) Find the point M on d such that MA = MB.

```text
A = point_xy(1, 3)
B = point_xy(-2, -1)
C = point_xy(4, -1)
d = line_eq(1, -1, 1)
H = foot(A, line(B, C))
M = intersect(d, perp_bisector(A, B))
draw polygon(A, B, C); d; segment(A, H); segment(M, A); segment(M, B)
style dashed segment(M, A); segment(M, B)
mark right_angle(A, H, B)
mark equal((M, A), (M, B), ticks: 1)
```

1. Points with coordinates use `point_xy`, so this is a coordinate program: the axes show and nothing is rotated.
2. A, B, C are fixed points, not a base shape, so the triangle sides need `draw polygon(A, B, C)`.
3. “M on d with MA = MB” has an exact construction: M is on the perpendicular bisector of AB. The LLM may also write `M = point_on(d)` with `require eq(len(M, A), len(M, B))`; both are valid, but the exact form is faster and preferred.

### Example 3: olympiad (IMO 2008 Problem 1, paraphrased)

**Problem.** Let H be the orthocentre of an acute triangle ABC. The circle with centre at the midpoint of BC that passes through H meets line BC at A1 and A2. B1, B2 on line CA and C1, C2 on line AB are defined in the same way with the midpoints of CA and AB. Prove that the six points A1, A2, B1, B2, C1, C2 are concyclic.

```text
A, B, C = triangle()
require acute(A, B, C)
H = orthocenter(A, B, C)
M_a = midpoint(B, C)
M_b = midpoint(C, A)
M_c = midpoint(A, B)
A1, A2 = intersections(line(B, C), circle(M_a, H))
B1, B2 = intersections(line(C, A), circle(M_b, H))
C1, C2 = intersections(line(A, B), circle(M_c, H))
claim concyclic(A1, A2, B1, B2, C1, C2)
draw line(B, C, extend: 0.3); line(C, A, extend: 0.3); line(A, B, extend: 0.3)
draw circle(M_a, H); circle(M_b, H); circle(M_c, H); circumcircle(A1, A2, B1)
style dashed circle(M_a, H); circle(M_b, H); circle(M_c, H)
```

1. “Defined in the same way” must be written out three times; the DSL has no loops.
2. `intersections` names both points at once. Their order follows section 9, and the claim holds for any order.
3. The six-point circle is drawn through three of its points; the claim checks that the other three are on it too.
4. The sides are drawn as extended lines, because A1, A2 and the other points can lie outside the segments.

## 12. Export mapping

**Rules for both formats**

- Free points, points from the solver, and points from operations with no macro are written as fixed coordinates, rounded to 4 decimals, with a comment that names the operation.
- Objects are written in program order, so the output reads like the construction.
- Every export is compiled in CI. tkz-euclide macro names changed between major versions, so the CI test pins the TeX Live version that the in-browser engine uses.

**tkz-euclide (tier 1)**

| DSL | tkz-euclide |
|---|---|
| Fixed or solved point | `\tkzDefPoint(1.2345,0.5){A}` |
| `midpoint(B, C)` | `\tkzDefMidPoint(B,C) \tkzGetPoint{M}` |
| `foot(A, line(B, C))` | `\tkzDefPointBy[projection=onto B--C](A) \tkzGetPoint{D}` |
| `reflect(P, line(B, C))` | `\tkzDefPointBy[reflection=over B--C](P) \tkzGetPoint{P'}` |
| `mirror(P, O)` | `\tkzDefPointBy[symmetry=center O](P) \tkzGetPoint{Q}` |
| `divide(P, Q, k)` | `\tkzDefPointBy[homothety=center P ratio k](Q) \tkzGetPoint{M}` |
| `intersect(line(A, D), line(B, E))` | `\tkzInterLL(A,D)(B,E) \tkzGetPoint{H}` |
| `intersect(line, circle)`, `intersections(...)` | `\tkzInterLC(A,D)(O,A) \tkzGetPoints{X1}{X2}`; the exporter keeps the point that matches the solved coordinates |
| `intersect(circle, circle)` | `\tkzInterCC(O,A)(P,B) \tkzGetPoints{X1}{X2}` |
| `circumcenter`, `incenter`, `orthocenter`, `centroid` | `\tkzDefTriangleCenter[circum / in / ortho / centroid](A,B,C) \tkzGetPoint{O}` |
| `parallel(P, line(A, B))` | `\tkzDefLine[parallel=through P](A,B) \tkzGetPoint{p}` |
| `perpendicular(P, line(A, B))` | `\tkzDefLine[orthogonal=through P](A,B) \tkzGetPoint{q}` |
| `perp_bisector(A, B)` | `\tkzDefLine[mediator](A,B) \tkzGetPoints{m1}{m2}` |
| `bisector(A, B, C)` | `\tkzDefLine[bisector](A,B,C) \tkzGetPoint{b}` |
| `tangent_at(P, c_O)` | `\tkzDefTangent[at=P](O) \tkzGetPoint{t}` |
| `tangent_points(P, c_O)` | `\tkzDefTangent[from=P](O,A) \tkzGetPoints{T1}{T2}` |
| `incircle(A, B, C)` | `\tkzDefCircle[in](A,B,C) \tkzGetPoint{I} \tkzGetLength{rI}` |
| Draw polygon / segments / line | `\tkzDrawPolygon(A,B,C)` · `\tkzDrawSegments(A,D B,E)` · `\tkzDrawLine[add=0.2 and 0.2](A,B)` |
| Draw circle | `\tkzDrawCircle(O,A)` |
| Marks | `\tkzMarkRightAngle(A,D,B)` · `\tkzMarkAngle[arc=ll](B,A,C)` · `\tkzMarkSegments[mark=\|](A,M M,B)` |
| Points and labels | `\tkzDrawPoints(A,B,C)` · `\tkzLabelPoints[above](A)` |
| `dashed`, `thick`, colour | Options in brackets, e.g. `\tkzDrawSegments[dashed](O,A)` |

**Plain TikZ (all tiers)**

| DSL | TikZ |
|---|---|
| Every point | `\coordinate (A) at (1.2345,0.5);` |
| Polygon, segment | `\draw (A) -- (B) -- (C) -- cycle;` |
| Line with `extend` | `\draw ($(A)!-0.2!(B)$) -- ($(B)!-0.2!(A)$);` (library `calc`) |
| Circle | `\draw (O) circle (2.1234);` |
| Right angle, angle arc | `\pic[draw] {right angle = A--D--B};` · `\pic[draw, angle radius=4mm] {angle = B--A--C};` (library `angles`) |
| Equal ticks | Short segments computed by the exporter at each midpoint |
| Label | `\node[above] at (A) {$A$};` |

## 13. Open design questions

Each item has a default in this draft. Change it before phase 3 if you disagree.

| # | Question | Default in this draft |
|---|---|---|
| 1 | Multi-part problems (a, b, c) that add new points in later parts: one figure or one per part? | One figure with all parts; a later version can show parts step by step |
| 2 | “Tính …” (compute) problems: add a `find` statement that shows a measured value on the canvas, e.g. `find angle(B, O, C)`? | Not in v1; add in v1.1 |
| 3 | Moving points (“khi M di chuyển trên cung BC”): slider only, or also draw the locus? | Slider only; locus in tier 2 |
| 4 | Base shapes draw their sides automatically. | Yes |
| 5 | All named points must be distinct (automatic requirement). | Yes |
| 6 | Circle names: `c_O` in JSON, `(O)` in the text view and as the label. | Yes |
| 7 | Point names must start with a capital letter (no lowercase point names). | Yes |
| 8 | Auxiliary lines (“kẻ thêm”) dashed by default, or only when the LLM adds `style dashed`? | Only with `style`; the prompt tells the LLM to dash auxiliary lines |

## 14. Version 1.1: additions from the training set

The 70 training problems from “Một số đề ôn tập thi chuyên – Tập 1” (2026) were checked against v1. v1 draws the figure of 62 of them, and 36 can be written in full (every condition and claim). Most gaps are about answers and conditions, not about drawing. Parts and `find` are now in the language, so open questions 1 and 2 in section 13 are closed.

**Gaps found (training set, 70 problems)**

| Gap | Type | Problems | Count |
|---|---|---|---|
| Compute a value (“Tính …”, “Xác định …”) | Missing | G06 G09 G14 G16 G17 G26 G27 G29 G31 G40 G41 G51 G55 G56 G66 G85 | 16 |
| Min or max over a moving point | Missing | G12 G15 G36 G51 G55 G56 G66 G71 G72 | 9 |
| Shape predicates (parallelogram, rhombus, square, rectangle, isosceles) | Convenience; missing for isosceles with no apex given | G18 G19 G24 G72 G73 G75 G80 G87 | 8 |
| Negation (“không cân”, “AB ≠ AC”, “không đi qua tâm”) | Missing | G03 G37 G60 G68 G75 G80 | 6 |
| Power `^` (SI², 2R², m²) | Convenience | G02 G15 G28 G35 G67 | 5 |
| Invariant as a point moves (fixed line, fixed circle, fixed point) | Missing | G11 G39 G68 G69 | 4 |
| Point equality (“I là trực tâm”, “G là trung điểm”) | Convenience | G04 G07 G11 G12 | 4 |
| Parabola (Oxy) | Missing | G28 G36 G41 G71 | 4 |
| Axes as lines | Convenience | G06 G27 G36 | 3 |
| Cyclic quadrilateral base shape | Convenience | G17 G23 G45 | 3 |
| Ray between two rays (“tia Mx nằm giữa hai tia MA, MO”) | Convenience | G03 G34 G50 | 3 |
| Parts with their own conditions | Missing in G64 (part a and part b conflict); convenience in G19, G52 | G19 G52 G64 | 3 |
| Midpoint of an arc (“điểm chính giữa cung”) | Convenience | G14 G63 | 2 |
| Shaded regions (arcs, sectors) | Missing | G29 G85 | 2 |
| Semicircle, major arc | Convenience | G11 G39 | 2 |
| One tangent point, circle tangent to a line at a point | Convenience | G22 G62 | 2 |
| `max`, `min` of numbers | Missing | G08 | 1 |
| Internal or external tangency | Missing | G24 | 1 |

### 14.1 New statements

| Statement | Example | Meaning |
|---|---|---|
| `find` | `find len(M, N)` · `find area(O, M, N)/R^2` · `find circumcenter(B, D, O)` | Compute and show a number or a point. It changes nothing in the figure. |
| `optimize` | `optimize min len(M, A) + len(M, B) over M` | Search the free parameter of the named point(s) or `param` for the minimum or maximum. The canvas shows the figure at the optimum and the value. Several names allowed: `over B, C`. |
| `part` | `part a:` … `part b:` | Statements before the first `part` are common. Each part adds its own objects, `require` and `claim`. A part’s `require` applies only in that part, so each part can have its own figure. Objects are cumulative: a later part can use objects of earlier parts. |
| Invariant claims | `claim on_fixed_line(I) over N` · `claim on_fixed_circle(K) over A` · `claim fixed_point(circumcenter(D, E, F)) over C` · `claim constant(len(C, D)/len(C, E)) over D` | The engine moves the named point through about 20 positions and checks the property. The canvas can draw the trace of the point as a dotted path. |

### 14.2 New predicates and numbers

| Item | Meaning |
|---|---|
| `not(p)`, `ne(a, b)` | Negation; `ne(len(A, B), len(A, C))` for AB ≠ AC |
| `scalene(A, B, C)` | “Tam giác không cân” |
| `coincide(P, Q)` | Two points are the same, e.g. `claim coincide(I, orthocenter(S, A, M))` |
| `inside_angle(P, A, O, B)` | P is inside angle AOB (so ray OP is between rays OA and OB) |
| `is_isosceles(A, B, C)` with optional `apex: A` | Two equal sides; without `apex`, any vertex |
| `is_right_isosceles(A, B, C)` | Right angle and two equal legs at the first point |
| `is_equilateral`, `is_parallelogram`, `is_rectangle`, `is_rhombus`, `is_square` | Shape checks, vertices in order |
| `tangent(a, b, internal: true)` | Internal tangency of two circles; `internal: false` for external |
| `a ^ b`, `max(...)`, `min(...)` | Power, maximum, minimum |
| `slope(l)`, `y_intercept(l)` | Tier C numbers for a line |

### 14.3 New operations

| Operation | Tier | Returns | Meaning |
|---|---|---|---|
| `A, B, C, D = cyclic_quad()` | 1 | 4 Points | Convex quadrilateral inscribed in a circle |
| `semicircle(P, Q)` | 1 | Arc | Half circle with diameter PQ, on the left of P→Q; option `same_side_as: X` |
| `arc_midpoint(c, P, Q)` | 1 | Point | Midpoint of an arc PQ; options `contains: X`, `minor: true`, `major: true` |
| `arc(c, P, Q, major: true)` | 1 | Arc | Major arc (`minor: true` already exists) |
| `tangent_point(P, c)` | 1 | Point | One tangent point from P; options as `intersect` (`other_than: D`) |
| `circle_tangent_at(P, l, Q)` | 1 | Circle | Circle tangent to line l at P and through Q |
| `axis_x()`, `axis_y()` | C | Line | The axes Ox and Oy |
| `parabola(a, b, c)` | C | Curve | y = ax² + bx + c; works with `point_on`, `intersect`, `intersections` and `draw` |
| `point_at_x(obj, x)` | C | Point | Point on a line or curve with abscissa x |
| `sector(c, P, Q)`, `segment_region(c, P, Q)` | 1 | Region | Circular sector; region between a chord and its arc |
| `region(item1, item2, ...)` | 1 | Region | Closed region bounded by segments and arcs in order |
| `difference(r1, r2)` | 1 | Region | r1 without r2, e.g. a paper fan |

Regions are drawn with `draw` and `style fill: c2, opacity: 0.3`, and `area(region)` gives their area.

**Still out of scope after this check:** 3D figures, and problems where the figure is only in the picture (“xem hình” with no data in the text).

### 14.4 Test on 3 random test problems

G46, G58 and G59 (seeded random pick from the test set) were written in v1.1 and drawn by a Python prototype engine that read only the DSL. Every `require` and `claim` held (numeric error below 1e−14), and the `optimize` and `find` results were correct: G46 gives x = 0.25 with minimum area 0.375 (checked by hand), and G58 gives the centre as the midpoint of AO and the maximum area 6√3 at BH = 1.5.

Lessons for the engine and the prompt:

- **Coincident points at an optimum.** At the optimum of G58, D and G are the same point. The renderer now draws one dot with the label “G ≡ D”.
- **Layout margins.** Strict inequalities need a margin (8%), and named points must stay at least 12% of the figure size apart. Without these, a near-isosceles triangle crowds the labels (first G59 attempt).
- **Floating points.** In the first G58 program, K was on line AH but no drawn object showed that line. Add a lint warning `W_FLOATING_POINT` when a named point is on no drawn object, and tell the LLM in the prompt to draw every line that defines a point.
- **Labels on lines.** A label must avoid both directions of an extended line through the point, not only the segment.

After review, one more rule was added (section 8): a drawn line goes only between the two farthest named points on it. In the first G59 figures, line AI stopped near I and did not reach N and M, and segment FD did not reach M. The `extend` options in the G59 program were removed.

## 15. Version 1.2: additions from the olympiad training set

Source: “Hình học chọn đội tuyển VMO 2026–2027” (Nguyễn Đăng Khoa, 2026): 57 problems from 31 provinces, split 80:20 by type (seed 2026) into 46 training and 11 test problems. The 46 training problems were checked against v1.1, with the reserved tier 2 and tier 3 operations of section 6 counted as part of the language.

- 20 of 46 need nothing outside tier 1 and v1.1.
- 27 of 46 can be written in full with tier 1 and v1.1 only (some with a workaround).
- 32 of 46 can be written in full when the reserved operations are counted.
- All 46 figures can be drawn with tier 1 and v1.1. The gaps are in the claims, mostly fixed points, not in the drawing.

| Gap | Type | Problems | Count |
|---|---|---|---|
| Line or circle through a fixed point as something moves (“luôn đi qua một điểm cố định”) | Missing | V18 V19 V28 V30 V32 V33 V38 V49 V51 | 9 |
| Moving line through a point (“đường thẳng d thay đổi qua I”) | Convenience: line(I, point_on(c_O)) | V18 V30 V46 V57 | 4 |
| Arc that does not contain a point (“cung PQ không chứa A”) | Missing; workaround: point_on(c) with require opposite_side | V02 V30 V57 | 3 |
| radical_axis, power | Reserved tier 3 | V03 V51 V54 | 3 |
| excenter, excircle | Reserved tier 2; workaround: two external bisectors | V10 V21 V27 | 3 |
| reflect_obj (a line in a line) | Reserved tier 2; workaround: reflect two points | V21 V27 V30 | 3 |
| Fourth vertex of a parallelogram (“dựng hình bình hành PEKF”) | Convenience: mirror(P, midpoint(E, F)) | V05 V17 V56 | 3 |
| Three circles through one point | Convenience: intersect two, claim on the third | V05 V23 V37 | 3 |
| “Concurrent or parallel”, “concyclic or collinear” | Missing | V13 V39 | 2 |
| Choose one common tangent (“tiếp tuyến chung gần B hơn”) | Missing; also needs reserved ext_tangents | V14 | 1 |
| A claim for every position (∠BAC ≠ 60° for every A) | Missing | V49 | 1 |
| Euler line; isogonal lines; radical centre; equilateral triangle on a side | Convenience | V39; V43; V54; V54 | 1 each |

### 15.1 New claims and predicates

| Item | Example | Meaning |
|---|---|---|
| passes_fixed_point(obj) over X | claim passes_fixed_point(line(P, D)) over D · claim passes_fixed_point(circumcircle(O, C, D), other_than: O) over A | The line or circle goes through one point for every position of X. The engine samples about 20 positions and intersects the objects. Option or_parallel: true also accepts lines that are all parallel (V51). |
| F = fixed_point_of(obj) over X | J = fixed_point_of(line(Q, S)) over A | The fixed point itself, so the figure can draw and label it. E_CLAIM_FALSE if there is none. |
| claim p over X | claim ne(angle(B, A, C), 60) over A | Any predicate, checked at every sampled position |
| concurrent(..., or_parallel: true) |  | All lines through one point, or all parallel |
| concyclic(..., or_collinear: true) |  | All points on one circle or on one line |
| common_point(c1, c2, c3, other_than: F) |  | Three circles share a point other than F |
| isogonal_lines(l1, l2, A, O, B) |  | l1 and l2 go through O and are symmetric about the bisector of angle AOB |

### 15.2 New options

| Option | Applies to | Meaning |
|---|---|---|
| excludes: X | arc, arc_midpoint, point_on(arc(...)) | The arc that does not contain X |
| near:, far:, other_than:, same_side_as: | ext_tangent(c1, c2), int_tangent(c1, c2) (new forms that give one line) | Choose one common tangent by the rules of section 9. ext_tangents and int_tangents still give both. |

### 15.3 New operations (convenience)

| Operation | Returns | Meaning | Same as |
|---|---|---|---|
| line_through(P) | Line | Line through P with a free direction (1 parameter) | line(P, point_on(c)) |
| parallelogram_vertex(A, B, C) | Point | D such that ABCD is a parallelogram | mirror(B, midpoint(A, C)) |
| equilateral_point(A, B, opposite_to: C) | Point | Third vertex of an equilateral triangle on AB | intersect(circle(A, B), circle(B, A), opposite_to: C, wrt: line(A, B)) |
| radical_center(c1, c2, c3) | Point | Radical centre | intersect(radical_axis(c1, c2), radical_axis(c2, c3)) |
| euler_line(A, B, C) | Line | Euler line | line(orthocenter(A, B, C), circumcenter(A, B, C)) |

### 15.4 Build order for reserved operations

The training set needs radical_axis and power (3 problems), excenter and excircle (3), reflect_obj (3) and the common tangents (1). Build them in this order, before the other tier 2 and tier 3 operations.

### 15.5 Test on 3 random olympiad test problems

V40 (21.1 Ninh Bình), V47 (24.2 Quảng Ninh) and V55 (29.3 Thanh Hóa) were picked at random from the test set (seed 19122026), written in v1.2, and drawn by the prototype engine from the DSL only. Every require and claim held, with numeric error below 1e−13:

| Problem | What was checked | Result |
|---|---|---|
| V40 | AH, TL, SK concurrent; U = KL ∩ ST on a fixed line as X moves | Both hold. The fixed line is BC (14 positions of X). |
| V47 | AG = AL = (AB² + AC² − BC²)/(AB + AC); QS through a fixed point as A moves | All hold. fixed_point_of draws the point J (10 positions of A). |
| V55 | G, T, H, I concyclic; (DJK) tangent to (GHI) | Both hold. The engine found H ≡ O₁, which the statement does not say. |

Negative controls: the checker reports false invariants as false. “K on a fixed line” in V40 gives error 0.11 (K is on a fixed circle), and “GL through a fixed point” in V47 gives error 0.012.

Lessons for the engine and the prompt:

- **tangent_circle needs its options.** Section 6 says only “option which”. V55 needs the A-mixtilinear incircle, so the options are now: internal: c or external: c for each circle argument; inside_angle: (B, A, C) for two lines; near: P if more than one circle remains.
- **Invariant sampling.** Skip positions where a require fails or two named points almost coincide. V40 kept 14 of 25 positions and V47 kept 10. Use about 60 positions, report the count, and treat fewer than 6 positions as a failed check.
- **Trivial fixed points.** In V47, “line GS through a fixed point” is true only because S is on CG, so the line always goes through C. Add a lint warning W_TRIVIAL_INVARIANT when the fixed point is a named fixed point of the figure.
- **Exact constructions.** ∠CAX = ∠BAY is written as an exact construction: AY is the reflection of AX in the bisector of angle A. With a require on the angles, the moving-point check would need a new solve at each position. The prompt should prefer exact constructions; isogonal_lines (15.1) helps here.
- **Layout.** The free vertex of the base triangle goes above the base (the first V40 figure had A below BC). Points that the engine computes after the solve (J in V47) are not in the layout step, so J and O overlap. Labels of such points need their own placement pass.
- **Names.** A digit in a point name is a subscript (O1 is shown as O₁). Label text with an underscore must be in math mode, for example `label c_O1 "$(O_1)$"`. Add a lint warning W_LABEL_MATH.

## 16. Version 1.3: built operations and the triangle-centre library

The prototype engine now has every operation of sections 4 to 6 and every v1.2 item, except parabola and shaded regions (E_NOT_IMPLEMENTED). Triangle centres, lines and circles also have their own operations. The library trigeo computes them from the vertex coordinates with closed-form formulas: barycentric coordinates, line intersections and square roots, with no solver. It exists twice with the same functions: trigeo.py for the prototype and trigeo.ts for the tool (names in camelCase, e.g. humptyPoint).

### 16.1 Rules

- A vertex operation acts at the first vertex: humpty_point(A, B, C) is the A-Humpty point and excenter(A, B, C) is the excentre opposite A. For B, rotate the arguments: humpty_point(B, C, A).
- bisector(P, V, Q) and ext_bisector(P, V, Q) have the vertex in the middle, as in section 4.
- “Đường tròn Euler” and “đường tròn Feuerbach” both mean the nine-point circle: nine_point_circle has the aliases euler_circle and feuerbach_circle. The Feuerbach point is where the incircle touches it.
- When an object does not exist (Steiner point of an isosceles triangle, Euler line of an equilateral triangle, isogonal conjugate of a point on a sideline), the operation gives E_DEGENERATE.
- etc(n, A, B, C) gives a centre by its number in Kimberling’s Encyclopedia of Triangle Centers: n = 1–11, 13–18, 20, 21, 40, 54, 98, 99, 181, 970.

### 16.2 Points

| Operation | ETC | Definition |
|---|---|---|
| centroid, incenter, circumcenter, orthocenter | X1–X4 | As in section 4 |
| nine_point_center (euler_center) | X5 | Midpoint of O and H |
| symmedian_point (lemoine_point) | X6 | Common point of the symmedians; barycentrics a² : b² : c² |
| gergonne_point | X7 | Cevians to the incircle touch points |
| nagel_point | X8 | Cevians to the excircle touch points |
| mittenpunkt | X9 | Lines from the excentres to the side midpoints |
| spieker_center | X10 | Incentre of the medial triangle; midpoint of I and the Nagel point |
| feuerbach_point | X11 | Incircle touches the nine-point circle |
| ex_feuerbach_point(A, B, C) | – | Excircle opposite A touches the nine-point circle |
| fermat_point, option second: true | X13, X14 | Lines to the apexes of the outer (inner) equilateral triangles |
| isodynamic_point, option second: true | X15, X16 | Isogonal conjugates of X13, X14 |
| napoleon_point, option second: true | X17, X18 | Lines to the centres of the outer (inner) equilateral triangles |
| de_longchamps_point | X20 | Reflection of H in O |
| schiffler_point | X21 | Common point of the Euler lines of ABC, IBC, ICA, IAB |
| bevan_point | X40 | Circumcentre of the excentral triangle |
| kosnita_point | X54 | Isogonal conjugate of X5 |
| tarry_point, steiner_point | X98, X99 | X99 is on the circumcircle and the Steiner ellipse; X98 is its antipode |
| brocard_point, option second: true | – | ∠PAB = ∠PBC = ∠PCA (second: ∠PAC = ∠PBA = ∠PCB) |
| apollonius_point, apollonius_center | X181, X970 | Touch points of the Apollonius circle; its centre |
| humpty_point(A, B, C) | – | A-Humpty: on the A-median and on (BHC); circles through A tangent to BC at B and at C meet here |
| dumpty_point(A, B, C) | – | A-Dumpty: on the A-symmedian and on (BOC); midpoint of the symmedian chord |
| isogonal(P, A, B, C), isotomic(P, A, B, C) | – | Conjugates of any point P (not on a sideline) |
| excenter(A, B, C) | – | Excentre opposite A |

### 16.3 Lines, circles and triangles

| Kind | Operations |
|---|---|
| Lines | bisector, ext_bisector, perp_bisector, median(A, B, C), altitude(A, B, C), symmedian(A, B, C), euler_line, brocard_axis, simson_line(P, A, B, C) |
| Circles | circle_through(P, Q, R) (= circumcircle), incircle, excircle(A, B, C), nine_point_circle (euler_circle, feuerbach_circle), spieker_circle, brocard_circle, pedal_circle(P, A, B, C), polar_circle (obtuse only), mixtilinear_incircle(A, B, C), mixtilinear_excircle(A, B, C) |
| Apollonius circles | apollonius_circle(A, B, C): XB/XC = AB/AC, through A and the feet of both bisectors · apollonius_circle(P, Q, k): XP/XQ = k · apollonius_circle_ex(A, B, C): touches the three excircles |
| Triangles (3 points) | medial_triangle, antimedial_triangle, orthic_triangle, intouch_triangle (contact_triangle), extouch_triangle, excircle_touch(A, B, C), excentral_triangle, tangential_triangle, pedal_triangle(P, …), cevian_triangle(P, …), anticevian_triangle(P, …) |

### 16.4 Notes on the built reserved operations

- tangent_circle(a, b, c) works for any three lines or circles and is solved in closed form. Lines give linear equations, the differences of the circle equations are linear, and one quadratic remains. Options: internal / external / contains: c, inside_angle: (B, A, C), same_side_as, near. Without options it gives E_AMBIGUOUS with the number of answers.
- ext_tangent and int_tangent give one common tangent and take the section 9 options. ext_tangents and int_tangents give both.
- rotate, translate, homothety and reflect_obj work on points, lines, segments, rays, circles, arcs and polygons.
- Moving objects in over: points made with point_on, lines made with line_through, and numbers made with param.

### 16.5 Tests

- trigeo.py: 21 property checks on 300 random triangles (226 obtuse). Each object is checked by a definition that does not use its formula. For example, the Schiffler point is checked on four Euler lines, and the Humpty point on the median, on (BHC) and on both tangent circles. Largest error: 6.5e−12 of the triangle size.
- trigeo.ts: the same 61 functions on 50 triangles (3,038 values) agree with trigeo.py; largest difference 1.6e−12.
- DSL: 18 programs with 105 claims cover the new operations, and 4 error cases give the expected codes. The six earlier test problems (G46, G58, G59, V40, V47, V55) still pass.
