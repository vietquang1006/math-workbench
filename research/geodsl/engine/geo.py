"""Prototype engine for the geometry DSL (v1.1 subset).

Reads a .geo text-view program, builds the AST, solves the free parameters,
checks require/claim statements, runs find/optimize, and exports plain TikZ.
Comments (#...) are dropped by the lexer, so the figure depends only on the DSL code.
"""
import math, re, itertools
import numpy as np
from scipy.optimize import least_squares, minimize_scalar, brentq

# ----------------------------------------------------------------- lexer / parser
TOK = re.compile(r"\s*(?:(\d+\.\d*|\d*\.\d+|\d+)|([A-Za-z][A-Za-z0-9_']*)|(\"[^\"]*\")|(.))")

def tokenize(s):
    out = []
    pos = 0
    while pos < len(s):
        m = TOK.match(s, pos)
        if not m or m.end() == pos:
            break
        pos = m.end()
        num, name, string, ch = m.groups()
        if num is not None: out.append(('num', float(num)))
        elif name is not None: out.append(('name', name))
        elif string is not None: out.append(('str', string[1:-1]))
        elif ch is not None and ch.strip(): out.append(('op', ch))
    return out

STYLE_WORDS = {'solid', 'dashed', 'dotted', 'thin', 'normal', 'thick'}
STYLE_KEYS = {'color', 'fill', 'opacity'}

class Parser:
    def __init__(self, toks, line):
        self.t, self.i, self.line = toks, 0, line
    def peek(self, k=0):
        j = self.i + k
        return self.t[j] if j < len(self.t) else ('eof', None)
    def take(self, kind=None, val=None):
        tk = self.peek()
        if kind and tk[0] != kind or val is not None and tk[1] != val:
            raise SyntaxError(f"line {self.line}: expected {val or kind}, got {tk[1]!r}")
        self.i += 1
        return tk
    def at(self, kind, val=None):
        tk = self.peek()
        return tk[0] == kind and (val is None or tk[1] == val)

    # num := term {(+|-) term}
    def expr(self):
        node = self.term()
        while self.at('op', '+') or self.at('op', '-'):
            op = self.take()[1]
            node = {'op': 'add' if op == '+' else 'sub', 'args': [node, self.term()]}
        return node
    def term(self):
        node = self.power()
        while self.at('op', '*') or self.at('op', '/'):
            op = self.take()[1]
            node = {'op': 'mul' if op == '*' else 'div', 'args': [node, self.power()]}
        return node
    def power(self):
        node = self.factor()
        if self.at('op', '^'):
            self.take()
            node = {'op': 'pow', 'args': [node, self.factor()]}
        return node
    def factor(self):
        tk = self.peek()
        if tk[0] == 'num':
            self.take(); return tk[1]
        if tk[0] == 'op' and tk[1] == '-':
            self.take(); return {'op': 'neg', 'args': [self.factor()]}
        if tk[0] == 'op' and tk[1] == '(':
            # pair "(A, B)" or parenthesised number expression
            j, names = 1, []
            while self.peek(j)[0] == 'name' and self.peek(j + 1) in (('op', ','), ('op', ')')):
                names.append(self.peek(j)[1])
                if self.peek(j + 1) == ('op', ')'): break
                j += 2
            if len(names) >= 2 and self.peek(j + 1) == ('op', ')'):
                for _ in range(j + 2): self.take()
                return {'op': 'pair' if len(names) == 2 else 'tuple', 'args': names}
            self.take(); node = self.expr(); self.take('op', ')'); return node
        if tk[0] == 'name':
            if self.peek(1) == ('op', '('):
                return self.call()
            self.take(); return tk[1]
        raise SyntaxError(f"line {self.line}: unexpected {tk[1]!r}")
    def call(self):
        name = self.take('name')[1]
        self.take('op', '(')
        args, opts = [], {}
        while not self.at('op', ')'):
            if self.peek()[0] == 'name' and self.peek(1) == ('op', ':'):
                key = self.take()[1]; self.take()
                opts[key] = self.expr()
            else:
                args.append(self.expr())
            if self.at('op', ','):
                self.take()
        self.take('op', ')')
        node = {'op': name, 'args': args}
        if opts: node['opts'] = opts
        return node
    def items(self):
        out = [self.expr()]
        while self.at('op', ';'):
            self.take(); out.append(self.expr())
        return out

