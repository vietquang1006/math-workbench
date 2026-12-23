# Labelling rules (decided for this project)

These rules come from the work on the first 50 labels. They add to the language reference. When a rule here and the reference do not agree, follow this file.

## A. The main rule

1. **Translate the statement. Do not solve the problem.** The label must say what the statement says, and nothing more:
   - Write every object, condition and question of the statement.
   - Do not add points, lines or claims that come from a solution (no "kẻ thêm" lines that the statement does not have).
   - Do not write the answer of a "Tính ..." question as a number. Write `find <expression>`. The engine computes the value.
2. **A label is correct only when it means the same as the statement.** Engine score 3 is necessary, but it is not sufficient. A program can run and have true claims, but put a point on the wrong arc. Read the statement again after you write the label.

## B. Names

3. Use the point names of the statement, without change: `A`, `H`, `A1`, `A'`. A digit in a name is shown as a subscript (`O1` → O₁).
4. A circle with centre O is `c_O`, and it gets `label c_O "(O)"`. For other circles use `c_` + the name of the statement: `(O_1)` → `c_O1` with `label c_O1 "$(O_1)$"` (an underscore in a label must be in `$...$`).
5. Lines without a name in the statement are written inline (`line(A, B)`). A line with a name in the statement (`d`, `(d)`, `Δ`) gets a lowercase name: `d = ...`.
6. A helper point that the statement does not name gets a name that is not used, for example `X`, and `hide X`.

## C. Order and structure

7. Write the statements in the order of the problem text. A name must be defined before it is used.
8. Objects of the main statement (before "a)") come first. Each sub-question a), b), c) is one `part a:`, `part b:`, `part c:`. A problem without sub-questions has no `part`.
9. An object that a sub-question adds goes in that part. Later parts can use objects of earlier parts.
10. A part's `require` applies only in that part. Use this when a sub-question adds a condition ("Giả sử AB = 2R ...").
11. Each part ends with its own `draw` line for the new objects.

## D. Free objects and conditions

12. Start from the most general figure that the statement allows. Use free objects: `free_point`, `triangle()`, base shapes (`square()`, `rectangle()`, `cyclic_quad()`, ...), `point_on(obj)`, `line_through(P)`, `param(lo, hi)`.
13. "Cho tam giác ABC" → `A, B, C = triangle()`. Add `require` for every stated condition: `acute(A, B, C)`, `lt(len(A, B), len(A, C))`, `scalene(A, B, C)`, `obtuse`, `angle(...)`, `ne(...)`.
14. "Cho đường tròn (O) ..." → `O = free_point()`, a free point on the circle, `c_O = circle(O, A)`. "đường kính AB" → `A, B` free, `O = midpoint(A, B)`.
15. A given length or angle ("BC = 6 cm", "góc BAC = 60°") → `require eq(len(B, C), 6)` or `require eq(angle(B, A, C), 60)`. Units are not written.
16. A point that moves ("M di động trên ...") → `M = point_on(...)`. The questions about it use `over M`.
17. **Prefer exact constructions to conditions** when the construction is direct:
    - "∠PAF = ∠MAC" → AF is the reflection of AM in the bisector of angle A (or use `isogonal_lines`). Write a short comment.
    - "Tia Mx nằm giữa hai tia MA, MO" → a hidden point `X = point_on(segment(A, O))` and `ray(M, X)`.
    - "Dựng hình bình hành PEKF" → `K = parallelogram_vertex(P, E, F)`.
    A condition with `require` that fixes a point is allowed, but then invariant checks with `over` are slow or fail.
18. Do not add conditions that the statement does not give. If the figure needs a condition to exist (for example, two circles must meet), the engine finds a layout. Add a `require` only when the statement says it, or when a choice is necessary for the figure to exist; then write a comment.

## E. Two possible points

19. When an operation has two answers (`intersect` of a line and a circle, two circles, tangent points, common tangents), choose with an option: `other_than: A`, `near: P`, `far: P`, `same_side_as: X, wrt: line(...)`, `opposite_to: X, wrt: ...`, `contains: X` or `excludes: X` (for arcs), `minor: true`, `major: true`. See reference section 9.
20. "Giao điểm thứ hai" → `other_than:` the first point.
21. "Cung nhỏ", "cung lớn", "cung ... không chứa A", "điểm chính giữa cung ..." → `arc(...)` or `arc_midpoint(...)` with `minor`, `major`, `contains` or `excludes`.
22. If the statement does not say which point, choose the one that the usual figure shows, and write a comment `# choice: ...`.

## F. Questions

