#!/usr/bin/env python3
"""Turn a part's .sel file into a browser module and shader text. Only someone who changes a .sel runs this.

    python3 engine/tools/compile_sel.py terrain          reads engine/sel/terrain.sel, writes
                                                         engine/gen/terrain.mjs         export function height(x, z)
                                                         engine/gen/terrain.glsl.mjs    export const glsl = { height: "float terrain_height(...)" }
                                                         engine/gen/terrain.wgsl.mjs    export const wgsl = { ... }, if the .sel asks
    python3 engine/tools/compile_sel.py terrain --root DIR    the same with DIR/sel and DIR/gen

What is compiled: every function of plain numbers, name(x, z) = ..., and every number, name = ....  A choice made
with @ is left out.  Comments in the .sel steer it, each on a line of its own:

    -- compile: wgsl                 write the .wgsl.mjs too
    -- compile: skip name other      leave these out: they take or give lists, say

Each function stands alone, with whatever it calls written into it, so a shader takes only the ones it needs. In
shaders a name carries its part, terrain_height, so that two parts can share one shader.

sel2metal reads the file, takes the derivatives and lowers it to single steps; this writes those steps out in each
language. Then sel itself is asked for every function at a few points, and nothing is written unless all agree.

Moved from hair trigger's src/scripts/compile_sel_to_webgl.py, by the same author, MIT."""
import argparse, dataclasses, hashlib, math, os, pathlib, re, shutil, subprocess, sys, tempfile

sys.dont_write_bytecode = True      # the compilers' folders are read, never written
ENGINE = pathlib.Path(__file__).resolve().parents[1]
BESIDE = ENGINE.parents[1]          # the folder this repo is in
POINTS, AGREE = 12, 1e-9


class Refused(Exception):
    pass


# ---- the two compilers ----------------------------------------------------------------------------------------------

def find_sel():
    """Import sel: $SEL_PYTHON_SRC, else installed, else a checkout beside this repo or in ~/dev."""
    def load():
        try:
            import sel
            from sel import nodes, printer
            return sel, nodes, printer
        except ModuleNotFoundError as err:
            if (err.name or "").split(".")[0] != "sel":
                raise Refused(f"sel was found but needs the python package {err.name}")
            for name in [m for m in sys.modules if m.split(".")[0] == "sel"]:
                del sys.modules[name]           # some other package of that name
            return None

    named = os.environ.get("SEL_PYTHON_SRC")
    checkout = "selection-calculus/sel/src"
    for src in [pathlib.Path(named).expanduser()] if named else [None, BESIDE / checkout, pathlib.Path.home() / "dev" / checkout]:
        if src is None:
            found = load()
        elif (src / "sel" / "nodes.py").exists():
            sys.path.insert(0, str(src))
            found = load()
        else:
            found = None
        if found:
            return found
    return None


def find_sel2metal():
    named = os.environ.get("SEL2METAL_BIN")
    built = "sel2metal/build/sel2metal"
    for path in [named] if named else [shutil.which("sel2metal"), BESIDE / built, pathlib.Path.home() / "dev" / built]:
        if path and os.access(pathlib.Path(path).expanduser(), os.X_OK) and pathlib.Path(path).expanduser().is_file():
            return str(pathlib.Path(path).expanduser())
    return None


def sel_version(sel):
    project = pathlib.Path(sel.__file__).resolve().parents[2] / "pyproject.toml"
    found = project.exists() and re.search(r'^version = "(.+)"', project.read_text(), re.M)
    if found:
        return found[1]
    from importlib.metadata import version
    return version("selection-calculus")


# ---- from .sel to single steps --------------------------------------------------------------------------------------

def survives(text):
    """sel2metal prints a number with six digits. Does this one come through whole?"""
    return float(f"{float(text):g}") == float(text)


