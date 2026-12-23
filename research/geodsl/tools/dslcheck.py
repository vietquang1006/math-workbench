"""Check GeoDSL programs with the engine.

Score: 0 = does not parse / validate, 1 = parses but cannot be built or solved,
       2 = built and solved but a claim is false, 3 = every claim holds.

Library:  check_source(src) -> dict(score, error, rows, seconds)
CLI:      python tools/dslcheck.py labels/*.geo --jobs 2 --timeout 300 --out labels_status.json
"""
import sys, os, json, time, argparse, glob
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'engine'))
import numpy as np
import geo, ext  # noqa: F401  (ext registers the extra operations)
from geo import parse, Model, solve, check_claims, run_optimize, GeoError

def check_source(src, seed=1, tries=None):
    t0 = time.time(); out = dict(score=0, error=None, rows=[])
    try:
        model = Model(parse(src))
    except GeoError as e:
        out['error'] = f"{e.code}: {e}"; out['seconds'] = time.time() - t0; return out
    except Exception as e:  # parser bug or bad syntax
        out['error'] = f"E_PARSE: {type(e).__name__}: {e}"; out['seconds'] = time.time() - t0; return out
    out['score'] = 1
    parts = model.parts or [None]; last = parts[-1]
    try:
        kw = {} if tries is None else dict(tries=tries)
        theta, _ = solve(model, last, seed=seed, **kw)
        out['score'] = 2; allok = True
        for part in parts:
            own = [s for s in model.stmts if s['kind'] == 'require' and s['part'] == part and part is not None]
            th = solve(model, part, seed=seed, **kw)[0] if own else theta
            env = model.evaluate(th, part, post=True)
            for s, err, ok, info in check_claims(model, part, env, th):
                out['rows'].append(dict(part=part, line=s.get('line'), err=float(err), ok=bool(ok)))
                allok &= bool(ok)
            for s in model.stmts:
                if s['kind'] == 'optimize' and s['part'] == part: run_optimize(model, part, th, s)
                if s['kind'] == 'find' and s['part'] == part: model.ev(s['expr'], env)
        if allok: out['score'] = 3
        else: out['error'] = 'E_CLAIM_FALSE: ' + '; '.join(f"line {r['line']} error {r['err']:.1e}" for r in out['rows'] if not r['ok'])
    except GeoError as e:
        out['error'] = f"{e.code}: {e}"
    except Exception as e:
        out['error'] = f"E_ENGINE: {type(e).__name__}: {e}"
    out['seconds'] = round(time.time() - t0, 2)
    return out

def _job(path):
    return path, check_source(open(path, encoding='utf-8').read())

def check_files(paths, jobs=2, timeout=300):
    import multiprocessing as mp
    res = {}
    with mp.get_context('spawn').Pool(jobs) as pool:
        pend = {p: pool.apply_async(_job, (p,)) for p in paths}
        for p, h in pend.items():
            try: res[p] = h.get(timeout=timeout)[1]
            except mp.TimeoutError: res[p] = dict(score=0, error='E_TIMEOUT', rows=[])
    return res

if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('files', nargs='+'); ap.add_argument('--jobs', type=int, default=2)
    ap.add_argument('--timeout', type=int, default=300); ap.add_argument('--out')
    a = ap.parse_args()
    paths = sorted(set(f for pat in a.files for f in glob.glob(pat)))
    res = check_files(paths, a.jobs, a.timeout)
    old = json.load(open(a.out)) if a.out and os.path.exists(a.out) else {}
    for p in paths:
        r = res[p]; name = os.path.splitext(os.path.basename(p))[0]
        old[name] = dict(score=r['score'], error=r['error'], seconds=r.get('seconds'), mtime=os.path.getmtime(p))
        print(f"{name:8s} score {r['score']}  {r.get('seconds', '-')!s:>6}s  {r['error'] or 'OK'}")
    if a.out: json.dump(old, open(a.out, 'w'), indent=1, sort_keys=True)
    print(f"{sum(1 for p in paths if res[p]['score'] == 3)} / {len(paths)} programs fully correct")
