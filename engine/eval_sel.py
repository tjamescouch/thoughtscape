"""Evaluate expressions of a .sel file, so a browser copy can be checked against the sel itself.
Usage: eval_sel.py FILE.sel  < one expression per line  > one value per line"""
import sys, pathlib
sys.path.insert(0, "/Users/jamescouch/dev/selection-calculus/sel/src")
import sel  # noqa: E402

p = sel.load(pathlib.Path(sys.argv[1]))
for line in sys.stdin.read().splitlines():
    if line.strip():
        print(repr(float(p.eval(line.strip()))))
