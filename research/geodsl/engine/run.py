"""Run the prototype engine on .geo files and build a report (figures + checks).
Usage: python3 run.py ../dsl/G46.geo ../dsl/G58.geo ../dsl/G59.geo
Only the .geo files are read; the original problem statements are not used.
"""
import sys, os, math, json
import numpy as np
from geo import parse, Model, solve, check_claims, run_optimize, GeoError, norm, Circle, Line
from render import tikz_figure
import ext  # registers the extra operations

def fmt(v):
    if isinstance(v, np.ndarray): return f"({v[0]:.4f}, {v[1]:.4f})"
    return f"{v:.6f}"

def identify(model, env, p):
    names = {k: v for k, v in env.items() if isinstance(v, np.ndarray) and k[0].isupper()}
    for k, q in names.items():
        if norm(p - q) < 1e-6: return f"point {k}"
    ks = sorted(names)
    for i, a in enumerate(ks):
        for b in ks[i + 1:]:
            if norm(p - (names[a] + names[b]) / 2) < 1e-6: return f"midpoint of {a}{b}"
    return "no named point"

def expr_text(e):
    if isinstance(e, float): return f"{e:g}"
    if isinstance(e, str): return e
    op, a = e['op'], e['args']
    inf = {'add': '+', 'sub': '-', 'mul': '*', 'div': '/', 'pow': '^'}
    if op in inf:
        prec = {'add': 1, 'sub': 1, 'mul': 2, 'div': 2, 'pow': 3}
        def wrap(x, right=False):
            t = expr_text(x)
            if isinstance(x, dict) and x['op'] in prec and (prec[x['op']] < prec[op] or (right and prec[x['op']] == prec[op] and op in ('sub', 'div'))):
                return f"({t})"
            return t
        sep = f" {inf[op]} " if op in ('add', 'sub') else inf[op]
        return f"{wrap(a[0])}{sep}{wrap(a[1], True)}"
    if op == 'pair': return f"({a[0]}, {a[1]})"
    s = ', '.join(expr_text(x) for x in a)
    if e.get('opts'): s += ', ' + ', '.join(f"{k}: {expr_text(v)}" for k, v in e['opts'].items())
    return f"{op}({s})"

def run(path, seed=1):
    src = open(path, encoding='utf-8').read()
    model = Model(parse(src))
    parts = model.parts or [None]
    last = parts[-1]
    theta, env_last = solve(model, last, seed=seed)
    figs, rows = [], []
    for part in parts:
        own_req = [s for s in model.stmts if s['kind'] == 'require' and s['part'] == part and part is not None]
        th = theta
        if own_req:
            th, _ = solve(model, part, seed=seed)
        env = model.evaluate(th, part, post=True)
        # claims of this part
        ghost_figs = []
        for s, err, ok, info in check_claims(model, part, env, th):
            txt = expr_text(s['expr']) + (f" over {s['over'][0]}" if 'over' in s else '')
            val = f"error {err:.1e}" + (f" ({info['n']} positions)" if info else '')
            rows.append(dict(part=part, kind='claim', text=txt, value=val, ok=ok))
            if info and info.get('n', 0) >= 6:
                ex = []
                if 'objs' in info:
                    objs = info['objs']; step = max(1, len(objs) // 7)
                    ex += [dict(kind='ghost_line' if isinstance(ob, Line) else 'ghost_circle', obj=ob) for ob in objs[::step]]
                if 'line' in info: ex.append(dict(kind='trace_line', obj=info['line']))
                if 'pts' in info: ex.append(dict(kind='trace_pts', obj=info['pts']))
                ghost_figs.append((f"part {part}: {txt.split('(')[0]} at {info['n']} positions of {s['over'][0]}", ex))
        opts = [s for s in model.stmts if s['kind'] == 'optimize' and s['part'] == part]
        finds = [s for s in model.stmts if s['kind'] == 'find' and s['part'] == part]
        env_fig, caption = env, f"part {part}" if part else "figure"
        figs.append((caption, tikz_figure(model, env, part)))
        for cap, ex in ghost_figs:
            figs.append((cap, tikz_figure(model, env, part, extras=ex, highlight=False)))
        for s in opts:
            v, th_opt, curve = run_optimize(model, part, th, s)
            env_fig = model.evaluate(th_opt, part)
            rows.append(dict(part=part, kind='optimize', text=f"{s['sense']} {expr_text(s['expr'])} over {', '.join(s['over'])}", value=fmt(v), ok=True))
            figs.append((f"{'part ' + part if part else 'figure'}: at the optimum", tikz_figure(model, env_fig, part)))
        for s in finds:
            v = model.ev(s['expr'], env_fig)
            extra = f"; {identify(model, env_fig, v)}" if isinstance(v, np.ndarray) else ''
            rows.append(dict(part=part, kind='find', text=expr_text(s['expr']), value=fmt(v) + extra, ok=True))
    # require check at the final layout
    from geo import pred_value
    for s in model.stmts:
        if s['kind'] == 'require':
            e, i = pred_value(model, s['expr'], env_last)
            err = max([abs(x) for x in e] + [max(0, x) for x in i] + [0.0])
            rows.insert(0, dict(part=s['part'], kind='require', text=expr_text(s['expr']), value=f"error {err:.1e}", ok=err < 1e-9))
    return src, figs, rows

if __name__ == '__main__':
    results = {}
    for p in sys.argv[1:]:
        name = os.path.splitext(os.path.basename(p))[0]
        src, figs, rows = run(p)
        results[name] = dict(src=src, figs=figs, rows=rows)
        print('=' * 20, name)
        for r in rows: print(f"  [{r['part'] or '-'}] {r['kind']:8s} {r['text']:<55s} -> {r['value']}  {'OK' if r['ok'] else 'FAIL'}")
        os.makedirs('out', exist_ok=True)
        for i, (cap, tz) in enumerate(figs):
            open(f"out/{name}_{i}.tikz", 'w').write(tz)
    json.dump({k: dict(src=v['src'], figs=v['figs'], rows=v['rows']) for k, v in results.items()}, open('out/results.json', 'w'), ensure_ascii=False, indent=1)