def hoist(tree, N, settled, numbers, q, first):
    """Hand every function its numbers in a list, q[first], q[first + 1], ..., which sel2metal can neither round nor
    fold together, and keep them here in full. settled: {name: value} of the numbers the file defines.
    numbers, {value: place in q}, is filled in."""
    takes = {d.name for d in tree if isinstance(d, N.Def) and d.params}
    everyone = N.Name(q)

    def place(value):
        return N.Index(everyone, (N.Num(str(numbers.setdefault(value, first + len(numbers)))),))

    def worth(e, own):
        """The value of an expression made of written numbers only, else None."""
        if isinstance(e, N.Num):
            return float(e.text)
        if isinstance(e, N.Name) and e.id in settled and e.id not in own:
            return settled[e.id]
        if isinstance(e, N.Neg):
            v = worth(e.expr, own)
            return None if v is None else -v
        if isinstance(e, N.BinOp) and e.op in "+-*/":
            v, w = worth(e.left, own), worth(e.right, own)
            if v is not None and w is not None and not (e.op == "/" and w == 0):
                return v + w if e.op == "+" else v - w if e.op == "-" else v * w if e.op == "*" else v / w
        return None

    def names_within(e):
        if isinstance(e, tuple):
            return set().union(*map(names_within, e))
        own = {e.name} if type(e).__name__.startswith("Bind") and hasattr(e, "name") else set()
        if isinstance(e, N.Def):
            own |= {e.name}
        return own.union(*(names_within(getattr(e, f.name)) for f in dataclasses.fields(e))) if dataclasses.is_dataclass(e) else own

    def walk(e, own, whole=False):
        """own: names that mean something else here. whole: an integer here may be a size or an index, so it stays."""
        if whole and isinstance(e, N.Num) and e.text.isdigit():
            return e
        v = worth(e, own)
        if v is not None:
            return e if whole and isinstance(e, N.Name) else place(v)
        if isinstance(e, N.App) and isinstance(e.fn, N.Num):            # 2 x
            return N.BinOp("*", walk(e.fn, own, whole), walk(e.arg, own, whole))
        if isinstance(e, N.App) and isinstance(e.fn, N.Name) and e.fn.id in takes - own:
            return N.Call(e.fn, (walk(e.arg, own, whole), everyone))
        if isinstance(e, N.Call) and isinstance(e.fn, N.Name) and e.fn.id in takes - own:
            return N.Call(e.fn, (*walk(e.args, own, whole), everyone))
        if isinstance(e, N.BinOp) and e.op == "^" and isinstance(e.right, N.Num) and survives(e.right.text):
            return N.BinOp("^", walk(e.left, own, whole), e.right)
        if isinstance(e, N.Index):
            return N.Index(walk(e.base, own, whole), e.args)
        if isinstance(e, N.Binder):
            return dataclasses.replace(e, body=walk(e.body, own, e.kind != "grad" or whole))
        if isinstance(e, N.Def):
            return dataclasses.replace(e, body=walk(e.body, own, whole), where=walk(e.where, own, True))
        if isinstance(e, tuple):
            return tuple(walk(x, own, whole) for x in e)
        if dataclasses.is_dataclass(e):
            return type(e)(*(walk(getattr(e, f.name), own, whole) for f in dataclasses.fields(e)))
        return e

    out = []
    for d in tree:
        if isinstance(d, N.Def) and d.name in settled:
            v = settled[d.name]
            out.append(dataclasses.replace(d, where=(), body=N.Num(str(int(v)) if v == int(v) and v >= 0 else repr(abs(v)))))
            if v < 0:
                out[-1] = dataclasses.replace(out[-1], body=N.Neg(out[-1].body))
        elif isinstance(d, N.Def) and d.params:
            own = set(d.params) | names_within(d.body) | names_within(d.where)
            out.append(dataclasses.replace(walk(d, own), params=(*d.params, q)))
    return out


def chooses(e, N):
    if isinstance(e, N.Binder) and e.kind in ("argmin", "argmax", "soft"):
        return True
    if isinstance(e, (tuple, list)):
        return any(chooses(x, N) for x in e)
    return dataclasses.is_dataclass(e) and any(chooses(getattr(e, f.name), N) for f in dataclasses.fields(e))


def lower(binary, source, wanted, numbers, q, first):
    """Ask sel2metal for the steps of each function. Gives {name: (params, steps, result)}."""
    lines = [source]
    for name, params in wanted.items():
        lines.append(f"ir_{name} = @[{q}: [{first + len(numbers)}]] {name}({', '.join([*(f'{q}[{i}]' for i in range(len(params))), q])})")
    values = {at: value for value, at in numbers.items()}
    out, wrong = {}, []
    with tempfile.TemporaryDirectory() as tmp:
        path = pathlib.Path(tmp) / "part.sel"
        path.write_text("\n".join(lines) + "\n", encoding="utf-8")
        for name, params in wanted.items():
            run = subprocess.run([binary, "ir", path, f"ir_{name}"], capture_output=True, text=True)
            try:
                if run.returncode:
                    raise Refused(run.stderr.strip().replace(f"ir_{name}", name) or "sel2metal stopped without saying why")
                out[name] = read_steps(run.stdout, params, values)
            except Refused as err:
                wrong.append((name, err))
    if wrong:
        raise Refused("these cannot be written as functions of plain numbers:\n" + "\n".join(f"  {n}: {err}" for n, err in wrong)
                      + "\nRewrite them, or leave them out with a line  -- compile: skip " + " ".join(n for n, _ in wrong))
    return out


