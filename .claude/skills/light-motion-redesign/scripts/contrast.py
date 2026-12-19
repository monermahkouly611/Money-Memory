#!/usr/bin/env python3
"""WCAG contrast ratio for colour pairs.

    python3 contrast.py "#5b5d6b" "#ffffff" "#444bc4" "#ececfe"

Arguments are taken in pairs (foreground, background). Prints the ratio and
whether it passes AA for normal text (4.5:1) and for large text / UI (3:1).
Exit code 1 if any pair fails 4.5:1, so it can gate a build.
"""
import sys


def lum(hex_colour: str) -> float:
    h = hex_colour.lstrip("#")
    if len(h) == 3:
        h = "".join(c * 2 for c in h)
    rgb = [int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)]
    lin = [c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb]
    return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2]


def ratio(a: str, b: str) -> float:
    la, lb = sorted([lum(a), lum(b)], reverse=True)
    return (la + 0.05) / (lb + 0.05)


def main() -> int:
    args = sys.argv[1:]
    if len(args) < 2 or len(args) % 2:
        print(__doc__)
        return 2
    failed = False
    for fg, bg in zip(args[::2], args[1::2]):
        r = ratio(fg, bg)
        verdict = "AA" if r >= 4.5 else ("AA large/UI only" if r >= 3 else "FAIL")
        failed |= r < 4.5
        print(f"{fg} on {bg}: {r:.2f}:1  {verdict}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
