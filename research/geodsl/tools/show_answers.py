"""Print the values of every `find` statement in the given programs (after any optimize)."""
import sys, os, glob
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'engine'))
import geo, ext  # noqa
from geo import parse, Model, solve, run_optimize
for f in sorted(set(x for p in sys.argv[1:] for x in glob.glob(p))):
    m = Model(parse(open(f, encoding='utf-8').read())); parts = m.parts or [None]
    th, _ = solve(m, parts[-1], seed=1); out = []
    for part in parts:
        own = [s for s in m.stmts if s['kind'] == 'require' and s['part'] == part and part is not None]
        tp = solve(m, part, seed=1)[0] if own else th
        for s in m.stmts:
            if s['part'] != part: continue
            if s['kind'] == 'optimize':
                r = run_optimize(m, part, tp, s); tp = r[1] if isinstance(r, tuple) else tp
                out.append(f"optimum {r[0] if isinstance(r, tuple) else r:.6g}")
            if s['kind'] == 'find':
                out.append(f"find = {m.ev(s['expr'], m.evaluate(tp, part, post=True)):.6g}")
    if out: print(os.path.basename(f), ' | '.join(out))