def parse(text):
    stmts, part = [], None
    for ln, raw in enumerate(text.split('\n'), 1):
        line = raw.split('#', 1)[0].strip()   # comments are dropped here
        if not line:
            continue
        m = re.match(r'^part\s+(\w+)\s*:$', line)
        if m:
            part = m.group(1); continue
        p = Parser(tokenize(line), ln)
        first = p.peek()[1]
        st = {'line': ln, 'part': part}
        if first in ('require', 'claim'):
            p.take(); st.update(kind=first, expr=p.expr())
            if p.at('name', 'over'):
                p.take(); st['over'] = [p.take('name')[1]]
        elif first in ('draw', 'mark'):
            p.take(); st.update(kind=first, items=p.items())
        elif first == 'find':
            p.take(); st.update(kind='find', expr=p.expr())
        elif first == 'optimize':
            p.take(); sense = p.take('name')[1]; e = p.expr(); p.take('name', 'over')
            over = [p.take('name')[1]]
            while p.at('op', ','):
                p.take(); over.append(p.take('name')[1])
            st.update(kind='optimize', sense=sense, expr=e, over=over)
        elif first == 'label':
            p.take(); name = p.take('name')[1]; text = None; pos = 'auto'
            if p.at('str'): text = p.take()[1]
            if p.at('name', 'at'): p.take(); pos = p.take('name')[1]
            st.update(kind='label', name=name, text=text, pos=pos)
        elif first == 'hide':
            p.take(); names = [p.take('name')[1]]
            while p.at('op', ','): p.take(); names.append(p.take('name')[1])
            st.update(kind='hide', names=names)
        elif first == 'style':
            p.take(); words, kv = [], {}
            while True:
                tk = p.peek()
                if tk[0] == 'name' and tk[1] in STYLE_WORDS:
                    words.append(p.take()[1])
                elif tk[0] == 'name' and tk[1] in STYLE_KEYS and p.peek(1) == ('op', ':'):
                    key = p.take()[1]; p.take(); v = p.take()[1]; kv[key] = v
                    if p.at('op', ','): p.take()
                else:
                    break
            st.update(kind='style', words=words, kv=kv, items=p.items())
        elif first == 'view':
            p.take(); kv = {}
            while not p.at('eof'):
                key = p.take('name')[1]; p.take('op', ':'); kv[key] = p.expr()
                if p.at('op', ','): p.take()
            st.update(kind='view', opts=kv)
        else:
            ids = [p.take('name')[1]]
            while p.at('op', ','):
                p.take(); ids.append(p.take('name')[1])
            p.take('op', '=')
            st.update(kind='let', ids=ids, expr=p.expr())
            if p.at('name', 'over'):
                p.take(); st['over'] = [p.take('name')[1]]
        if not p.at('eof'):
            raise SyntaxError(f"line {ln}: unexpected {p.peek()[1]!r}")
        stmts.append(st)
    return stmts

# ----------------------------------------------------------------- geometry types
class GeoError(Exception):
    def __init__(self, code, msg):
        super().__init__(f"{code}: {msg}"); self.code = code

def P(x, y): return np.array([float(x), float(y)])
def rot90(v): return np.array([-v[1], v[0]])
def norm(v): return float(np.hypot(v[0], v[1]))
def unit(v):
    n = norm(v)
    if n < 1e-12: raise GeoError('E_DEGENERATE', 'zero-length direction')
    return v / n
def cross(a, b): return float(a[0] * b[1] - a[1] * b[0])

class Line:
    kind = 'line'
    def __init__(self, p, d, a=None, b=None): self.p, self.d, self.a, self.b = p, unit(d), a, b
    def contains_param(self, s, tol): return True
    def param(self, x): return float(np.dot(x - self.p, self.d))
class Ray(Line):
    kind = 'ray'
    def contains_param(self, s, tol): return s >= -tol
class Segment(Line):
    kind = 'segment'
    def __init__(self, a, b):
        super().__init__(a, b - a, a, b); self.len = norm(b - a)
    def contains_param(self, s, tol): return -tol <= s <= self.len + tol
class Circle:
    kind = 'circle'
    def __init__(self, c, r): self.c, self.r = c, float(r)
    def on_part(self, x, tol): return True
class Arc(Circle):
    kind = 'arc'
    def __init__(self, c, r, a0, sweep):
        super().__init__(c, r); self.a0, self.sweep = a0, sweep
    def on_part(self, x, tol):
        ang = math.atan2(x[1] - self.c[1], x[0] - self.c[0])
        d = (ang - self.a0) % (2 * math.pi)
        return d <= self.sweep + tol or d >= 2 * math.pi - tol
class Polygon:
    kind = 'polygon'
    def __init__(self, pts): self.pts = pts

def poly_area(pts):
    s = 0.0
    for i in range(len(pts)):
        a, b = pts[i], pts[(i + 1) % len(pts)]
        s += a[0] * b[1] - a[1] * b[0]
    return abs(s) / 2

def angle_deg(a, b, c):
    u, v = unit(a - b), unit(c - b)
    return math.degrees(math.acos(max(-1.0, min(1.0, float(np.dot(u, v))))))

def inter_ll(l1, l2):
    den = cross(l1.d, l2.d)
    if abs(den) < 1e-12: raise GeoError('E_NO_INTERSECTION', 'parallel lines')
    t = cross(l2.p - l1.p, l2.d) / den
    return [l1.p + t * l1.d]
def inter_lc(l, c):
    f = l.p - c.c
    b = float(np.dot(f, l.d)); cc = float(np.dot(f, f)) - c.r ** 2
    disc = b * b - cc
    if disc < -1e-12: raise GeoError('E_NO_INTERSECTION', 'line misses circle')
    s = math.sqrt(max(disc, 0.0))
    return [l.p + (-b - s) * l.d, l.p + (-b + s) * l.d]
def inter_cc(c1, c2):
    d = c2.c - c1.c; dist = norm(d)
    if dist < 1e-12: raise GeoError('E_NO_INTERSECTION', 'concentric circles')
    a = (c1.r ** 2 - c2.r ** 2 + dist ** 2) / (2 * dist)
    h2 = c1.r ** 2 - a ** 2
    if h2 < -1e-12: raise GeoError('E_NO_INTERSECTION', 'circles do not meet')
    h = math.sqrt(max(h2, 0.0)); base = c1.c + a * d / dist; off = h * rot90(d / dist)
    return [base + off, base - off]   # first one is on the left of c1->c2