23. "Chứng minh ..." → `claim <predicate>`. Write the claim as the statement says it:
    - "tứ giác ... nội tiếp" → `concyclic(...)`; "thẳng hàng" → `collinear`; "đồng quy" → `concurrent`; "song song" → `parallel`; "vuông góc" → `perpendicular`; "tiếp tuyến" / "tiếp xúc" → `tangent`; "đồng dạng" → `similar` (vertices in the order of the statement); "cân" → `is_isosceles(P, Q, R)` with the vertices in the order of the statement, and `apex: X` only when the statement names the apex ("cân tại A"). Without `apex`, the engine accepts any vertex. Do not choose the apex from the engine figure; equalities of lengths, products and angles → `eq(...)`.
24. "Tính ...", "Xác định ...", "Tìm vị trí ..." → `find <expression or point>`. Multiple-choice questions (trắc nghiệm): write the figure and `find` the asked value. Do not write the options A–D. "Hệ thức nào đúng" questions: write the figure only, with no claim.
25. "Tìm giá trị lớn nhất / nhỏ nhất", "Xác định vị trí của M để ... lớn nhất" → `optimize max ... over M` or `optimize min ... over M`, then `find` if a value is asked.
26. "Luôn đi qua một điểm cố định" → `claim passes_fixed_point(obj) over X`; "luôn thuộc một đường cố định" → `claim on_fixed_line(P) over X` or `on_fixed_circle`; "không đổi" → `claim constant(expr) over X`. If the fixed point has a name or must be drawn, also write `J = fixed_point_of(obj) over X`.
27. Coordinate problems (Oxy): use tier C operations (`point_xy`, `line_slope`, `line_eq`, `axis_x`, `axis_y`, `origin`, `param`). Unknown numbers in the statement (m, a, b) are `param(-10, 10)` with `require`, and the question is `find m`.

## G. Drawing

28. Draw what the statement's figure has: always the base polygon (`draw polygon(A, B, C)`, also in short and multiple-choice problems), the circles, every segment and line named in the statement. Draw every line that defines a point, so that no named point floats alone.
29. Draw a line as `line(P, Q)` or `segment(P, Q)`. The renderer cuts a drawn line at the two farthest named points on it. Do not use `extend` options.
30. Add `mark right_angle(...)` for stated right angles and `mark equal(...)` for stated equal lengths, as in the examples. Marks are optional.
31. Add `view base: (B, C)` when the figure has a clear base side (a triangle on BC).

## G2. Right triangles without a vertex

31b. "Tam giác BPC vuông" with no vertex named: there is no predicate for this yet. Choose the vertex, write the claim with `perpendicular(...)`, and add `# choice:` and a line in the notes.

## H. Comments

32. Comments start with `#`. They are removed from the training data, so they cost nothing. Use them for:
    - `# choice: ...` when the statement is not clear and you chose one reading.
    - `# note: ...` for a problem in the statement (a typo, a false claim, a missing condition).
    - a short reason for an exact construction (rule 17).
33. Do not write the solution in comments.

## I. When the statement has a problem

34. A claim that the engine shows is false because of a typo in the book: write the corrected claim only if the correction is clear and certain, and add `# note: book has ..., corrected to ...`. If not certain, leave the claim out and add `# note: claim ... left out, statement is wrong or unclear`. Always also write it in `notes/<id>.md`.
35. A max or min that does not exist (open arc, open segment): keep the `optimize`, add a `# note:`.
36. Never change a correct label only to get engine score 3. If the engine and the statement do not agree, the statement wins: report it in the notes.

## J. UNSUPPORTED problems

37. Mark a problem UNSUPPORTED (in `out/unsupported.json`, with a short reason) when:
    - it needs a parabola, a graph of a function, or a shaded region (`parabola`, `region`, `sector` are not built), or
    - the data is only in the picture ("xem hình", "hình bên") and the text does not give enough to build the figure, or
    - it is not plane geometry, or it is 3D.
38. Do not mark a problem UNSUPPORTED only because it is hard. If only a part needs an unbuilt feature, still mark the whole problem UNSUPPORTED, and say which part in the reason.

## K. English statements

39. Translate each Vietnamese statement into English in `out/en/<id>.txt`.
    - Keep all LaTeX (`$...$`, `\widehat{ABC}`, ...) and all point names without change.
    - Keep the structure: the main statement, then `a) ...`, `b) ...` on new lines.
    - Use normal olympiad English: "Let $ABC$ be an acute triangle with $AB<AC$", "Prove that", "the second intersection", "the midpoint of the arc $BC$ not containing $A$".
    - Translate the statement only. Do not add hints or answers.
40. The DSL label is the same for both languages, so do not write a second label for English.
