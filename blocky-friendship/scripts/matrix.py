"""Split a frame range into parallel render parts.

    python matrix.py <total_frames> <frames_spec> <parts>

frames_spec: "all" or "a-b" (1-based, inclusive). Prints a JSON list of
{"part": i, "name": "pNN", "f0": a, "f1": b} covering the range exactly,
no gaps, no overlaps. Parts are clamped to the frame count.
"""
import json
import sys


def main():
    total = int(sys.argv[1])
    spec = sys.argv[2].strip()
    parts = max(1, int(sys.argv[3]))
    if spec == "all":
        start, end = 1, total
    else:
        a, b = spec.split("-", 1)
        start, end = int(a), int(b)
    start = max(1, start)
    end = min(total, end)
    if end < start:
        sys.exit("empty frame range: %s (total %d)" % (spec, total))
    count = end - start + 1
    parts = min(parts, count)
    base, extra = divmod(count, parts)
    out, cur = [], start
    for i in range(parts):
        size = base + (1 if i < extra else 0)
        out.append({"part": i, "name": "p%02d" % i, "f0": cur, "f1": cur + size - 1})
        cur += size
    print(json.dumps(out))


if __name__ == "__main__":
    main()