# ----------------------------------------------------------------- evaluator
EXT_OPS, EXT_PREDS, EXT_SHAPES = {}, {}, {}   # filled by ext.py
SHAPES = {'free_point': 1, 'triangle': 3, 'square': 4}   # number of output points

class Model:
    def __init__(self, stmts):
        self.stmts = stmts
        self.parts = []
        for s in stmts:
            if s['part'] and s['part'] not in self.parts: self.parts.append(s['part'])
        # allocate parameters for statements that create free things
        self.slots = {}  # stmt index -> (start, count, kind)
        n = 0
        for i, s in enumerate(stmts):
            if s['kind'] != 'let': continue
            op = s['expr']['op'] if isinstance(s['expr'], dict) else None
            if op in ('free_point',): self.slots[i] = (n, 2, 'pt'); n += 2
            elif op == 'triangle': self.slots[i] = (n, 6, 'tri'); n += 6
            elif op == 'square': self.slots[i] = (n, 4, 'sq'); n += 4
            elif op == 'point_on': self.slots[i] = (n, 1, 't'); n += 1
            elif op == 'line_through': self.slots[i] = (n, 1, 'dir'); n += 1
            elif op == 'param': self.slots[i] = (n, 1, 'num'); n += 1
            elif op in EXT_SHAPES: k = EXT_SHAPES[op][0]; self.slots[i] = (n, k, 'ext:' + op); n += k
        self.nparam = n
        self.owner = {}   # point name -> stmt index of its free parameters
        for i, (st, c, k) in self.slots.items():
            for nm in stmts[i]['ids']: self.owner[nm] = i

    def active(self, part):
        """Statements visible in a part: common + parts up to this one (objects cumulative)."""
        if part is None: return [s for s in self.stmts if s['part'] is None]
        k = self.parts.index(part)
        return [s for s in self.stmts if s['part'] is None or self.parts.index(s['part']) <= k]

    def evaluate(self, theta, part=None, post=False):
        env = {}
        for i, s in enumerate(self.stmts):
            if s['kind'] != 'let': continue
            if 'over' in s and not post: continue
            if s['part'] is not None and part is not None and self.parts.index(s['part']) > self.parts.index(part):
                continue
            if s['part'] is not None and part is None: continue
            vals = self.eval_let(i, s, theta, env)
            for nm, v in zip(s['ids'], vals): env[nm] = v
        return env

    def eval_let(self, i, s, theta, env):
        e = s['expr']; op = e['op'] if isinstance(e, dict) else None
        if 'over' in s:
            if op != 'fixed_point_of': raise GeoError('E_BAD_OPTION', 'over is only for fixed_point_of in a let')
            part = s['part']
            reqs = [r for r in self.active(part) if r['kind'] == 'require']
            envs = self.sample_envs(theta, part, s['over'][0], reqs)
            objs = [self.ev(e['args'][0], en) for _, en in envs]
            X, err = common_point(objs, None)
            return [X]
        if i in self.slots:
            st, c, kind = self.slots[i]; th = theta[st:st + c]
            if kind == 'pt': return [P(th[0], th[1])]
            if kind == 'tri': return [P(th[0], th[1]), P(th[2], th[3]), P(th[4], th[5])]
            if kind == 'sq':
                a, b = P(th[0], th[1]), P(th[2], th[3]); v = b - a
                return [a, b, b + rot90(v), a + rot90(v)]
            if kind.startswith('ext:'): return EXT_SHAPES[kind[4:]][1](np.asarray(th, float), e.get('opts', {}))
            if kind == 'dir':
                return [Line(self.ev(e['args'][0], env), P(math.cos(th[0]), math.sin(th[0])))]
            if kind == 'num':
                lo_, hi_ = self.ev(e['args'][0], env), self.ev(e['args'][1], env)
                return [lo_ + (hi_ - lo_) / (1 + math.exp(-max(-30.0, min(30.0, th[0]))))]
            if kind == 't':
                t = 1 / (1 + math.exp(-max(-30.0, min(30.0, th[0]))))   # keeps the point inside the object
                obj = self.ev(e['args'][0], env)
                return [point_on(obj, t)]
        v = self.ev(e, env)
        if len(s['ids']) == 1: return [v]
        if not isinstance(v, list) or len(v) != len(s['ids']):
            raise GeoError('E_OUTPUT_COUNT', f"line {s['line']}")
        return v

    def sample_envs(self, theta, part, name, reqs, n=60):
        """Move the parameter of `name` over its range; keep the samples where every require holds."""
        idx = self.owner[name]; st, c, kind = self.slots[idx]
        if kind not in ('t', 'dir', 'num'): raise GeoError('E_NOT_IMPLEMENTED', 'over: only point_on, line_through and param can move in this prototype')
        out = []
        for u in np.linspace(0.03, 0.97, n):
            th = theta.copy(); th[st] = math.pi * u if kind == 'dir' else math.log(u / (1 - u))
            try:
                env = self.evaluate(th, part)
                sc = scale_of(env); ok = True
                for rq in reqs:
                    e_, i_ = pred_value(self, rq['expr'], env)
                    if any(abs(x) > 1e-7 * max(1, sc) for x in e_) or any(x > 0 for x in i_): ok = False; break
                pts = [v for k, v in env.items() if isinstance(v, np.ndarray) and k[0].isupper()]
                if any(norm(p - q) < 0.02 * sc for p, q in itertools.combinations(pts, 2)): ok = False
            except (GeoError, ValueError, ZeroDivisionError, FloatingPointError, OverflowError):
                continue
            if ok: out.append((u, env))
        return out

    def ev(self, e, env):
        if isinstance(e, float): return e
        if isinstance(e, str):
            if e == 'pi' and 'pi' not in env: return math.pi
            if e not in env: raise GeoError('E_UNDEFINED_NAME', e)
            return env[e]
        op, a, o = e['op'], e['args'], e.get('opts', {})
        A = lambda k: self.ev(a[k], env)
        if op == 'add': return A(0) + A(1)
        if op == 'sub': return A(0) - A(1)
        if op == 'mul': return A(0) * A(1)
        if op == 'div': return A(0) / A(1)
        if op == 'neg': return -A(0)
        if op == 'pow': return A(0) ** A(1)
        if op == 'sqrt': return math.sqrt(A(0))
        if op == 'len': return norm(A(1) - A(0))
        if op == 'angle': return angle_deg(A(0), A(1), A(2))
        if op == 'area': return poly_area([self.ev(x, env) for x in a])
        if op == 'line': return Line(A(0), A(1) - A(0), A(0), A(1))
        if op == 'segment': return Segment(A(0), A(1))
        if op == 'ray': r = Ray(A(0), A(1) - A(0)); return r
        if op == 'polygon': return Polygon([self.ev(x, env) for x in a])
        if op == 'midpoint': return (A(0) + A(1)) / 2
        if op == 'foot':
            p, l = A(0), A(1); return l.p + np.dot(p - l.p, l.d) * l.d
        if op == 'perpendicular': p, l = A(0), A(1); return Line(p, rot90(l.d))
        if op == 'parallel': p, l = A(0), A(1); return Line(p, l.d)
        if op == 'perp_bisector': p, q = A(0), A(1); return Line((p + q) / 2, rot90(q - p))
        if op == 'circle': c = A(0); return Circle(c, norm(A(1) - c))
        if op == 'circle_r': return Circle(A(0), A(1))
        if op == 'circle_diam': p, q = A(0), A(1); return Circle((p + q) / 2, norm(q - p) / 2)
        if op == 'semicircle':
            p, q = A(0), A(1); c = (p + q) / 2
            a0 = math.atan2(q[1] - c[1], q[0] - c[0])   # from q counter-clockwise to p: left of p->q
            return Arc(c, norm(q - p) / 2, a0, math.pi)
        if op in ('circumcenter', 'circumcircle'):
            p, q, r = A(0), A(1), A(2)
            O = inter_ll(Line((p + q) / 2, rot90(q - p)), Line((q + r) / 2, rot90(r - q)))[0]
            return O if op == 'circumcenter' else Circle(O, norm(p - O))
        if op in ('incenter', 'incircle'):
            p, q, r = A(0), A(1), A(2)
            la, lb, lc = norm(q - r), norm(r - p), norm(p - q)
            I = (la * p + lb * q + lc * r) / (la + lb + lc)
            if op == 'incenter': return I
            l = Line(q, r - q); return Circle(I, abs(cross(I - l.p, l.d)))
        if op == 'orthocenter':
            p, q, r = A(0), A(1), A(2)
            return inter_ll(Line(p, rot90(r - q)), Line(q, rot90(r - p)))[0]
        if op == 'centroid': return (A(0) + A(1) + A(2)) / 3
        if op == 'tangent_at':
            p, c = A(0), A(1)
            if abs(norm(p - c.c) - c.r) > 1e-6 * max(1, c.r): raise GeoError('E_NOT_ON', 'tangent_at: point not on circle')
            return Line(p, rot90(p - c.c))
        if op == 'mirror': return 2 * A(1) - A(0)
        if op in ('bisector', 'ext_bisector'):
            p, b, q = A(0), A(1), A(2); d = unit(unit(p - b) + unit(q - b))
            return Ray(b, d) if op == 'bisector' else Line(b, rot90(d))
        if op == 'center': return A(0).c
        if op == 'radius': return A(0).r
        if op == 'arc':
            c, p, q = A(0), A(1), A(2)
            ap = math.atan2(p[1] - c.c[1], p[0] - c.c[0]); aq = math.atan2(q[1] - c.c[1], q[0] - c.c[0])
            s1 = (aq - ap) % (2 * math.pi)
            arcs = [Arc(c.c, c.r, ap, s1), Arc(c.c, c.r, aq, 2 * math.pi - s1)]
            if o.get('major') == 'true' or o.get('major') == 1.0: return max(arcs, key=lambda x: x.sweep)
            if o.get('minor') == 'true' or o.get('minor') == 1.0: return min(arcs, key=lambda x: x.sweep)
            if 'contains' in o:
                X = self.ev(o['contains'], env); return [x for x in arcs if x.on_part(X, 1e-12)][0]
            if 'excludes' in o:
                X = self.ev(o['excludes'], env); return [x for x in arcs if not x.on_part(X, 1e-12)][0]
            raise GeoError('E_BAD_OPTION', 'arc needs major, minor, contains or excludes')

        if op == 'reflect':
            p, l = A(0), A(1); f = l.p + np.dot(p - l.p, l.d) * l.d; return 2 * f - p
        if op in ('intersect', 'intersections'):
            return self.intersect(A(0), A(1), o, env, op == 'intersections')
        if op in EXT_OPS: return EXT_OPS[op](self, a, o, env)
        raise GeoError('E_UNKNOWN_OP', op)

    def tangent_circle(self, objs, o, env):
        lines = [x for x in objs if isinstance(x, Line)]; circles = [x for x in objs if isinstance(x, Circle)]
        if len(lines) == 2 and len(circles) == 1 and 'inside_angle' in o:
            V = inter_ll(lines[0], lines[1])[0]
            nb, na, nc = o['inside_angle']['args']
            u1, u2 = unit(env[nb] - V), unit(env[nc] - V)
            u = unit(u1 + u2); s = abs(cross(u1, u))
            cc = circles[0]
            internal = 'internal' in o and self.ev(o['internal'], env) is cc
            sg = -1.0 if internal else 1.0
            f = lambda t: norm(V + t * u - cc.c) - (cc.r + sg * t * s)
            R = cc.r; ts = np.geomspace(1e-4 * R, 40 * R, 600); fs = [f(t) for t in ts]
            roots = []
            for k in range(len(ts) - 1):
                if fs[k] == 0 or fs[k] * fs[k + 1] < 0:
                    roots.append(brentq(f, ts[k], ts[k + 1], xtol=1e-15, rtol=1e-15))
            roots = [t for t in roots if t * s > 1e-3 * R and (not internal or t * s < R)]
            if not roots: raise GeoError('E_NO_INTERSECTION', 'no tangent circle with these options')
            if len(roots) > 1 and 'near' not in o: raise GeoError('E_AMBIGUOUS', 'several tangent circles; add near:')
            if 'near' in o:
                X = self.ev(o['near'], env); roots.sort(key=lambda t: norm(V + t * u - X))
            t = roots[0]; return Circle(V + t * u, t * s)
        raise GeoError('E_NOT_IMPLEMENTED', 'tangent_circle: only two lines and one circle with inside_angle in this prototype')

    def intersect(self, x, y, opts, env, both):
        if isinstance(x, Circle) and not isinstance(y, Circle): x, y = y, x
        if isinstance(x, Line) and isinstance(y, Line): cands = inter_ll(x, y)
        elif isinstance(x, Line): cands = inter_lc(x, y)
        else: cands = inter_cc(x, y)
        scale = 1.0
        def keep(p):
            for obj in (x, y):
                if isinstance(obj, Line) and not obj.contains_param(obj.param(p), 1e-9): return False
                if isinstance(obj, Circle) and not obj.on_part(p, 1e-9): return False
            return True
        cands = [p for p in cands if keep(p)]
        if 'other_than' in opts:
            X = self.ev(opts['other_than'], env)
            cands = [p for p in cands if norm(p - X) > 1e-7] or cands[:0]
        if 'on' in opts:
            part_ = self.ev(opts['on'], env)
            cands = [p for p in cands if (isinstance(part_, Line) and abs(cross(part_.d, p - part_.p)) < 1e-7 * max(1, norm(p)) and part_.contains_param(part_.param(p), 1e-9))
                     or (isinstance(part_, Circle) and abs(norm(p - part_.c) - part_.r) < 1e-7 * max(1, part_.r) and part_.on_part(p, 1e-9))]
        for key, sgn in (('same_side_as', 1), ('opposite_to', -1)):
            if key in opts:
                if 'wrt' not in opts: raise GeoError('E_BAD_OPTION', key + ' needs wrt: line')
                X = self.ev(opts[key], env); l = self.ev(opts['wrt'], env)
                cands = [p for p in cands if sgn * cross(l.d, p - l.p) * cross(l.d, X - l.p) > 0]
        if 'near' in opts:
            X = self.ev(opts['near'], env); cands = sorted(cands, key=lambda p: norm(p - X))[:1]
        if 'far' in opts:
            X = self.ev(opts['far'], env); cands = sorted(cands, key=lambda p: -norm(p - X))[:1]
        if both:
            if len(cands) != 2: raise GeoError('E_NO_INTERSECTION', 'expected two points')
            return cands
        if not cands: raise GeoError('E_NO_INTERSECTION', 'no point satisfies the options')
        if len(cands) == 2 and norm(cands[0] - cands[1]) > 1e-9:
            raise GeoError('E_AMBIGUOUS', 'two solutions; add other_than/near/on')  # branch search not needed here
        return cands[0]

