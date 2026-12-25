#!/usr/bin/env python3
"""Slice the client logo-wall composite (master deck, slide 5) into tiles.

The wall is a uniform grid of dark-navy tiles separated by near-black gutters.
Detects gutters by row/column mean brightness, then crops each tile.

Usage: python scripts/slice-logo-wall.py <composite.png> <outdir>
"""
import sys
from pathlib import Path

from PIL import Image
import numpy as np


def find_bands(mask: np.ndarray, min_size: int) -> list[tuple[int, int]]:
    """Contiguous True runs of at least min_size -> (start, end) list."""
    bands, start = [], None
    for i, v in enumerate(mask):
        if v and start is None:
            start = i
        elif not v and start is not None:
            if i - start >= min_size:
                bands.append((start, i))
            start = None
    if start is not None and len(mask) - start >= min_size:
        bands.append((start, len(mask)))
    return bands


def main() -> int:
    src, outdir = Path(sys.argv[1]), Path(sys.argv[2])
    outdir.mkdir(parents=True, exist_ok=True)
    img = Image.open(src).convert("RGB")
    arr = np.asarray(img, dtype=np.float32)
    lum = arr.mean(axis=2)

    # tiles are brighter than the near-black gutters
    col_profile = lum.mean(axis=0)
    row_profile = lum.mean(axis=1)
    col_thresh = col_profile.min() + (col_profile.max() - col_profile.min()) * 0.25
    row_thresh = row_profile.min() + (row_profile.max() - row_profile.min()) * 0.25

    cols = find_bands(col_profile > col_thresh, min_size=60)
    rows = find_bands(row_profile > row_thresh, min_size=40)
    print(f"grid detected: {len(rows)} rows x {len(cols)} cols")

    n = 0
    for r, (y0, y1) in enumerate(rows):
        for c, (x0, x1) in enumerate(cols):
            tile = img.crop((x0, y0, x1, y1))
            # skip mostly-black tiles (cropped edges of the composite)
            t = np.asarray(tile.convert("L"), dtype=np.float32)
            if t.mean() < 12:
                continue
            n += 1
            tile.save(outdir / f"tile-r{r + 1}c{c + 1}.png")
    print(f"wrote {n} tiles -> {outdir}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