def read_steps(text, params, values):
    """Read sel2metal's forward steps, working out whatever does not depend on a parameter."""
    known, steps, seen = {}, [], {}     # known: step number -> ("num", value) | ("arg", i) | ("step", k) | ("all",)

    def is_num(v, x):
        return v == ("num", x)

    def add(op, args):
        if all(a[0] == "num" for a in args):
            return ("num", work_out(op, [a[1] for a in args]))
        if op == "Mul" and is_num(args[0], 1.0):
            return args[1]
        if op in ("Mul", "Div") and is_num(args[1], 1.0):
            return args[0]
        if op == "Pow" and args[1][0] == "num":
            p = args[1][1]
            if p == 1.0:
                return args[0]
            if p == 0.5:
                return add("Sqrt", args[:1])
            if p == int(p) and 2 <= abs(p) <= 64:       # by multiplying, so that every browser gets the same bits
                half = add("Pow", [args[0], ("num", float(abs(p) // 2))])
                whole = add("Mul", [half, half])
                if abs(p) % 2:
                    whole = add("Mul", [whole, args[0]])
                return whole if p > 0 else add("Div", [("num", 1.0), whole])
            if p == -1.0:
                return add("Div", [("num", 1.0), args[0]])
        key = (op, tuple(args))
        if key not in seen:
            steps.append((op, args))
            seen[key] = ("step", len(steps) - 1)
        return seen[key]

    body = text.split("(forward)", 1)[1].split("\n; target ", 1)[0]
    for line in body.splitlines():
        line = line.strip()
        if line.startswith("outputs:"):
            result = known[re.search(r"%(\d+)", line)[1]]
            used, todo = set(), [result]
            while todo:
                v = todo.pop()
                if v[0] == "step" and v[1] not in used:
                    used.add(v[1])
                    todo += steps[v[1]][1]
            return params, [(i, *steps[i]) for i in sorted(used)], result
        m = re.match(r"%(\d+) : (\S+|\[.*?\]) = (\w+)(.*)$", line)
        if not m:
            continue
        at, shape, op, rest = m.groups()
        args = [known[a] for a in re.findall(r"%(\d+)", rest)]
        if op == "Param":
            known[at] = ("all",)
        elif op == "Slice" and args == [("all",)]:
            i = int(re.search(r"(\d+)\.\.", rest)[1])
            known[at] = ("num", values[i]) if i in values else ("arg", i)
        elif op == "Reshape":
            known[at] = ("arg", 0) if args == [("all",)] else args[0]
        elif op == "Const":
            if shape != "()":
                raise Refused("it uses a list of numbers; write a sum out term by term")
            shown = re.search(r"\[(.+)\]", rest)[1]
            if len(re.sub(r"e.*|\D", "", shown).lstrip("0")) >= 6 and not re.fullmatch(r"\d+", shown):
                raise Refused(f"sel2metal rounded a number to {shown}; give it a name of its own, name = ...")
            known[at] = ("num", float(shown))
        elif op == "StopGrad":
            known[at] = args[0]
        elif op in OPS and shape == "()":
            known[at] = add(op, args)
        else:
            raise Refused(f"it needs {op} {shape}, which has no place in a function of plain numbers")
    raise Refused("sel2metal gave no result for it")


# ---- each step: worked out in python, then as written in javascript, glsl and wgsl ------------------------------------

def rem(a, b):
    return a - b * math.floor(a / b) if math.isinf(b) else a % b


OPS = {   # op: (python, js, glsl, wgsl); a js of None is the same as glsl
    "Add": (lambda a, b: a + b, "{0} + {1}", "{0} + {1}", "{0} + {1}"),
    "Sub": (lambda a, b: a - b, "{0} - {1}", "{0} - {1}", "{0} - {1}"),
    "Mul": (lambda a, b: a * b, "{0} * {1}", "{0} * {1}", "{0} * {1}"),
    "Div": (lambda a, b: a / b, "{0} / {1}", "{0} / {1}", "{0} / {1}"),
    "Neg": (lambda a: -a, "-{0}", "-{0}", "-{0}"),
    "Sin": (math.sin, "Math.sin({0})", "sin({0})", "sin({0})"),
    "Cos": (math.cos, "Math.cos({0})", "cos({0})", "cos({0})"),
    "Exp": (math.exp, "Math.exp({0})", "exp({0})", "exp({0})"),
    "Expm1": (math.expm1, "Math.expm1({0})", "(exp({0}) - 1.0)", "(exp({0}) - 1.0)"),
    "Log": (math.log, "Math.log({0})", "log({0})", "log({0})"),
    "Log1p": (math.log1p, "Math.log1p({0})", "log(1.0 + {0})", "log(1.0 + {0})"),
    "Tanh": (math.tanh, "Math.tanh({0})", "tanh({0})", "tanh({0})"),
    "Sigmoid": (lambda a: 1 / (1 + math.exp(-a)), "1 / (1 + Math.exp(-{0}))", "1.0 / (1.0 + exp(-{0}))", "1.0 / (1.0 + exp(-{0}))"),
    "Relu": (lambda a: max(a, 0.0), "Math.max({0}, 0)", "max({0}, 0.0)", "max({0}, 0.0)"),
    "Sqrt": (math.sqrt, "Math.sqrt({0})", "sqrt({0})", "sqrt({0})"),
    "Abs": (abs, "Math.abs({0})", "abs({0})", "abs({0})"),
    "Floor": (lambda a: float(math.floor(a)), "Math.floor({0})", "floor({0})", "floor({0})"),
    "Sign": (lambda a: float((a > 0) - (a < 0)), "Math.sign({0})", "sign({0})", "sign({0})"),
    "MaxElem": (max, "Math.max({0}, {1})", "max({0}, {1})", "max({0}, {1})"),
    "MinElem": (min, "Math.min({0}, {1})", "min({0}, {1})", "min({0}, {1})"),
    "Mod": (rem, "mod({0}, {1})", "mod({0}, {1})", "({0} - {1} * floor({0} / {1}))"),
    "Atan2": (math.atan2, "Math.atan2({0}, {1})", "atan({0}, {1})", "atan2({0}, {1})"),
    "Pow": (math.pow, "Math.pow({0}, {1})", "pow({0}, {1})", "pow({0}, {1})"),
    "CmpLt": (lambda a, b: float(a < b), "{0} < {1}", "{0} < {1}", "{0} < {1}"),
    "CmpLe": (lambda a, b: float(a <= b), "{0} <= {1}", "{0} <= {1}", "{0} <= {1}"),
    "CmpEq": (lambda a, b: float(a == b), "{0} === {1}", "{0} == {1}", "{0} == {1}"),
    "CmpNe": (lambda a, b: float(a != b), "{0} !== {1}", "{0} != {1}", "{0} != {1}"),
    "Where": (lambda c, a, b: a if c else b, "{0} ? {1} : {2}", "{0} ? {1} : {2}", "select({2}, {1}, {0})"),
}
JS, GLSL, WGSL = 1, 2, 3
JS_MOD = "const mod = (a, b) => { const r = a % b; return r !== 0 && r < 0 !== b < 0 ? r + b : r; };"


def work_out(op, args):
    try:
        return float(OPS[op][0](*args))
    except (ValueError, ZeroDivisionError, OverflowError):
        return math.nan


def run_steps(fn, point):
    params, steps, result = fn
    got = {}
    value = lambda v: v[1] if v[0] == "num" else point[v[1]] if v[0] == "arg" else got[v[1]]
    for i, op, args in steps:
        got[i] = work_out(op, [value(a) for a in args])
    return value(result)


def number(x, lang):
    if not math.isfinite(x):
        raise Refused("one of its numbers divides by zero or is too large")
    if lang == JS:
        return repr(int(x)) if x == int(x) and abs(x) < 1e15 else repr(x)
    if abs(x) > 3.4e38:
        raise Refused(f"{x} is too large for a shader")
    s = f"{x:.9g}"
    return s if "." in s or "e" in s else s + ".0"


JS_WORDS = set("""arguments await break case catch class const continue debugger default delete do else enum eval export extends
    false finally for function if implements import in instanceof interface let new null package private protected public
    return static super switch this throw true try typeof var void while with yield Math mod undefined NaN Infinity""".split())


def write_fn(name, fn, lang, part):
    params, steps, result = fn
    bad = [p for p in params if lang == JS and p in JS_WORDS]
    if bad or (lang == JS and name in JS_WORDS):
        raise Refused(f"{(bad or [name])[0]} is a word javascript keeps for itself; rename it")
    arg = (lambda p: p) if lang == JS else (lambda p: "a_" + p)     # so a parameter may be called sample, half, ...
    reg = "$" if lang == JS else "s"
    compares = {i for i, op, _ in steps if op.startswith("Cmp")}
    as_number = {v[1] for _, op, args in steps for j, v in enumerate(args)
                 if v[0] == "step" and v[1] in compares and not (op == "Where" and j == 0)}
    if result[0] == "step" and result[1] in compares:
        as_number.add(result[1])

    def text(v):
        return (f"({number(v[1], lang)})" if v[1] < 0 or str(v[1])[0] == "-" else number(v[1], lang)) if v[0] == "num" \
            else arg(params[v[1]]) if v[0] == "arg" else f"{reg}{v[1]}"

    lines = []
    for i, op, args in steps:
        words = [text(a) for a in args]
        if op == "Where":
            c = args[0]
            words[0] = (f"{reg}{c[1]}b" if c[0] == "step" and c[1] in compares
                        else f"({words[0]} {'!==' if lang == JS else '!='} {number(0.0, lang)})")
        made = OPS[op][lang].format(*words)
        if i in compares:
            lines.append({JS: f"const {reg}{i}b = {made};", GLSL: f"bool {reg}{i}b = {made};", WGSL: f"let {reg}{i}b = {made};"}[lang])
            if i not in as_number:
                continue
            made = {JS: f"{reg}{i}b ? 1 : 0", GLSL: f"{reg}{i}b ? 1.0 : 0.0", WGSL: f"select(0.0, 1.0, {reg}{i}b)"}[lang]
        lines.append({JS: f"const {reg}{i} = {made};", GLSL: f"float {reg}{i} = {made};", WGSL: f"let {reg}{i}: f32 = {made};"}[lang])
    lines.append(f"return {text(result)};")
    head = {JS: f"export function {name}({', '.join(params)})",
            GLSL: f"float {part}_{name}({', '.join('float ' + arg(p) for p in params)})",
            WGSL: f"fn {part}_{name}({', '.join(arg(p) + ': f32' for p in params)}) -> f32"}[lang]
    return head + " {\n" + "\n".join("  " + s for s in lines) + "\n}"


def write_number(name, value, lang, part):
    if lang == JS and name in JS_WORDS:
        raise Refused(f"{name} is a word javascript keeps for itself; rename it")
    v = number(value, lang)
    return {JS: f"export const {name} = {v};", GLSL: f"const float {part}_{name} = {v};", WGSL: f"const {part}_{name}: f32 = {v};"}[lang]


# ---- sel has the last word ------------------------------------------------------------------------------------------

def agree(program, fns):
    """Compare with sel, relative however small the value, at points of several sizes. Where sel has no number nor do we."""
    seed, asked, mine = 7, [], []
    for name, fn in fns.items():
        for k in range(POINTS):
            point = []
            for _ in fn[0]:
                seed = (seed * 1103515245 + 12345) % 2147483648
                point.append(round((seed / 2147483648 * 2 - (1 if k % 2 else 0)) * (1, 10, 100)[k % 3], 3))
            asked.append(f"{name}({', '.join(map(repr, point))})")
            mine.append(run_steps(fn, point))
    # one function at a time: a list of thousands of calls takes sel far longer than many short lists
    theirs = []
    for i in range(0, len(asked), 60):
        got = program.eval("[" + ", ".join(f"1.0 * {a}" for a in asked[i:i + 60]) + "]")
        theirs += [float(x) for x in got.reshape(-1)]
    for a, m, s in zip(asked, mine, theirs):
        both_nothing = not math.isfinite(m) and not math.isfinite(s)
        if not both_nothing and not abs(m - s) <= AGREE * max(abs(s), 1e-300) and not cancels(m, s):
            raise Refused(f"{a} is {m!r} here and {s!r} in sel")
    return len(asked)


def cancels(m, s):
    return abs(m) < 1e-12 and abs(s) < 1e-12       # both nothing but rounding left over from larger numbers


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("part")
    ap.add_argument("--root", type=pathlib.Path, default=ENGINE, help="the folder that holds sel/ and gen/ (engine/)")
    a = ap.parse_args()
    if not re.fullmatch(r"[a-z][a-z0-9]*(_[a-z0-9]+)*", a.part):
        raise Refused(f"a part's name is small letters, digits and single _, so that it can start a name in a shader; not {a.part}")
    src = a.root / "sel" / f"{a.part}.sel"
    if not src.exists():
        raise Refused(f"there is no {src}")

    found, binary = find_sel(), find_sel2metal()
    if not found or not binary:
        missing = " and ".join(n for n, f in (("sel", found), ("sel2metal", binary)) if not f)
        raise Refused(f"{missing} not found. Set SEL_PYTHON_SRC to the src folder of sel "
                      "(github.com/tjamescouch/sel) and SEL2METAL_BIN to the sel2metal program (github.com/tjamescouch/sel2metal).")
    sel, N, printer = found

    raw = src.read_bytes()
    text = raw.decode("utf-8")
    asks = [w.split() for w in re.findall(r"^\s*--\s*compile:\s*(.*)$", text, re.M)]
    for words in asks:
        if words != ["wgsl"] and words[:1] != ["skip"]:
            raise Refused(f"'-- compile: {' '.join(words)}' is not understood; there are 'wgsl' and 'skip name ...'")
    skip = {n for words in asks if words[0] == "skip" for n in words[1:]}

    tree = sel.parse(text)
    defs = [d for d in tree if isinstance(d, N.Def)]
    if skip - {d.name for d in defs}:
        raise Refused(f"'-- compile: skip' names what is not there: {', '.join(sorted(skip - {d.name for d in defs}))}")
    left = [d.name for d in defs if d.name in skip or (d.params is None and chooses(d.body, N))]
    wanted = {d.name: list(d.params or ()) for d in defs if d.name not in left}
    if not wanted:
        raise Refused(f"{src} defines no function or number to compile")

    program = sel.load(src)
    settled = {}
    for name in [n for n, params in wanted.items() if not params]:
        value = program.eval(name)
        if getattr(value, "shape", ()) != ():
            raise Refused(f"{name} is not one number; leave it out with a line  -- compile: skip {name}")
        settled[name] = float(value)
    numbers = {}
    q = "q"
    while re.search(rf"\b{q}\b", text):
        q += "q"
    first = max(map(len, wanted.values()))
    source = printer.to_ascii(hoist(tree, N, settled, numbers, q, first))
    fns = lower(binary, source, {n: params for n, params in wanted.items() if params}, numbers, q, first)
    count = agree(program, fns)
    fns = {n: fns[n] if n in fns else ([], [], ("num", settled[n])) for n in wanted}

    info = subprocess.run([binary, "info"], capture_output=True, text=True).stdout
    s2m = re.search(r"sel2metal (\S+)", info)
    head = (f"// Written by engine/tools/compile_sel.py. Do not edit: change sel/{a.part}.sel and run it again.\n"
            f"// sha256 of sel/{a.part}.sel: {hashlib.sha256(raw).hexdigest()}\n"
            f"// sel {sel_version(sel)}, sel2metal {s2m[1] if s2m else 'unknown'}\n")

    def written(lang):
        out = {}
        for name, fn in fns.items():
            try:
                out[name] = write_fn(name, fn, lang, a.part) if fn[0] else write_number(name, fn[2][1], lang, a.part)
            except Refused as err:
                raise Refused(f"{name}: {err}")
        return out

    js = "\n\n".join(written(JS).values())
    files = {f"{a.part}.mjs": head + "\n" + (JS_MOD + "\n\n" if " mod(" in js else "") + js + "\n"}
    for lang, ext in ((GLSL, "glsl"), (WGSL, "wgsl")):
        if lang == GLSL or ["wgsl"] in asks:
            body = ",\n\n".join(f"{name}: `{code}`" for name, code in written(lang).items())
            files[f"{a.part}.{ext}.mjs"] = f"{head}\nexport const {ext} = {{\n\n{body},\n\n}};\n"
    (a.root / "gen").mkdir(exist_ok=True)
    for name, body in files.items():
        (a.root / "gen" / name).write_text(body, encoding="utf-8")
    if ["wgsl"] not in asks:
        (a.root / "gen" / f"{a.part}.wgsl.mjs").unlink(missing_ok=True)
    print(f"{', '.join(files)}: {len(fns)} compiled, {count} values agree with sel" + (f"; left out: {', '.join(left)}" if left else ""))


if __name__ == "__main__":
    try:
        main()
    except Refused as err:
        sys.exit(f"compile_sel: {err}\nNothing was written.")