def point_on(obj, t):
    if isinstance(obj, Segment): return obj.a + t * (obj.b - obj.a)
    if isinstance(obj, Arc):
        ang = obj.a0 + (0.05 + 0.9 * t) * obj.sweep
        return obj.c + obj.r * P(math.cos(ang), math.sin(ang))
    if isinstance(obj, Circle):
        ang = 2 * math.pi * t; return obj.c + obj.r * P(math.cos(ang), math.sin(ang))
    if isinstance(obj, Ray): return obj.p + (4 * t) * obj.d
    if isinstance(obj, Line): return obj.p + (8 * t - 4) * obj.d
    raise GeoError('E_TYPE', 'point_on needs a line-like or circle-like object')

# ----------------------------------------------------------------- predicates
def pred_value(model, e, env):
    """Return (residuals for '=' parts, hinge values for inequalities <= 0 means ok)."""
    op, a, o = e['op'], e['args'], e.get('opts', {})
    E = lambda k: model.ev(a[k], env)
    eqs, ineq = [], []
    def line_of(x):
        if isinstance(x, Line): return x
        raise GeoError('E_TYPE', 'line expected')
    rel = lambda x, y: (x - y) / (abs(x) + abs(y) + 1e-12)
    if op == 'eq': eqs.append(E(0) - E(1))
    elif op in ('lt', 'le'): ineq.append(rel(E(0), E(1)))
    elif op in ('gt', 'ge'): ineq.append(rel(E(1), E(0)))
    elif op == 'acute':
        p, q, r = E(0), E(1), E(2)
        for u, v, w in ((p, q, r), (q, r, p), (r, p, q)):
            ineq.append(-float(np.dot(unit(v - u), unit(w - u))))
    elif op == 'perpendicular': eqs.append(float(np.dot(line_of(E(0)).d, line_of(E(1)).d)))
    elif op == 'parallel': eqs.append(cross(line_of(E(0)).d, line_of(E(1)).d))
    elif op == 'collinear':
        pts = [E(k) for k in range(len(a))]
        for k in range(2, len(pts)): eqs.append(cross(unit(pts[1] - pts[0]), pts[k] - pts[0]))
    elif op == 'concyclic':
        pts = [E(k) for k in range(len(a))]
        col = max(abs(cross(unit(pts[1] - pts[0]), p - pts[0])) for p in pts[2:]) / scale_of(env)
        try:
            O = model.ev({'op': 'circumcenter', 'args': a[:3]}, env); r = norm(pts[0] - O)
            cyc = max(abs(norm(pts[k] - O) - r) / r for k in range(3, len(pts)))
        except (GeoError, ZeroDivisionError):
            cyc = float('inf')
        eqs.append(min(cyc, col) if o.get('or_collinear') == 'true' else cyc)
    elif op == 'is_isosceles':
        p, q, r = E(0), E(1), E(2)
        apex = o.get('apex')
        V = [p, q, r]
        def leg_diff(k):
            x, y, z = V[k], V[(k + 1) % 3], V[(k + 2) % 3]
            return norm(y - x) - norm(z - x)
        if apex is not None:
            if apex not in a[:3]: raise GeoError('E_BAD_OPTION', 'apex must be one of the three points')
            eqs.append(leg_diff(list(a[:3]).index(apex)))
        else:
            # no apex: isosceles at any vertex
            eqs.append(min((leg_diff(k) for k in range(3)), key=abs))
    elif op == 'similar':
        X = [E(k) for k in range(6)]
        s = [norm(X[1] - X[0]) / norm(X[4] - X[3]), norm(X[2] - X[1]) / norm(X[5] - X[4]), norm(X[2] - X[0]) / norm(X[5] - X[3])]
        eqs += [s[0] / s[1] - 1, s[0] / s[2] - 1]
    elif op == 'coincide': eqs.append(norm(E(0) - E(1)))
    elif op == 'scalene':
        p, q, r_ = E(0), E(1), E(2); sides = [norm(q - r_), norm(r_ - p), norm(p - q)]
        for x, y in itertools.combinations(sides, 2): ineq.append(-abs(x - y) / (x + y))
    elif op == 'ne': ineq.append(-abs(rel(E(0), E(1))))
    elif op == 'not':
        e_, i_ = pred_value(model, a[0], env)
        if i_: raise GeoError('E_NOT_IMPLEMENTED', 'not() of an inequality')
        ineq.append(-max(abs(x) for x in e_))
    elif op == 'concurrent':
        ls = [line_of(E(k)) for k in range(len(a))]
        par = max(abs(cross(l.d, ls[0].d)) for l in ls[1:])
        try:
            X = inter_ll(ls[0], ls[1])[0]; conc = max(abs(cross(l.d, X - l.p)) for l in ls[2:]) / scale_of(env)
        except GeoError:
            conc = float('inf')
        eqs.append(min(conc, par) if o.get('or_parallel') == 'true' else conc)
    elif op == 'on':
        p, obj = E(0), E(1)
        if isinstance(obj, Line): eqs.append(cross(obj.d, p - obj.p))
        else: eqs.append(norm(p - obj.c) - obj.r)
    elif op == 'tangent':
        x, y = E(0), E(1)
        if isinstance(x, Line): x, y = y, x
        if isinstance(y, Line): eqs.append(abs(cross(y.d, x.c - y.p)) - x.r)
        else:
            d = norm(x.c - y.c); ext, inn = d - (x.r + y.r), d - abs(x.r - y.r)
            if o.get('internal') == 'true': eqs.append(inn)
            elif o.get('internal') == 'false': eqs.append(ext)
            else: eqs.append(min(ext, inn, key=abs))
    elif op in EXT_PREDS: e2, i2 = EXT_PREDS[op](model, a, o, env); eqs += e2; ineq += i2
    else: raise GeoError('E_UNKNOWN_OP', op)
    return eqs, ineq

