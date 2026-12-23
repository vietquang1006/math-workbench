"""Shared helpers for the problem -> GeoDSL training kit."""
import json, os, re, glob

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
ENGINE = os.path.join(ROOT, 'engine')
DSL_VERSION = '1.3'
SYSTEM_PROMPT = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'system_prompt.txt'), encoding='utf-8').read().strip()

# ------------------------------------------------------------------ problems
def load_problems():
    """All problems as {id: record}. Record keys: id, text, lang, tier, split, source.
    Extra problem files (your larger set) go in data/extra/*.json as a list of
    {"id": "...", "text": "...", "lang": "vi"|"en", "tier": "...", "split": "train"|"test"}."""
    out = {}
    g = json.load(open(os.path.join(ROOT, 'data', 'grade9_problems.json'), encoding='utf-8'))
    for p in g:
        out[p['id']] = dict(id=p['id'], text=p['text'], lang='vi', tier='grade9-' + p['kind'], split=p['split'],
                            source=f"{p['exam']} {p['q']}", fig_dep=str(p.get('fig_dep')) == 'True')
    o = json.load(open(os.path.join(ROOT, 'data', 'olympiad_problems.json'), encoding='utf-8'))
    for p in o:
        out[p['id']] = dict(id=p['id'], text=p['text'], lang='vi', tier='olympiad-' + p['kind'], split=p['split'],
                            source=f"{p['province']} {p['num']}", fig_dep=False)
    for f in sorted(glob.glob(os.path.join(ROOT, 'data', 'extra', '*.json'))):
        for p in json.load(open(f, encoding='utf-8')):
            p.setdefault('lang', 'vi'); p.setdefault('tier', 'extra'); p.setdefault('split', 'train')
            p.setdefault('source', os.path.basename(f)); p.setdefault('fig_dep', False)
            out[p['id']] = p
    return out

# ------------------------------------------------------------------ text and DSL normalisation
def normalize_text(t):
    """LaTeX statement -> plain statement as a user would type it (math stays in $...$)."""
    t = t.replace('\r', '')
    def enum(m):
        body = m.group(1); items = re.split(r'\\item\s*', body)[1:]
        return '\n' + '\n'.join(f"{chr(97 + i)}) {it.strip()}" for i, it in enumerate(items)) + '\n'
    t = re.sub(r'\\begin\{enumerate\}(?:\[[^\]]*\])?(.*?)\\end\{enumerate\}', enum, t, flags=re.S)
    t = re.sub(r'\\emph\{([^}]*)\}', r'\1', t)
    t = re.sub(r'\\\[(.*?)\\\]', r'$\1$', t, flags=re.S)
    t = re.sub(r'[ \t]+', ' ', t)
    t = re.sub(r'\n\s*\n+', '\n', t)
    return t.strip()

def canon_dsl(src):
    """Training target form: no comments, no trailing spaces, one blank line before each part."""
    lines = []
    for ln in src.replace('\r', '').split('\n'):
        ln = re.sub(r'\s+#.*$', '', ln) if not ln.lstrip().startswith('#') else ''
        ln = ln.rstrip()
        if not ln: continue
        if re.match(r'^part\s+\w+\s*:', ln) and lines: lines.append('')
        lines.append(ln)
    return '\n'.join(lines).strip() + '\n'

def chat_record(rid, problem_text, dsl, **meta):
    return dict(id=rid, dsl_version=DSL_VERSION, messages=[
        dict(role='system', content=SYSTEM_PROMPT),
        dict(role='user', content=problem_text),
        dict(role='assistant', content=dsl)], **meta)
