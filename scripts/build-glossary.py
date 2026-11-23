#!/usr/bin/env python3
"""Build content/Open_Lakehouse_Wiki/Glossary.wiki from the concept articles.

Every article in content/Main/ with [[Category:Concepts]] or
[[Category:Glossary terms]] gets one entry: its title, linked, and the first
sentence of its lead paragraph (citations removed, bold removed, wiki links
kept). Run it after adding or editing a concept article, then sync.
"""
import glob
import os
import re

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
MAIN = os.path.join(ROOT, "content", "Main")
OUT = os.path.join(ROOT, "content", "Open_Lakehouse_Wiki", "Glossary.wiki")


def lead_sentence(text: str) -> str:
    for para in text.split("\n"):
        if "'''" in para and not para.startswith(("{", "|", "!", "<", "=", "*", "#")):
            break
    else:
        return ""
    para = re.sub(r"<ref[^>]*/>", "", para)
    para = re.sub(r"<ref[^>]*>.*?</ref>", "", para)
    match = re.match(r"(.+?[a-z0-9\)\]>]\.)(\s|$)", para)
    sentence = match.group(1) if match else para
    return sentence.replace("'''", "").strip()


entries = []
for path in glob.glob(os.path.join(MAIN, "*.wiki")):
    text = open(path, encoding="utf-8").read()
    if "[[Category:Concepts]]" not in text and "[[Category:Glossary terms]]" not in text:
        continue
    title = os.path.basename(path)[:-5].replace("_", " ")
    shown = re.search(r"\{\{DISPLAYTITLE:([^}]+)\}\}", text)
    label = shown.group(1).strip() if shown else title
    sentence = lead_sentence(text)
    if sentence:
        entries.append((title, label, sentence))

entries.sort(key=lambda e: e[1].lower())

lines = [
    "Short definitions of the terms used across the open lakehouse. Each term links to its full article, "
    "which has sources, examples and, where it applies, whether the subject is deprecated. "
    "This page is generated from the articles' first sentences by "
    "<code>scripts/build-glossary.py</code>; edit the article, not this page.",
    "",
    "__NOTOC__",
    '<div class="olw-glossary">',
]
letter = None
for title, label, sentence in entries:
    first = label[0].upper()
    if first != letter:
        letter = first
        lines += ["</div>", f"== {letter} ==", '<div class="olw-glossary">']
    lines.append(f"; [[{title}]]" if label == title else f"; [[{title}|{label}]]")
    lines.append(f": {sentence}")
lines += ["</div>", "", "{{Navbox open lakehouse}}"]

text = "\n".join(lines).replace('<div class="olw-glossary">\n</div>\n', "")
with open(OUT, "w", encoding="utf-8") as f:
    f.write(text + "\n")
print(f"Wrote {len(entries)} entries to {os.path.relpath(OUT, ROOT)}")