# ----------------------------------------------------------------- solver
def scale_of(env):
    pts = [v for v in env.values() if isinstance(v, np.ndarray)]
    if len(pts) < 2: return 1.0
    pts = np.array(pts); return float(np.max(np.ptp(pts, axis=0))) or 1.0

def residuals(model, theta, part, reqs, margin=0.08):
    try:
        env = model.evaluate(theta, part)
    except GeoError as err:
        errs = model.__dict__.setdefault('_errs', {}); errs[err.code] = (errs.get(err.code, (0, ''))[0] + 1, str(err))
        return None, None
    except (ValueError, ZeroDivisionError, OverflowError, FloatingPointError):
        return None, None
    sc = scale_of(env)
    eqs, hard_ineq = [], []
    for r in reqs:
        e, i = pred_value(model, r['expr'], env)
        eqs += e; hard_ineq += i
    for i_, (st_, c_, kind_) in model.slots.items():
        if kind_.startswith('ext:') and EXT_SHAPES[kind_[4:]][2] is not None:
            s_ = model.stmts[i_]
            hard_ineq += EXT_SHAPES[kind_[4:]][2]([env[n_] for n_ in s_['ids']], s_['expr'].get('opts', {}))
    soft = []
    # layout: points not too close; triangles not too thin; params away from ends
    pts = [(k, v) for k, v in env.items() if isinstance(v, np.ndarray) and k[0].isupper()]
    for (k1, p1), (k2, p2) in itertools.combinations(pts, 2):
        d = norm(p1 - p2) / sc
        if d < 0.12: soft.append((0.12 - d) * 3)
    for i, (st, c, kind) in model.slots.items():
        if kind == 't':
            t = 1 / (1 + math.exp(-max(-30.0, min(30.0, theta[st])))); soft.append(max(0, 0.15 - t) * 2 + max(0, t - 0.85) * 2)
        if kind == 'tri':
            p = [env[n] for n in model.stmts[i]['ids']]
            for u, v, w in ((0, 1, 2), (1, 2, 0), (2, 0, 1)):
                ang = angle_deg(p[v], p[u], p[w]); soft.append(max(0, 30 - ang) / 30)
    soft.append(0.02 * (sc - 4))   # keep the overall size near 4 units (only matters when nothing fixes it)
    return (np.array(eqs, float), np.array([max(0.0, h + margin) for h in hard_ineq], float), np.array(soft, float)), env

