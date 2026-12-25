#!/usr/bin/env python3
"""Extract and organise media assets from a PPTX deck.

Usage:
    python scripts/extract-pptx-assets.py "path/to/deck.pptx" [--out assets-src]

For each deck this produces:
    assets-src/<deck-slug>/media/*        deduplicated media files
    assets-src/<deck-slug>/manifest.json  per-asset: source slide(s), size, hash,
                                          nearby slide text (alt-text seed)

Dedupe is by SHA-1 of file content — decks repeat logos/badges heavily.
Optimised web derivatives are produced separately by scripts/optimize-images.mjs;
nothing in assets-src/ is served directly.
"""
import argparse
import hashlib
import json
import re
import shutil
import sys
import zipfile
from pathlib import Path
from xml.etree import ElementTree

NS = {
    "p": "http://schemas.openxmlformats.org/presentationml/2006/main",
    "a": "http://schemas.openxmlformats.org/drawingml/2006/main",
    "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
}
KEEP_EXT = {".png", ".jpg", ".jpeg", ".gif", ".svg", ".webp", ".mp4", ".emf", ".wdp"}


def slugify(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


def slide_texts(zf: zipfile.ZipFile, slide_name: str) -> str:
    try:
        root = ElementTree.fromstring(zf.read(slide_name))
    except ElementTree.ParseError:
        return ""
    texts = [t.text.strip() for t in root.iter(f"{{{NS['a']}}}t") if t.text and t.text.strip()]
    return " | ".join(texts[:8])


def slide_image_rels(zf: zipfile.ZipFile, slide_name: str) -> dict[str, str]:
    """rel id -> media path for one slide."""
    rels_name = slide_name.replace("slides/", "slides/_rels/") + ".rels"
    if rels_name not in zf.namelist():
        return {}
    root = ElementTree.fromstring(zf.read(rels_name))
    out = {}
    for rel in root:
        target = rel.get("Target", "")
        if "media/" in target:
            out[rel.get("Id")] = "ppt/media/" + target.split("media/")[-1]
    return out


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("deck")
    ap.add_argument("--out", default="assets-src")
    args = ap.parse_args()

    deck = Path(args.deck)
    if not deck.exists():
        print(f"error: {deck} not found", file=sys.stderr)
        return 1

    deck_slug = slugify(deck.stem)
    out_dir = Path(args.out) / deck_slug
    media_dir = out_dir / "media"
    media_dir.mkdir(parents=True, exist_ok=True)

    zf = zipfile.ZipFile(deck)
    names = zf.namelist()
    slides = sorted(
        (n for n in names if re.fullmatch(r"ppt/slides/slide\d+\.xml", n)),
        key=lambda n: int(re.search(r"\d+", n).group()),
    )

    # media path -> context
    usage: dict[str, dict] = {}
    for slide_name in slides:
        slide_no = int(re.search(r"\d+", slide_name).group())
        context = slide_texts(zf, slide_name)
        for media_path in slide_image_rels(zf, slide_name).values():
            entry = usage.setdefault(media_path, {"slides": [], "context": context})
            entry["slides"].append(slide_no)

    seen_hashes: dict[str, str] = {}
    manifest = []
    for media_path in sorted(n for n in names if n.startswith("ppt/media/")):
        ext = Path(media_path).suffix.lower()
        if ext not in KEEP_EXT:
            continue
        data = zf.read(media_path)
        digest = hashlib.sha1(data).hexdigest()
        if digest in seen_hashes:
            # duplicate content — record the extra usage on the canonical entry
            for m in manifest:
                if m["sha1"] == digest:
                    m["duplicates"].append(media_path)
                    extra = usage.get(media_path, {}).get("slides", [])
                    m["slides"] = sorted(set(m["slides"]) | set(extra))
            continue
        out_name = f"{digest[:10]}{ext}"
        seen_hashes[digest] = out_name
        (media_dir / out_name).write_bytes(data)
        info = usage.get(media_path, {})
        manifest.append({
            "file": f"media/{out_name}",
            "original": media_path,
            "duplicates": [],
            "bytes": len(data),
            "sha1": digest,
            "slides": sorted(info.get("slides", [])),
            "context": info.get("context", ""),
            "alt": "",          # fill during curation
            "category": "",     # logos | clients | cases | activations | badges | misc
        })

    (out_dir / "manifest.json").write_text(
        json.dumps({"deck": deck.name, "assets": manifest}, indent=2), encoding="utf8"
    )
    total = sum(m["bytes"] for m in manifest)
    print(f"{deck.name}: {len(manifest)} unique assets ({total/1e6:.1f} MB) -> {out_dir}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
