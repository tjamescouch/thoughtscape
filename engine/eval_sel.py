"""Ask sel itself, so a browser copy can be checked against it.

    eval_sel.py FILE.sel            < one expression per line  > one value per line
    eval_sel.py --solve NAME FILE.sel                          > one line of json: the point it chose, unrounded

sel is the one installed (pip install selection-calculus), or a checkout of it named by SEL_PYTHON_SRC."""
import json, os, pathlib, sys

named = os.environ.get("SEL_PYTHON_SRC")
if named and not any((pathlib.Path(named).expanduser() / at / "sel" / "__init__.py").is_file() for at in ("", "src")):
    sys.exit(f"SEL_PYTHON_SRC is {named}, and there is no sel in it.")      # never quietly use another one
sys.path.pop(0)                    # this folder: its own sel/ would be taken for the package

if os.environ.get("SEL_PYTHON_SRC"):
    src = pathlib.Path(os.environ["SEL_PYTHON_SRC"]).expanduser()
    sys.path.insert(0, str(src / "src" if (src / "src" / "sel").is_dir() else src))
try:
    import sel  # noqa: E402
except ModuleNotFoundError as err:
    if err.name != "sel":
        raise
    sys.exit("sel is not installed. Run: pip install selection-calculus, or set SEL_PYTHON_SRC to a checkout of it.")

if sys.argv[1] == "--solve":
    w = sel.load(pathlib.Path(sys.argv[3])).run(sys.argv[2])
    print(json.dumps({
        "values": {k: [float(x) for x in v.reshape(-1)] for k, v in w.values.items()},
        "converged": bool(w.converged), "violation": float(w.violation), "says": str(w),
    }))
else:
    p = sel.load(pathlib.Path(sys.argv[1]))
    for line in sys.stdin.read().splitlines():
        if line.strip():
            print(repr(float(p.eval(line.strip()))))