def solve(model, part, seed=0, tries=40):
    reqs = [s for s in model.active(part) if s['kind'] == 'require']
    rng = np.random.default_rng(seed)
    best = None
    model._errs = {}
    if model.nparam == 0:                      # nothing to solve (coordinate program)
        env = model.evaluate(np.zeros(0), part); return np.zeros(0), env
    npts = sum(len(s['ids']) for s in model.stmts if s['kind'] == 'let')
    NOUT = 100 + npts * (npts - 1) // 2 + 6 * len(model.slots) + 10 * len(reqs)
    for k in range(tries):
        th0 = rng.normal(0, 2.0, model.nparam)
        def f(th):
            r, _ = residuals(model, th, part, reqs)
            if r is None: return np.full(NOUT, 10.0)
            v = np.concatenate([r[0] * 30, r[1] * 10, r[2]])
            out = np.zeros(NOUT); out[:len(v)] = v; return out
        def g(th):   # hard constraints only (polish step)
            r, _ = residuals(model, th, part, reqs, margin=0.0)
            if r is None: return np.full(NOUT, 10.0)
            v = np.concatenate([r[0], r[1]])
            out = np.zeros(NOUT); out[:len(v)] = v; return out
        try:
            sol = least_squares(f, th0, method='lm', max_nfev=4000)
            sol = least_squares(g, sol.x, method='lm', max_nfev=2000, xtol=1e-15, ftol=1e-15, gtol=1e-15)
        except Exception:
            continue
        try:
            r, env = residuals(model, sol.x, part, reqs, margin=0.0)
        except Exception:
            continue
        if r is None: continue
        hard = float(np.sum(r[0] ** 2) + np.sum(r[1] ** 2))
        if hard > 1e-12: continue
        score = float(np.sum(r[2] ** 2))
        if best is None or score < best[0]: best = (score, sol.x.copy(), env)
    if best is None:
        errs = getattr(model, '_errs', {})
        if errs:   # the construction itself failed: report the most frequent construction error
            code, (cnt, msg) = max(errs.items(), key=lambda kv: kv[1][0])
            if code in ('E_AMBIGUOUS', 'E_DEGENERATE', 'E_NOT_IMPLEMENTED', 'E_UNKNOWN_OP', 'E_TYPE', 'E_BAD_OPTION', 'E_UNDEFINED_NAME', 'E_OUTPUT_COUNT'):
                raise GeoError(code, msg.split(': ', 1)[-1])
        raise GeoError('E_UNSAT', 'no layout satisfies the require statements')
    return best[1], best[2]

