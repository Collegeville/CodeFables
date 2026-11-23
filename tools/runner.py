"""Runs and measures CodeFables snippets for the bank builder (tools/build-bank.js).

Reads JSON from stdin: [{"key": ..., "code": ...}, ...]
Writes JSON to stdout: {key: {"out": printed text, "error": exception name or null,
                               "lines": non-blank lines, "nesting": deepest block nesting,
                               "constructs": sorted list of constructs used}}

Every answer in the puzzle bank comes from actually running the code here, never from
hand-typed expectations. The snippets are our own, written for the bank; this never runs
anything a player types.
"""
import ast
import contextlib
import io
import json
import signal
import sys

BLOCKS = (ast.For, ast.While, ast.If, ast.FunctionDef, ast.With, ast.Try)


def nesting(node, depth=0):
    deepest = depth
    for child in ast.iter_child_nodes(node):
        deepest = max(deepest, nesting(child, depth + 1 if isinstance(child, BLOCKS) else depth))
    return deepest


def constructs(tree):
    found = set()
    for node in ast.walk(tree):
        if isinstance(node, (ast.For, ast.While)):
            found.add("loop")
        elif isinstance(node, ast.If):
            found.add("conditional")
        elif isinstance(node, ast.FunctionDef):
            found.add("function")
        elif isinstance(node, (ast.List, ast.ListComp, ast.Subscript)):
            found.add("list")
    return sorted(found)


def timeout(signum, frame):
    raise TimeoutError("snippet ran too long")


def run(code):
    out = io.StringIO()
    error = None
    signal.signal(signal.SIGALRM, timeout)
    signal.alarm(3)
    try:
        with contextlib.redirect_stdout(out):
            exec(compile(code, "<puzzle>", "exec"), {"__name__": "__puzzle__"})
    except Exception as exc:  # the error itself can be the answer, e.g. ZeroDivisionError
        error = type(exc).__name__
    finally:
        signal.alarm(0)
    return out.getvalue().rstrip("\n"), error


def main():
    results = {}
    for item in json.load(sys.stdin):
        tree = ast.parse(item["code"])
        printed, error = run(item["code"])
        results[item["key"]] = {
            "out": printed,
            "error": error,
            "lines": sum(1 for line in item["code"].splitlines() if line.strip()),
            "nesting": nesting(tree),
            "constructs": constructs(tree),
        }
    json.dump(results, sys.stdout)


if __name__ == "__main__":
    main()
