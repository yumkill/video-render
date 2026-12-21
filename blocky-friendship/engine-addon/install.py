"""Add the Blocky Friendship Shorts parts to a copy of the Town Story Engine.

    python install.py <engine folder>            add them
    python install.py <engine folder> --check    only say what would change

Adds new files and makes small edits to seven engine files. Every file it changes is copied to
<engine folder>/addon_backup first. Nothing is written unless every edit fits. Safe to run twice.
"""
import argparse
import json
import os
import shutil
import sys

HERE = os.path.dirname(os.path.abspath(__file__))


def read(path):
    with open(path, encoding="utf-8", newline="") as fh:
        return fh.read()


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("engine")
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args()
    engine = os.path.abspath(a.engine)
    if not os.path.isfile(os.path.join(engine, "bounce", "run.py")):
        sys.exit("That is not the engine folder (no bounce/run.py in it): " + engine)

    todo, bad = {}, []                                    # path inside the engine -> new text
    files = os.path.join(HERE, "files")
    for folder, _, names in os.walk(files):
        for n in sorted(names):
            if not n.endswith((".py", ".json")):
                continue
            src = os.path.join(folder, n)
            rel = os.path.relpath(src, files).replace(os.sep, "/")
            dst = os.path.join(engine, rel)
            text = read(src)
            if not os.path.exists(dst) or read(dst).replace("\r\n", "\n") != text.replace("\r\n", "\n"):
                todo[rel] = text

    with open(os.path.join(HERE, "patches.json"), encoding="utf-8") as fh:
        patches = json.load(fh)
    for rel in dict.fromkeys(p["file"] for p in patches):
        path = os.path.join(engine, rel)
        if not os.path.isfile(path):
            bad.append(rel + " is missing")
            continue
        raw = read(path)
        text = old = raw.replace("\r\n", "\n")
        for p in (p for p in patches if p["file"] == rel):
            if p["replace"] in text:                      # already there
                continue
            if text.count(p["find"]) != 1:
                bad.append("%s: this line was not found: %s" % (rel, p["find"].strip().splitlines()[-1][:80]))
                continue
            text = text.replace(p["find"], p["replace"])
        if text != old:
            todo[rel] = text.replace("\n", "\r\n") if "\r\n" in raw else text

    if bad:
        sys.exit("Nothing was changed. This engine is a different version, or was edited:\n  " + "\n  ".join(bad))
    if not todo:
        print("Already installed.")
        return
    for rel, text in todo.items():
        dst = os.path.join(engine, rel)
        print("%s %s" % ("edit" if os.path.exists(dst) else "add ", rel))
        if a.check:
            continue
        if os.path.exists(dst):
            keep = os.path.join(engine, "addon_backup", rel)
            if not os.path.exists(keep):
                os.makedirs(os.path.dirname(keep), exist_ok=True)
                shutil.copy2(dst, keep)
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        with open(dst, "w", encoding="utf-8", newline="") as fh:
            fh.write(text)
    print("Check only: nothing was changed." if a.check else "Done.")


if __name__ == "__main__":
    main()
