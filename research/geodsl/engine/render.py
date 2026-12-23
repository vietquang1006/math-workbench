"""View normalisation, label placement and plain-TikZ export for the prototype engine."""
import math, re
import numpy as np
from geo import (Line, Ray, Segment, Circle, Arc, Polygon, GeoError, norm, unit, rot90, cross)

COLORS = {'c1': 'blue!70!black', 'c2': 'orange', 'c3': 'green!50!black', 'c4': 'red!70!black',
          'c5': 'violet', 'c6': 'teal', 'c7': 'brown', 'c8': 'gray'}
ACCENT = 'blue!65!black'

def base_pair(model):
    for s in model.stmts:
        if s['kind'] == 'view' and 'base' in s['opts']:
            pr = s['opts']['base']; return pr['args'][0], pr['args'][1]
    for s in model.stmts:
        if s['kind'] == 'let' and isinstance(s['expr'], dict) and s['expr']['op'] in ('triangle', 'square'):
            return s['ids'][1], s['ids'][2]
    return None

def apex_of(model, bp):
    """Vertex of the first triangle (base shape or drawn polygon) that is not on the base pair."""
    if not bp: return None
    for s in model.stmts:
        if s['kind'] == 'let' and isinstance(s['expr'], dict) and s['expr']['op'] == 'triangle':
            rest = [n for n in s['ids'] if n not in bp]
            if len(rest) == 1: return rest[0]
        if s['kind'] == 'draw':
            for it in s['items']:
                if isinstance(it, dict) and it['op'] == 'polygon' and len(it['args']) == 3:
                    rest = [n for n in it['args'] if n not in bp]
                    if len(rest) == 1: return rest[0]
    return None

class View:
    def __init__(self, env, model, width=8.0, height=7.0):
        pts = {k: v for k, v in env.items() if isinstance(v, np.ndarray)}
        bp = base_pair(model)
        o, ang, flip = np.zeros(2), 0.0, False
        if bp and bp[0] in pts and bp[1] in pts:
            o = pts[bp[0]]; d = pts[bp[1]] - o; ang = -math.atan2(d[1], d[0])
        c, s = math.cos(ang), math.sin(ang); self.R = np.array([[c, -s], [s, c]]); self.o = o
        ys = [(self.R @ (p - o))[1] for k, p in pts.items() if not bp or k not in bp]
        self.flip = bool(ys) and sum(1 for y in ys if y < -1e-9) > len(ys) / 2
        apex = apex_of(model, bp)
        if apex and apex in pts:
            self.flip = (self.R @ (pts[apex] - o))[1] < 0   # the free vertex of the base triangle goes above the base
        # extent includes circles that will be drawn
        self.extra = []
        self.k = 1.0; self.shift = np.zeros(2)
        self.pts_raw = pts
        self.width, self.height = width, height
    def fit(self, objs):
        xs = []
        for p in self.pts_raw.values(): xs.append(self.raw(p))
        for ob in objs:
            if isinstance(ob, Circle):
                c = self.raw(ob.c)
                if isinstance(ob, Arc):
                    for t in np.linspace(0, 1, 30):
                        a = ob.a0 + t * ob.sweep; xs.append(self.raw(ob.c + ob.r * np.array([math.cos(a), math.sin(a)])))
                else:
                    xs += [c + ob.r * np.array(v) for v in ((1, 0), (-1, 0), (0, 1), (0, -1))]
        xs = np.array(xs); lo, hi = xs.min(0), xs.max(0); span = np.maximum(hi - lo, 1e-9)
        self.k = min(self.width / span[0], self.height / span[1]); self.shift = -lo * self.k
        self.box = (lo * self.k + self.shift, hi * self.k + self.shift)
    def raw(self, p):
        q = self.R @ (np.asarray(p) - self.o)
        if self.flip: q = np.array([q[0], -q[1]])
        return q
    def __call__(self, p): return self.raw(p) * self.k + self.shift
    def dir(self, d):
        q = self.R @ np.asarray(d)
        return np.array([q[0], -q[1]]) if self.flip else q

def f2(x): return f"{x:.3f}"
def xy(p): return f"({f2(p[0])},{f2(p[1])})"

def tex_name(n):
    m = re.match(r"^([A-Z])(\d+)('*)$", n)
    if m: return f"${m.group(1)}_{{{m.group(2)}}}{m.group(3)}$"   # O1 -> O_1
    if '_' in n:
        a, b = n.split('_', 1); return f"${a}_{{{b}}}$"
    return f"${n}$"