def common_point(objs, other_than):
    """Least-squares common point of lines (or circles); returns (point, max distance)."""
    if all(isinstance(x, Line) for x in objs):
        M = np.zeros((2, 2)); v = np.zeros(2)
        for l in objs:
            n = rot90(l.d); M += np.outer(n, n); v += n * float(np.dot(n, l.p))
        X = np.linalg.solve(M, v)
        return X, max(abs(cross(l.d, X - l.p)) for l in objs)
    best = None
    pts = [x.c + x.r * np.array([math.cos(a), math.sin(a)]) for x in objs[:2] for a in np.linspace(0, 2 * math.pi, 24, endpoint=False)]
    for X0 in pts:
        sol = least_squares(lambda X: [norm(X - c.c) - c.r for c in objs], X0, xtol=1e-15, ftol=1e-15)
        X = sol.x
        if other_than is not None and norm(X - other_than) < 1e-4 * objs[0].r: continue
        err = max(abs(norm(X - c.c) - c.r) for c in objs)
        if best is None or err < best[1]: best = (X, err)
    return best

def check_invariant(model, part, theta, s):
    reqs = [r for r in model.active(part) if r['kind'] == 'require']
    envs = model.sample_envs(theta, part, s['over'][0], reqs)
    e = s['expr']; op = e['op']
    if len(envs) < 6: return float('inf'), dict(n=len(envs))
    sc = float(np.median([scale_of(en) for _, en in envs]))
    info = dict(n=len(envs))
    if op in ('on_fixed_line', 'on_fixed_circle', 'fixed_point'):
        pts = np.array([model.ev(e['args'][0], en) for _, en in envs]); info['pts'] = pts
        if op == 'fixed_point': return float(np.max(np.linalg.norm(pts - pts.mean(0), axis=1))) / sc, info
        if op == 'on_fixed_line':
            m = pts.mean(0); _, _, vt = np.linalg.svd(pts - m); d = vt[0]
            info['line'] = (m, d)
            return float(np.max(np.abs((pts - m) @ rot90(d)))) / sc, info
        A_ = np.c_[2 * pts, np.ones(len(pts))]; b = (pts ** 2).sum(1)
        cx, cy, k = np.linalg.lstsq(A_, b, rcond=None)[0]; c = np.array([cx, cy]); r = math.sqrt(k + c @ c)
        info['circle'] = (c, r)
        return float(np.max(np.abs(np.linalg.norm(pts - c, axis=1) - r))) / sc, info
    if op == 'constant':
        vals = np.array([model.ev(e['args'][0], en) for _, en in envs]); info['value'] = float(vals.mean())
        return float(np.ptp(vals) / (abs(vals.mean()) + 1e-12)), info
    if op == 'passes_fixed_point':
        objs = [model.ev(e['args'][0], en) for _, en in envs]; info['objs'] = objs
        ot = e.get('opts', {}).get('other_than')
        if e.get('opts', {}).get('or_parallel') == 'true' and all(isinstance(x, Line) for x in objs):
            par = max(abs(cross(x.d, objs[0].d)) for x in objs)
            if par < 1e-9: info['parallel'] = True; return par, info
        X, err = common_point(objs, None if ot is None else envs[0][1][ot])
        info['point'] = X
        return err / sc, info
    # any other predicate: it must hold at every sampled position
    worst = 0.0
    for _, en in envs:
        e_, i_ = pred_value(model, e, en)
        worst = max([worst] + [abs(x) / scale_of(en) for x in e_] + [max(0, x) for x in i_])
    return worst, info

