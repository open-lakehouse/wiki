#!/usr/bin/env python3
"""Spot-check converted pages against the live MediaWiki's plain text.

    python3 scripts/convert-wiki/fidelity.py Apache_Spark Category:Deprecated ...

Fetches each page's plain text from the live wiki (TextExtracts, which leaves
out tables, divs and references), strips the MDX page down the same way, and
lists live paragraphs that don't appear in the MDX. The live wiki can lag the
repo, so a difference is a hint to look at, not proof of a converter bug.
"""
import difflib
import json
import re
import sys
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
API = "https://openlakehouse.io/w/api.php"
DIRS = {"Category:": "category", "Open_Lakehouse_Wiki:": "project"}


def live_text(title: str) -> str | None:
    q = urllib.parse.urlencode({
        "action": "query", "prop": "extracts", "explaintext": 1, "titles": title.replace("_", " "),
        "format": "json", "formatversion": 2,
    })
    req = urllib.request.Request(f"{API}?{q}", headers={"User-Agent": "wiki-mdx-fidelity-check/1.0"})
    with urllib.request.urlopen(req, timeout=30) as r:
        page = json.load(r)["query"]["pages"][0]
    return None if page.get("missing") else page.get("extract", "")


def mdx_path(title: str) -> Path:
    for prefix, d in DIRS.items():
        if title.startswith(prefix):
            return ROOT / "src/content" / d / f"{title[len(prefix):]}.mdx"
    return ROOT / "src/content/wiki" / f"{title}.mdx"


def mdx_text(path: Path) -> str:
    s = path.read_text(encoding="utf-8")
    s = re.sub(r"\A---\n.*?\n---\n", "", s, flags=re.S)
    s = re.sub(r"<Ref\b[^>]*/>|<Ref\b[^>]*>.*?</Ref>", "", s, flags=re.S)
    s = re.sub(r"<(Status|Note|Warning)\b.*?</\1>|<(Main|SeeAlso|References)\b[^>]*/>", "", s, flags=re.S)
    s = re.sub(r"<table\b.*?</table>", "", s, flags=re.S)
    s = re.sub(r"^\|.*$", "", s, flags=re.M)  # GFM tables
    s = re.sub(r"^(`{3,}).*?^\1\s*$", "", s, flags=re.S | re.M)  # code blocks
    s = re.sub(r"\[([^\]]*)\]\((?:<[^>]*>|[^)\s]*)\)", r"\1", s)
    s = re.sub(r"</?[A-Za-z][^>]*>", " ", s)
    return s


def norm(s: str) -> str:
    s = s.replace("\\", "")
    return re.sub(r"\s+", " ", re.sub(r"[^0-9a-z]+", " ", s.lower())).strip()


def check(title: str) -> None:
    path = mdx_path(title)
    live = live_text(title)
    if live is None:
        print(f"{title}: not on the live wiki")
        return
    ours = norm(mdx_text(path))
    ours_paras = [norm(p) for p in re.split(r"\n\s*\n", mdx_text(path)) if norm(p)]
    missing = []
    total = 0
    for para in live.split("\n"):
        if re.match(r"\s*=+.*=+\s*$", para) or len(norm(para)) < 30:
            continue
        total += 1
        n = norm(para)
        if n in ours:
            continue
        best = max((difflib.SequenceMatcher(None, n, p).ratio() for p in ours_paras), default=0)
        if best < 0.9:
            missing.append((best, para.strip()))
    print(f"{title}: {total - len(missing)}/{total} live paragraphs found")
    for ratio, para in missing[:6]:
        print(f"   {ratio:.2f}  {para[:160]}")


if __name__ == "__main__":
    for t in sys.argv[1:]:
        check(t)