def place_label(p, dirs, others, centroid):
    best, bd = None, -1e9
    for k in range(8):
        a = k * math.pi / 4; v = np.array([math.cos(a), math.sin(a)])
        gap = min([math.acos(max(-1, min(1, float(np.dot(v, d))))) for d in dirs] + [math.pi])
        crowd = min([norm(p + 0.35 * v - q) for q in others] + [9.0])
        away = float(np.dot(v, unit(p - centroid))) if norm(p - centroid) > 1e-6 else 0.0
        score = gap + 0.6 * min(crowd, 1.0) + 0.35 * away
        if score > bd: bd, best = score, k
    names = ['east', 'north east', 'north', 'north west', 'west', 'south west', 'south', 'south east']
    anchors = ['west', 'south west', 'south', 'south east', 'east', 'north east', 'north', 'north west']
    return names[best], anchors[best]

def tikz_figure(model, env, part, title=None, highlight=True, extras=None):
    """Return TikZ code for one figure (common statements + parts up to `part`)."""
    st_all = model.active(part)
    def is_new(s): return highlight and part is not None and s['part'] == part
    # collect drawables
    draws = []   # (obj, style dict, new?)
    hidden = set()
    styles = []
    labels = {}
    for s in st_all:
        if s['kind'] == 'let' and isinstance(s['expr'], dict) and s['expr']['op'] in ('triangle', 'square'):
            draws.append((Polygon([env[n] for n in s['ids']]), {}, False, None))
        if s['kind'] == 'hide': hidden |= set(s['names'])
        if s['kind'] == 'style': styles.append(s)
        if s['kind'] == 'label': labels[s['name']] = s
    def key_of(item):
        return repr(item)
    style_map = {}
    for s in styles:
        for it in s['items']: style_map.setdefault(key_of(it), {}).update({w: True for w in s['words']}, **s['kv'])
    for s in st_all:
        if s['kind'] == 'draw':
            for it in s['items']:
                obj = model.ev(it, env)
                opts = it.get('opts', {}) if isinstance(it, dict) else {}
                draws.append((obj, style_map.get(key_of(it), {}), is_new(s), opts))
    view = View(env, model)
    view.fit([d[0] for d in draws])
    lo, hi = view.box
    pad = 0.35
    out = [r"\begin{tikzpicture}[line cap=round, line join=round, >=stealth]"]
    def clip_line(p, d):
        A = view(p); dd = unit(view(p + d) - A); t0, t1 = -1e9, 1e9
        for k in range(2):
            if abs(dd[k]) > 1e-9:
                u0, u1 = sorted([(lo[k] - pad - A[k]) / dd[k], (hi[k] + pad - A[k]) / dd[k]])
                t0, t1 = max(t0, u0), min(t1, u1)
        return A + t0 * dd, A + t1 * dd
    ghost_out = []
    for ex in extras or []:
        if ex['kind'] == 'ghost_line':
            P0, P1 = clip_line(ex['obj'].p, ex['obj'].d)
            ghost_out.append(f"\\draw[gray!55, very thin] {xy(P0)} -- {xy(P1)};")
        elif ex['kind'] == 'ghost_circle':
            ghost_out.append(f"\\draw[gray!55, very thin] {xy(view(ex['obj'].c))} circle[radius={ex['obj'].r * view.k:.3f}];")
        elif ex['kind'] == 'trace_line':
            P0, P1 = clip_line(*ex['obj'])
            ghost_out.append(f"\\draw[red!60!black, dashed] {xy(P0)} -- {xy(P1)};")
        elif ex['kind'] == 'trace_pts':
            for q in ex['obj']:
                v = view(q)
                if lo[0] - pad <= v[0] <= hi[0] + pad and lo[1] - pad <= v[1] <= hi[1] + pad:
                    ghost_out.append(f"\\fill[red!60!black] {xy(v)} circle[radius=0.8pt];")
    out += ghost_out
    seg_dirs = {}   # point name -> list of unit directions (view space) of incident drawn lines
    named = {k: v for k, v in env.items() if isinstance(v, np.ndarray) and k[0].isupper()}
    _np = list(named.values())
    fig_scale = max([norm(p - q) for p in _np for q in _np] + [1.0])
    def note_dirs(a, b, both=False):
        for k, p in named.items():
            for q, r in ((a, b), (b, a)):
                if norm(p - q) < 1e-7 and norm(r - q) > 1e-9:
                    d = unit(view(r) - view(q))
                    seg_dirs.setdefault(k, []).extend([d, -d] if both else [d])
            # point lying inside the segment/line: both directions
            if norm(p - a) > 1e-7 and norm(p - b) > 1e-7:
                u = unit(b - a)
                if abs(cross(u, p - a)) < 1e-7 * max(1, norm(b - a)):
                    d = unit(view(b) - view(a)); seg_dirs.setdefault(k, []).extend([d, -d])
    def reach(a, b, ray=False):
        """Parameter range (along a->b) that covers a, b and every named point on line ab."""
        u = unit(b - a); L = norm(b - a); s0, s1 = 0.0, L
        for k, p in named.items():
            if k in hidden: continue
            if abs(cross(u, p - a)) < 1e-7 * max(1.0, L):
                s = float(np.dot(p - a, u))
                if ray and s < 0: continue
                s0, s1 = min(s0, s), max(s1, s)
        return s0, s1, u
    def stylestr(stl, new):
        parts = []
        for w in ('dashed', 'dotted', 'thick', 'thin'):
            if stl.get(w): parts.append(w)
        if 'color' in stl: parts.append(f"draw={COLORS.get(stl['color'], 'black')}")
        elif new: parts.append(f"draw={ACCENT}")
        if new: parts.append('semithick')
        return ','.join(parts)
    fills = []
    for obj, stl, new, opts in draws:
        ss = stylestr(stl, new)
        if isinstance(obj, Polygon):
            pts = [view(p) for p in obj.pts]
            path = ' -- '.join(xy(p) for p in pts) + ' -- cycle'
            if 'fill' in stl:
                fills.append(f"\\fill[{COLORS.get(stl['fill'], 'orange')}, opacity={stl.get('opacity', 0.25)}] {path};")
            out.append(f"\\draw[{ss}] {path};")
            for i in range(len(obj.pts)):
                a, b = obj.pts[i], obj.pts[(i + 1) % len(obj.pts)]
                note_dirs(a, b)
                # side extended to the named points that lie on its line (outside the side)
                s0, s1, u = reach(a, b)
                L = norm(b - a)
                if s0 < -1e-9:
                    out.append(f"\\draw[{ss}] {xy(view(a))} -- {xy(view(a + s0 * u))};"); note_dirs(a + s0 * u, a, both=False)
                if s1 > L + 1e-9:
                    out.append(f"\\draw[{ss}] {xy(view(b))} -- {xy(view(a + s1 * u))};"); note_dirs(b, a + s1 * u, both=False)
        elif isinstance(obj, Segment):
            s0, s1, u = reach(obj.a, obj.b) if not (opts and opts.get('reach') == 'false') else (0.0, norm(obj.b - obj.a), unit(obj.b - obj.a))
            P0, P1 = obj.a + s0 * u, obj.a + s1 * u
            out.append(f"\\draw[{ss}] {xy(view(P0))} -- {xy(view(P1))};"); note_dirs(P0, P1)
        elif isinstance(obj, Line):
            a = obj.a if obj.a is not None else obj.p
            u = unit((obj.b - obj.a) if obj.a is not None and obj.b is not None else obj.d)
            ext = float(opts.get('extend', 0)) if opts else 0.0
            # named points on this line, as positions along u
            ss_ = [float(np.dot(p - a, u)) for k, p in named.items()
                   if k not in hidden and abs(cross(u, p - a)) < 1e-7 * fig_scale]
            if isinstance(obj, Ray): ss_ = [s for s in ss_ if s >= -1e-9] + [0.0]
            if ss_ and max(ss_) - min(ss_) > 1e-6 * fig_scale:
                # draw only the segment between the two farthest named points
                s0, s1 = min(ss_), max(ss_); L = s1 - s0
                q0, q1 = a + (s0 - ext * L) * u, a + (s1 + ext * L) * u
                P0, P1 = view(q0), view(q1)
            else:
                # fewer than two named points: clip to the figure box
                P0, P1 = clip_line(a, u)
                q0, q1 = a, a + u
            out.append(f"\\draw[{ss}] {xy(P0)} -- {xy(P1)};"); note_dirs(q0, q1, both=True)
        elif isinstance(obj, Arc):
            c = view(obj.c); r = obj.r * view.k
            a0 = math.degrees(math.atan2(*view.dir([math.cos(obj.a0), math.sin(obj.a0)])[::-1]))
            a1 = math.degrees(math.atan2(*view.dir([math.cos(obj.a0 + obj.sweep), math.sin(obj.a0 + obj.sweep)])[::-1]))
            sweep = (a1 - a0) % 360
            if view.flip: a0, sweep = a1, (a0 - a1) % 360
            start = c + r * np.array([math.cos(math.radians(a0)), math.sin(math.radians(a0))])
            out.append(f"\\draw[{ss}] {xy(start)} arc[start angle={a0:.2f}, delta angle={sweep:.2f}, radius={r:.3f}];")
            for k, p in named.items():
                if abs(norm(p - obj.c) - obj.r) < 1e-7 * max(1, obj.r):
                    t = unit(rot90(view(p) - c)); seg_dirs.setdefault(k, []).extend([t, -t])
        elif isinstance(obj, Circle):
            c = view(obj.c); r = obj.r * view.k
            out.append(f"\\draw[{ss}] {xy(c)} circle[radius={r:.3f}];")
            for k, p in named.items():
                if abs(norm(p - obj.c) - obj.r) < 1e-7 * max(1, obj.r):
                    t = unit(rot90(view(p) - c)); seg_dirs.setdefault(k, []).extend([t, -t])
    out = out[:1] + fills + out[1:]
    # marks
    for s in st_all:
        if s['kind'] != 'mark': continue
        col = f"draw={ACCENT}" if is_new(s) else ''
        for it in s['items']:
            op, a, o = it['op'], it['args'], it.get('opts', {})
            if op == 'right_angle':
                A, B, C = [view(model.ev(x, env)) for x in a]; u, v = unit(A - B) * 0.22, unit(C - B) * 0.22
                out.append(f"\\draw[{col}] {xy(B + u)} -- {xy(B + u + v)} -- {xy(B + v)};")
            elif op == 'angle_mark':
                A, B, C = [view(model.ev(x, env)) for x in a]; n = int(o.get('arcs', 1.0))
                a0 = math.degrees(math.atan2(*(A - B)[::-1])); a1 = math.degrees(math.atan2(*(C - B)[::-1]))
                sw = (a1 - a0) % 360
                if sw > 180: a0, sw = a1, 360 - sw
                for j in range(n):
                    rr = 0.38 + 0.07 * j; st = B + rr * np.array([math.cos(math.radians(a0)), math.sin(math.radians(a0))])
                    out.append(f"\\draw[{col}] {xy(st)} arc[start angle={a0:.2f}, delta angle={sw:.2f}, radius={rr:.3f}];")
            elif op == 'equal':
                n = int(o.get('ticks', 1.0))
                for pr in a:
                    P1, P2 = view(env[pr['args'][0]]), view(env[pr['args'][1]]); m = (P1 + P2) / 2
                    u, w = unit(P2 - P1), rot90(unit(P2 - P1))
                    for j in range(n):
                        c = m + (j - (n - 1) / 2) * 0.07 * u
                        out.append(f"\\draw[{col}] {xy(c - 0.1 * w)} -- {xy(c + 0.1 * w)};")
    # points and labels
    others = [view(p) for k, p in named.items() if k not in hidden]
    centroid = np.mean(others, axis=0) if others else np.zeros(2)
    # points that coincide get one dot and one label, e.g. "D \equiv G"
    groups, seen = [], set()
    for k, p in named.items():
        if k in hidden or k in seen: continue
        same = [j for j, q in named.items() if j not in hidden and norm(p - q) < 1e-6 * max(1, view.k)]
        seen |= set(same); groups.append(same)
    for grp in groups:
        k = grp[0]; p = named[k]
        for j in grp[1:]: seg_dirs.setdefault(k, []).extend(seg_dirs.get(j, []))
        q = view(p)
        out.append(f"\\fill {xy(q)} circle[radius=1.4pt];")
        lab = labels.get(k)
        if lab and lab['pos'] != 'auto':
            amap = {'n': 'south', 's': 'north', 'e': 'west', 'w': 'east', 'ne': 'south west', 'nw': 'south east', 'se': 'north west', 'sw': 'north east'}
            anchor = amap[lab['pos']]
        else:
            _, anchor = place_label(q, seg_dirs.get(k, []), [o for o in others if norm(o - q) > 1e-6], centroid)
        text = lab['text'] if lab and lab['text'] else (tex_name(k) if len(grp) == 1 else '$' + r' \equiv '.join(n.strip('$') for n in map(tex_name, grp)) + '$')
        out.append(f"\\node[anchor={anchor}, inner sep=2pt, font=\\small] at {xy(q)} {{{text}}};")
    for k, lab in labels.items():
        v = env.get(k)
        if isinstance(v, Circle) and lab['text']:
            c = view(v.c); r = v.r * view.k
            best = max(range(8), key=lambda j: min([norm(c + r * np.array([math.cos(j * math.pi / 4), math.sin(j * math.pi / 4)]) - o) for o in others] + [9.0]))
            a = best * math.pi / 4; q = c + (r + 0.05) * np.array([math.cos(a), math.sin(a)])
            anchors = ['west', 'south west', 'south', 'south east', 'east', 'north east', 'north', 'north west']
            out.append(f"\\node[anchor={anchors[best]}, font=\\small] at {xy(q)} {{{lab['text']}}};")
    out.append(r"\end{tikzpicture}")
    return '\n'.join(out)