def check_claims(model, part, env, theta=None):
    out = []
    for s in model.active(part):
        if s['kind'] != 'claim' or s['part'] != part: continue
        if 'over' in s:
            err, info = check_invariant(model, part, theta, s)
            out.append((s, err, err < 1e-7, info)); continue
        e, i = pred_value(model, s['expr'], env)
        sc = scale_of(env)
        err = max([abs(x) for x in e] + [max(0, x) for x in i] + [0.0])
        out.append((s, err, err < 1e-6 * max(1, sc), None))
    return out

def run_optimize(model, part, theta, st):
    """Search over the parameters of the named points (other parameters fixed).
    One point: grid + bounded 1-D search. Several points: grid starts + Nelder-Mead in (0,1)^k."""
    if len(st['over']) > 1:
        return _run_optimize_multi(model, part, theta, st)
    name = st['over'][0]; idx = model.owner[name]; pos = model.slots[idx][0]
    def value(u):
        th = theta.copy(); th[pos] = math.log(u / (1 - u))
        env = model.evaluate(th, part)
        return model.ev(st['expr'], env), th
    grid = np.linspace(0.002, 0.998, 997)
    vals = []
    for u in grid:
        try: vals.append(value(u)[0])
        except GeoError: vals.append(np.nan)
    vals = np.array(vals); sign = 1 if st['sense'] == 'min' else -1
    k = int(np.nanargmin(sign * vals)); lo, hi = grid[max(k - 1, 0)], grid[min(k + 1, len(grid) - 1)]
    res = minimize_scalar(lambda u: sign * value(u)[0], bounds=(lo, hi), method='bounded', options={'xatol': 1e-10})
    v, th = value(res.x)
    return v, th, (grid, vals)


def _run_optimize_multi(model, part, theta, st):
    from scipy.optimize import minimize
    poss = [model.slots[model.owner[n]][0] for n in st['over']]
    k = len(poss); sign = 1 if st['sense'] == 'min' else -1
    def value(u):
        u = np.clip(np.asarray(u, float), 1e-6, 1 - 1e-6)
        th = theta.copy()
        for p, x in zip(poss, u): th[p] = math.log(x / (1 - x))
        env = model.evaluate(th, part)
        return model.ev(st['expr'], env), th
    def f(u):
        if np.any(np.asarray(u) <= 0) or np.any(np.asarray(u) >= 1): return 1e12
        try: return sign * value(u)[0]
        except GeoError: return 1e12
    g = np.linspace(0.02, 0.98, 25 if k == 2 else 9)
    starts = sorted((f(np.array(c)), tuple(c)) for c in itertools.product(g, repeat=k))
    best = None
    for _, c in starts[:8]:
        r = minimize(f, np.array(c), method='Nelder-Mead', options=dict(xatol=1e-11, fatol=1e-13, maxiter=4000))
        if best is None or r.fun < best.fun: best = r
    v, th = value(best.x)
    return v, th, None
