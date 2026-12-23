"""Translate a geometry problem into GeoDSL with your fine-tuned model in Ollama, then check it with the engine.

  ollama create geodsl -f Modelfile                       # once, in the folder with the .gguf and Modelfile
  python inference/translate.py --model geodsl --template prompt_template.txt --problem "Cho tam giác $ABC$ ..."
  python inference/translate.py --model geodsl --template prompt_template.txt --file bai1.txt --k 6

The first sample uses temperature 0, the others 0.7. Each sample is checked by the engine
(score 3 = parses, builds, every claim true); the best one is written to <out>.geo and <out>.tikz.
"""
import argparse, json, os, sys, time, urllib.request
import concurrent.futures as cf
KIT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))  # research/geodsl
sys.path.insert(0, os.path.join(KIT, 'model')); sys.path.insert(0, os.path.join(KIT, 'tools')); sys.path.insert(0, os.path.join(KIT, 'engine'))
from common import SYSTEM_PROMPT, canon_dsl, normalize_text
from dslcheck import check_source

def generate(model, prompt, temperature, host, seed):
    body = dict(model=model, prompt=prompt, raw=True, stream=False,
                options=dict(temperature=temperature, num_predict=1500, seed=seed, stop=['<|im_end|>']))
    req = urllib.request.Request(host + '/api/generate', data=json.dumps(body).encode(), headers={'Content-Type': 'application/json'})
    with urllib.request.urlopen(req, timeout=900) as r:
        return json.loads(r.read())['response']

def render(dsl, path):
    import geo, ext  # noqa
    from geo import parse, Model, solve
    from render import tikz_figure
    m = Model(parse(dsl)); part = (m.parts or [None])[-1]
    th, _ = solve(m, part, seed=1)
    tz = tikz_figure(m, m.evaluate(th, part, post=True), part)
    open(path + '.tikz', 'w', encoding='utf-8').write(tz)
    open(path + '.tex', 'w', encoding='utf-8').write(
        '\\documentclass[border=4pt]{standalone}\n\\usepackage{tikz}\n\\begin{document}\n\\input{' + os.path.basename(path) + '.tikz}\n\\end{document}\n')

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--model', default='geodsl'); ap.add_argument('--host', default='http://localhost:11434')
    ap.add_argument('--problem'); ap.add_argument('--file'); ap.add_argument('--k', type=int, default=4)
    ap.add_argument('--template', default=os.path.join(KIT, 'training', 'prompt_template.txt'))
    ap.add_argument('--out', default='problem'); ap.add_argument('--timeout', type=int, default=120)
    a = ap.parse_args()
    text = a.problem if a.problem else open(a.file, encoding='utf-8').read()
    text = normalize_text(text)
    tmpl = open(a.template, encoding='utf-8').read()
    prompt = tmpl.replace('@@SYS@@', SYSTEM_PROMPT).replace('@@USER@@', text)
    cands = []
    with cf.ProcessPoolExecutor(max_workers=2) as pool:
        for i in range(a.k):
            t0 = time.time()
            out = generate(a.model, prompt, 0.0 if i == 0 else 0.7, a.host, seed=i)
            dsl = canon_dsl(out.replace('<think>', '').replace('</think>', ''))
            fut = pool.submit(check_source, dsl)
            try: res = fut.result(timeout=a.timeout)
            except cf.TimeoutError: res = dict(score=0, error='E_TIMEOUT')
            cands.append((res['score'], -len(dsl), dsl, res))
            print(f'sample {i + 1}: score {res["score"]} ({time.time() - t0:.0f}s)  {res.get("error") or "OK"}', flush=True)
            if res['score'] == 3 and i >= 1: break       # two samples are enough when one is fully correct
    best = max(cands, key=lambda c: (c[0], c[1]))
    open(a.out + '.geo', 'w', encoding='utf-8').write(best[2])
    print('\nbest program (score %d):\n' % best[0] + best[2])
    if best[0] >= 2:
        try: render(best[2], a.out); print(f'figure: {a.out}.tikz (compile {a.out}.tex with pdflatex)')
        except Exception as e: print('no figure:', e)

if __name__ == '__main__':
    main()
