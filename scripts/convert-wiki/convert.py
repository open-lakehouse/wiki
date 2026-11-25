#!/usr/bin/env python3
"""Convert the MediaWiki pages in content/ to MDX pages in src/content/.

    bun run convert:wiki            # all pages
    bun run convert:wiki -- --quiet # summary only

Follows docs/mdx-content.md. Main, Category and Open_Lakehouse_Wiki pages go to
src/content/wiki/, src/content/category/ and src/content/project/; templates
become frontmatter or components, so Template/ and MediaWiki/ are skipped. The
output is deterministic: running it twice changes nothing, and .mdx files whose
source is gone are removed. Anything that could not be converted faithfully is
listed in .convert-report.json and summarized at the end.

How it works: each page is parsed with mwparserfromhell. Self-contained nodes
(templates, links, refs, code, HTML tags) are swapped for opaque placeholder
tokens, leaving a skeleton of line-based markup (headings, lists, tables,
quotes) that is converted line by line, the way MediaWiki's own parser does.
The tokens are then expanded into their Markdown or JSX.
"""
from __future__ import annotations

import html
import json
import re
import sys
import unicodedata
from collections import Counter, defaultdict
from dataclasses import dataclass, field
from pathlib import Path

import mwparserfromhell as mw
from mwparserfromhell.nodes import (
    Comment,
    ExternalLink,
    Heading,
    HTMLEntity,
    Tag,
    Template,
    Text,
    Wikilink,
)
from mwparserfromhell.wikicode import Wikicode

ROOT = Path(__file__).resolve().parents[2]
SOURCES = [
    ("Main", "wiki", ""),
    ("Category", "category", "Category:"),
    ("Open_Lakehouse_Wiki", "project", "Open_Lakehouse_Wiki:"),
]
REPORT = ROOT / ".convert-report.json"

# Placeholder tokens: private-use characters never appear in the content.
TOK = re.compile("(\\d+)")
REF_TOK = re.compile("(\\d+)")
ANY_TOK = re.compile("\\d+|\\d+")

NAMESPACES = {
    "category": "Category",
    "open lakehouse wiki": "Open_Lakehouse_Wiki",
    "project": "Open_Lakehouse_Wiki",
    "special": "Special",
    "template": "Template",
    "user": "User",
    "help": "Help",
    "file": "File",
    "image": "File",
    "mediawiki": "MediaWiki",
}

STATUS_LABELS = {
    "active", "experimental", "maintenance", "proposed", "deprecated", "removed", "archived",
}
STATUS_CATEGORIES = {
    "deprecated": "Deprecated",
    "proposed": "Deprecation proposed",
    "removed": "Removed",
    "archived": "Archived",
    "maintenance": "Maintenance mode",
    "experimental": "Experimental",
}

INFOBOX_KEYS = {
    "software": ["name", "logo", "developer", "initial_release", "latest_release",
                 "latest_release_date", "written_in", "type_of", "license", "website",
                 "repo", "related"],
    "concept": ["name", "also_known_as", "field", "introduced", "key_parts",
                "implementations", "related"],
    "person": ["name", "image", "caption", "known_for", "role", "affiliations",
               "projects", "nationality", "website"],
}

CITE_PARAMS = {
    "url": "url", "title": "title", "author": "author", "publisher": "publisher",
    "date": "date", "access-date": "accessDate",
}
CITE_ORDER = ["url", "title", "author", "publisher", "date", "accessDate"]

# HTML-form tags kept as JSX, and the attributes each may keep.
INLINE_TAGS = {
    "small": (), "sup": (), "sub": (), "kbd": (), "abbr": ("title",), "span": ("id",),
    "u": (), "s": (), "del": (), "ins": (), "strong": (), "em": (), "b": (), "i": (),
    "var": (), "samp": (), "q": (),
}
HTML_TO_JSX = {"b": "strong", "i": "em"}

ASCII_PUNCT = set("!\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~")


def is_punct(c: str) -> bool:
    return c in ASCII_PUNCT or unicodedata.category(c).startswith("P")


def is_space(c: str) -> bool:
    return c == "" or c.isspace()


@dataclass
class Exp:
    """A placeholder's expansion: Markdown/JSX, plus how it sits in a line."""
    md: str
    kind: str  # inline | block | empty
    first: str = ""
    last: str = ""


@dataclass
class RefRec:
    name: str | None
    kind: str  # cite | text | reuse
    attrs: dict[str, str] = field(default_factory=dict)
    children: str = ""


@dataclass
class Report:
    issues: list[dict] = field(default_factory=list)
    stats: Counter = field(default_factory=Counter)

    def add(self, page: str, kind: str, detail: str) -> None:
        self.issues.append({"page": page, "kind": kind, "detail": detail[:300]})


# --------------------------------------------------------------------------
# Titles and links
# --------------------------------------------------------------------------

def ucfirst(s: str) -> str:
    return s[:1].upper() + s[1:]


def norm_title(raw: str) -> tuple[str, str]:
    """MediaWiki-normalize a link target: (Title_for_url, fragment)."""
    t = html.unescape(raw).strip().lstrip(":").strip()
    page, _, frag = t.partition("#")
    page = re.sub(r"[\s_]+", " ", page).strip()
    if ":" in page:
        ns, rest = page.split(":", 1)
        canon = NAMESPACES.get(ns.strip().lower())
        if canon:
            page = f"{canon}:{ucfirst(rest.strip())}"
        else:
            page = ucfirst(page)
    else:
        page = ucfirst(page)
    return page.replace(" ", "_"), re.sub(r"\s+", "_", frag.strip())


def pct(path: str) -> str:
    return "".join(f"%{ord(c):02X}" if c in '%?"<>\\^`{}|' else c for c in path)


def md_dest(url: str) -> str:
    """A Markdown link destination; angle brackets when it has ( ) or spaces."""
    if re.search(r"[()\s]", url):
        return f"<{url}>"
    return url


def wiki_href(target: str) -> str:
    page, frag = norm_title(target)
    if not page:
        return f"#{frag}"
    return f"/wiki/{pct(page)}" + (f"#{frag}" if frag else "")


# --------------------------------------------------------------------------
# Escaping
# --------------------------------------------------------------------------

ENTITY_LIKE = re.compile(r"&(?=[A-Za-z][A-Za-z0-9]*;|#[0-9]+;|#[xX][0-9a-fA-F]+;)")


def esc(text: str) -> str:
    """Escape literal text for MDX prose (inline position)."""
    text = text.replace("\\", "\\\\")
    text = ENTITY_LIKE.sub("&amp;", text)
    out = []
    n = len(text)
    for i, c in enumerate(text):
        if c in "`*[]{}~":
            out.append("\\" + c)
        elif c == "<":
            out.append("&lt;")
        elif c == "_":
            prev = text[i - 1] if i else ""
            nxt = text[i + 1] if i + 1 < n else ""
            if not (prev.isalnum() and nxt.isalnum()):
                out.append("\\_")
            else:
                out.append(c)
        else:
            out.append(c)
    return "".join(out)


LINE_START_FIXES = [
    (re.compile(r"^(#+)"), lambda m: "\\" + m.group(1)),
    (re.compile(r"^>"), lambda m: "\\>"),
    (re.compile(r"^([-+*])(\s)"), lambda m: "\\" + m.group(1) + m.group(2)),
    (re.compile(r"^(\d+)([.)])(\s|$)"), lambda m: m.group(1) + "\\" + m.group(2) + m.group(3)),
    (re.compile(r"^(=+|-+)\s*$"), lambda m: "\\" + m.group(0)),
    (re.compile(r"^import(\s)"), lambda m: "&#x69;mport" + m.group(1)),
    (re.compile(r"^export(\s)"), lambda m: "&#x65;xport" + m.group(1)),
]


def fix_line_start(line: str) -> str:
    for pat, rep in LINE_START_FIXES:
        if pat.search(line):
            return pat.sub(rep, line, count=1)
    return line


def jsx_value(v: str) -> str:
    """A JSX attribute value. Plain strings when safe, else a JS string."""
    if re.search(r'["&\\|\n\r\t]', v) or v != v.strip():
        js = json.dumps(v, ensure_ascii=False)
        return "{" + js.replace("|", "\\u007c").replace("{", "\\u007b").replace("}", "\\u007d") + "}"
    return f'"{v}"'


def js_array(items: list[str]) -> str:
    js = json.dumps(items, ensure_ascii=False)
    return "{" + js.replace("|", "\\u007c").replace("{", "\\u007b").replace("}", "\\u007d") + "}"


def code_span(text: str) -> str:
    runs = [len(r) for r in re.findall(r"`+", text)]
    fence = "`" * (max(runs) + 1 if runs else 1)
    pad = " " if text.startswith("`") or text.endswith("`") or (text.startswith(" ") and text.endswith(" ") and text.strip()) else ""
    return f"{fence}{pad}{text}{pad}{fence}"


def code_fence(text: str, lang: str = "") -> str:
    runs = [len(r) for r in re.findall(r"`{3,}", text)]
    fence = "`" * (max(runs) + 1 if runs else 3)
    return f"{fence}{lang}\n{text}\n{fence}"


# --------------------------------------------------------------------------
# YAML (a minimal emitter: plain scalars when unambiguous, JSON quoting else)
# --------------------------------------------------------------------------

YAML_RESERVED = re.compile(
    r"(?i)^(true|false|yes|no|on|off|y|n|null|~|[-+]?\.?\d[\d_.,:eE+-]*|\.inf|\.nan|0x[0-9a-f]+|0o[0-7]+)$"
)


def yaml_scalar(v, flow: bool = False) -> str:
    if isinstance(v, bool):
        return "true" if v else "false"
    s = str(v)
    needs = (
        not s
        or s != s.strip()
        or s[0] in "!&*?|>'\"%@`#,[]{}-:~"
        or ": " in s
        or " #" in s
        or s.endswith(":")
        or YAML_RESERVED.match(s)
        or re.match(r"\d{4}-\d{2}-\d{2}", s)
        or any(ord(c) < 32 for c in s)
        or (flow and re.search(r"[,\[\]{}]", s))
    )
    return json.dumps(s, ensure_ascii=False) if needs else s


def to_yaml(fm: dict) -> str:
    lines = []
    for k, v in fm.items():
        if isinstance(v, dict):
            lines.append(f"{k}:")
            for k2, v2 in v.items():
                lines.append(f"  {k2}: {yaml_scalar(v2)}")
        elif isinstance(v, list):
            lines.append(f"{k}: [" + ", ".join(yaml_scalar(x, flow=True) for x in v) + "]")
        else:
            lines.append(f"{k}: {yaml_scalar(v)}")
    return "\n".join(lines)


# --------------------------------------------------------------------------
# Page conversion
# --------------------------------------------------------------------------

class Page:
    def __init__(self, title: str, ns_dir: str, report: Report, rel: str):
        self.title = title
        self.ns_dir = ns_dir
        self.report = report
        self.rel = rel
        self.store: dict[int, Exp] = {}
        self.refs: dict[int, RefRec] = {}
        self.categories: list[str] = []
        self.fm: dict = {}
        self.stats = report.stats

    def issue(self, kind: str, detail: str) -> None:
        self.report.add(self.rel, kind, detail)

    # ---- placeholders ----------------------------------------------------

    def put(self, md: str, kind: str = "inline", first: str | None = None, last: str | None = None) -> str:
        i = len(self.store)
        if kind == "empty" or md == "":
            self.store[i] = Exp("", "empty")
        else:
            self.store[i] = Exp(md, kind, md[0] if first is None else first, md[-1] if last is None else last)
        return f"{i}"

    def put_ref(self, rec: RefRec) -> str:
        i = len(self.refs)
        self.refs[i] = rec
        return f"{i}"

    def expand(self, s: str) -> str:
        for _ in range(50):
            new = TOK.sub(lambda m: self.store[int(m.group(1))].md, s)
            if new == s:
                return new
            s = new
        raise RuntimeError("placeholder expansion did not terminate")

    def tok_exp(self, tok: str) -> Exp:
        m = TOK.fullmatch(tok)
        if m:
            return self.store[int(m.group(1))]
        return Exp("<Ref />", "inline", "<", ">")  # ref tokens

    # ---- protect: swap self-contained nodes for tokens ---------------------

    def protect(self, code: Wikicode) -> None:
        nodes = code.nodes
        i = 0
        while i < len(nodes):
            node = nodes[i]
            if isinstance(node, Text):
                i += 1
                continue
            if isinstance(node, Heading):
                self.protect(node.title)
                i += 1
                continue
            if isinstance(node, Tag) and node.wiki_markup and str(node.tag).lower() not in ("hr",):
                # Wiki-markup tags (tables, list items, '' and ''') stay as
                # source; their contents are protected in place.
                if node.contents is not None:
                    self.protect(node.contents)
                i += 1
                continue
            if isinstance(node, Tag) and str(node.tag).lower() == "div":
                nodes[i] = Text(self.div(node))
                i += 1
                continue
            rep = self.atomic(node, nodes, i)
            nodes[i] = Text(rep)
            i += 1

    def div(self, node: Tag) -> str:
        """Layout divs. The Main Page's hero goes (the app draws its own), its
        grid and cards become <CardGrid> and <Card>; any other div is
        unwrapped. A div's style attribute is ignored."""
        classes = (str(node.get("class").value) if node.has("class") else "").split()
        inner = node.contents if node.contents is not None else mw.parse("")
        if "olw-hero" in classes or "olw-hero-title" in classes or "olw-hero-sub" in classes:
            self.stats["home:hero-dropped"] += 1
            return ""
        if "olw-grid" in classes:
            self.protect(inner)
            self.stats["home:card-grid"] += 1
            return f"\n{self.put('<CardGrid>', 'block')}\n{inner}\n{self.put('</CardGrid>', 'block')}\n"
        if "olw-card" in classes:
            tone = next((c for c in classes if c in ("blue", "yellow", "navy")), "green")
            title = ""
            for n in inner.nodes:
                if isinstance(n, Heading):
                    title = self.plain(n.title)
                    inner.remove(n)
                    break
            if not title:
                self.issue("card-without-heading", str(inner)[:60])
            self.protect(inner)
            self.stats["home:card"] += 1
            open_tag = f"<Card tone={jsx_value(tone)} title={jsx_value(title)}>"
            return f"\n{self.put(open_tag, 'block')}\n{inner}\n{self.put('</Card>', 'block')}\n"
        self.issue("div-unwrapped", " ".join(classes) or "(no class)")
        self.protect(inner)
        return str(inner)

    def atomic(self, node, nodes, i) -> str:
        if isinstance(node, Comment):
            return ""
        if isinstance(node, HTMLEntity):
            return self.put(esc(node.normalize()), "inline")
        if isinstance(node, Template):
            return self.template(node)
        if isinstance(node, Wikilink):
            return self.wikilink(node, nodes, i)
        if isinstance(node, ExternalLink):
            return self.extlink(node)
        if isinstance(node, Tag):
            if str(node.tag).lower() == "hr" or node.wiki_markup == "----":
                return "\n----\n"
            return self.tag(node)
        self.issue("unknown-node", type(node).__name__)
        return self.put(esc(str(node)))

    # ---- inline conversion of a fragment ----------------------------------

    def fragment(self, code: Wikicode | str) -> str:
        """Skeleton of a fragment (tokens + line markup)."""
        if isinstance(code, str):
            code = mw.parse(code)
        else:
            code = mw.parse(str(code))  # a private copy we can mutate
        self.protect(code)
        return str(code)

    def inline(self, code: Wikicode | str) -> str:
        """Convert a fragment to inline MDX (tokens kept). Newlines → spaces."""
        skel = self.fragment(code)
        lines = [l.strip() for l in skel.split("\n")]
        return " ".join(self.inline_line(l) for l in lines if l.strip()).strip()

    def inline_full(self, code: Wikicode | str, where: str) -> str:
        """Inline MDX with every token expanded (for frontmatter values)."""
        md = self.inline(code)
        if REF_TOK.search(self.expand(md)):
            self.issue("ref-in-frontmatter", where)
        return REF_TOK.sub("", self.expand(md)).strip()

    def plain(self, code: Wikicode | str) -> str:
        if isinstance(code, str):
            code = mw.parse(code)
        text = code.strip_code(normalize=True, collapse=True)
        return re.sub(r"\s+", " ", html.unescape(text)).strip()

    # ---- templates --------------------------------------------------------

    def tparam(self, tpl: Template, name: str) -> Wikicode | None:
        if tpl.has(name):
            v = tpl.get(name).value
            return v if str(v).strip() else None
        return None

    def template(self, tpl: Template) -> str:
        name = str(tpl.name).strip()
        lname = re.sub(r"[\s_]+", " ", name.lower())
        self.stats[f"template:{lname.split(':')[0]}"] += 1
        if lname.startswith("displaytitle:"):
            self.fm["title"] = self.plain(name.split(":", 1)[1])
            return ""
        if lname.startswith("defaultsort:"):
            self.fm["sort"] = self.plain(name.split(":", 1)[1])
            return ""
        if lname in ("infobox software", "infobox concept", "infobox person"):
            self.infobox(lname.split()[1], tpl)
            return ""
        if lname == "verified":
            date = self.plain(tpl.get(1).value) if tpl.has(1) else ""
            if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", date):
                self.issue("verified-date", date)
            v = {"date": date}
            against = self.tparam(tpl, 2)
            if against is not None:
                v["against"] = self.inline_full(against, "verified.against")
            self.fm["verified"] = v
            return ""
        if lname == "navbox open lakehouse":
            self.fm["navbox"] = True
            return ""
        if lname == "cite web":
            # Inside a free-text <ref>, or loose in the page: printed as the
            # template prints it.
            self.issue("cite-web-as-text", self.plain(tpl.get("title").value if tpl.has("title") else str(tpl))[:80])
            return self.put(self.cite_text(tpl))
        if lname in ("main", "see also"):
            titles = [self.plain(p.value) for p in tpl.params if not p.showkey and str(p.value).strip()]
            comp = "Main" if lname == "main" else "SeeAlso"
            return self.put(f"<{comp} to={js_array(titles)} />", "block")
        if lname in ("note", "warning"):
            body = self.tparam(tpl, 1)
            comp = "Note" if lname == "note" else "Warning"
            inner = self.inline(body) if body is not None else ""
            return self.put(f"<{comp}>{inner}</{comp}>", "block")
        if lname == "status":
            return self.status(tpl)
        if lname == "tl":
            return self.put(code_span("{{" + self.plain(tpl.get(1).value) + "}}"))
        if lname == "!":
            return self.put("|")
        if lname == "pagename":
            return self.put(esc(self.title))
        self.issue("unknown-template", name)
        return self.put(code_span(str(tpl)))

    def cite_text(self, tpl: Template) -> str:
        get = lambda k: self.plain(tpl.get(k).value) if tpl.has(k) and str(tpl.get(k).value).strip() else ""
        out = ""
        if get("author"):
            out += esc(get("author")) + ". "
        out += f"[{esc(get('title'))}]({md_dest(get('url'))})"
        if get("publisher"):
            out += f". *{esc(get('publisher'))}*"
        if get("date"):
            out += f", {esc(get('date'))}"
        out += "."
        if get("access-date"):
            out += f" Retrieved {esc(get('access-date'))}."
        return out

    def infobox(self, kind: str, tpl: Template) -> None:
        box: dict[str, str] = {"type": kind}
        for p in tpl.params:
            key = str(p.name).strip()
            if not str(p.value).strip():
                continue
            if kind == "software" and key == "type":
                key = "type_of"
            if key not in INFOBOX_KEYS[kind]:
                self.issue("infobox-unknown-key", f"{kind}.{key}")
                continue
            val = self.inline_full(p.value, f"infobox.{key}")
            if key == "name" and self.plain(p.value) == self.title:
                continue
            box[key] = val
        order = ["type"] + INFOBOX_KEYS[kind]
        self.fm["infobox"] = {k: box[k] for k in order if k in box}

    def status(self, tpl: Template) -> str:
        state = self.plain(tpl.get(1).value).lower() if tpl.has(1) else ""
        if state not in STATUS_LABELS:
            self.issue("status-state", state)
        if self.ns_dir == "wiki" and state in STATUS_CATEGORIES:
            self.categories.insert(0, STATUS_CATEGORIES[state])
        parts = []
        removed = self.tparam(tpl, "removed")
        if removed is not None:
            parts.append(f"Removed in {self.inline(removed)}.")
        repl = self.tparam(tpl, "replacement")
        if repl is not None:
            parts.append(f"Use {self.inline(repl)} instead.")
        note = self.tparam(tpl, "note")
        if note is not None:
            parts.append(self.inline(note))
        children = " ".join(parts)
        ref = self.tparam(tpl, "ref")
        if ref is not None:
            children += self.inline(ref)
        attrs = f" state={jsx_value(state)}"
        since = self.tparam(tpl, "since")
        if since is not None:
            attrs += f" since={jsx_value(self.plain(since))}"
        self.stats[f"status:{state}"] += 1
        return self.put(f"<Status{attrs}>{children}</Status>", "block")

    # ---- links --------------------------------------------------------------

    def wikilink(self, link: Wikilink, nodes, i) -> str:
        target = str(link.title).strip()
        bare = target.lstrip()
        lower = bare.lower()
        if re.match(r"(category)\s*:", lower) and not bare.startswith(":"):
            name = re.sub(r"[\s_]+", " ", bare.split(":", 1)[1]).strip()
            name = ucfirst(name)
            if name not in self.categories:
                self.categories.append(name)
            return ""
        if re.match(r"(file|image)\s*:", lower.lstrip(":")):
            self.issue("file-dropped", target)
            return ""
        # Link trail: letters right after ]] join the link text.
        trail = ""
        if i + 1 < len(nodes) and isinstance(nodes[i + 1], Text):
            m = re.match(r"[a-z]+", nodes[i + 1].value)
            if m:
                trail = m.group(0)
                nodes[i + 1].value = nodes[i + 1].value[len(trail):]
        if link.text is not None and str(link.text).strip():
            label = self.inline(link.text) + esc(trail)
        else:
            shown = html.unescape(target.lstrip(":"))
            label = esc(shown + trail)
        href = wiki_href(target)
        self.stats["links:wiki"] += 1
        return self.put(f"[{label}]({md_dest(href)})", "inline", "[", ")")

    def extlink(self, link: ExternalLink) -> str:
        url = html.unescape(str(link.url).strip())
        if not link.brackets:
            self.stats["links:free"] += 1
            # A GFM autolink literal, left unescaped. It ends where MDX would
            # read markup; the rest is ordinary text.
            m = re.match(r"[^\s<>\"{}|\\^`\[\]]+", url)
            head = m.group(0) if m else ""
            return self.put(head + esc(url[len(head):]))
        self.stats["links:external"] += 1
        label = self.inline(link.title) if link.title is not None and str(link.title).strip() else esc(url)
        return self.put(f"[{label}]({md_dest(url)})", "inline", "[", ")")

    # ---- tags ----------------------------------------------------------------

    def attr(self, tag: Tag, name: str) -> str | None:
        return str(tag.get(name).value).strip() if tag.has(name) else None

    def tag(self, tag: Tag) -> str:
        name = str(tag.tag).strip().lower()
        self.stats[f"tag:{name}"] += 1
        contents = tag.contents if tag.contents is not None else mw.parse("")
        raw = str(contents)
        if name == "ref":
            return self.ref(tag)
        if name == "references":
            if raw.strip():
                self.issue("references-with-content", raw[:80])
            return self.put("<References />", "block")
        if name in ("syntaxhighlight", "source"):
            lang = (self.attr(tag, "lang") or "").lower()
            code = raw.strip("\n")
            if tag.has("inline"):
                return self.put(code_span(code))
            self.stats[f"lang:{lang or '(none)'}"] += 1
            return self.put(code_fence(code, lang), "block")
        if name == "pre":
            return self.put(code_fence(html.unescape(raw).strip("\n")), "block")
        if name == "nowiki":
            return self.put(esc(html.unescape(raw)) if raw else "", "inline")
        if name == "code" or name == "tt":
            plain = self.code_plain(contents)
            if plain is not None:
                self.stats["code:span"] += 1
                return self.put(code_span(plain))
            self.stats["code:jsx"] += 1
            self.issue("code-with-markup", raw[:80])
            return self.put(f"<code>{self.inline(contents)}</code>", "inline", "<", ">")
        if name == "br":
            return self.put("<br />", "inline", "<", ">")
        if name in INLINE_TAGS:
            keep = INLINE_TAGS[name]
            jsx = HTML_TO_JSX.get(name, name)
            attrs = ""
            for a in tag.attributes:
                an = str(a.name).strip().lower()
                if an in keep:
                    attrs += f" {an}={jsx_value(str(a.value).strip())}"
                else:
                    self.issue("attr-dropped", f"<{name} {an}>")
            inner = self.inline(contents) if raw.strip() else ""
            if not inner:
                return self.put(f"<{jsx}{attrs} />", "inline", "<", ">")
            return self.put(f"<{jsx}{attrs}>{inner}</{jsx}>", "inline", "<", ">")
        self.issue("unknown-tag", f"<{name}>")
        return self.put(esc(str(tag)))

    def code_plain(self, contents: Wikicode) -> str | None:
        out = []
        for n in contents.nodes:
            if isinstance(n, Text):
                out.append(n.value)
            elif isinstance(n, ExternalLink) and not n.brackets:
                out.append(html.unescape(str(n.url)))  # an example URL in code: no link
            elif isinstance(n, HTMLEntity):
                out.append(n.normalize())
            elif isinstance(n, Tag) and str(n.tag).lower() == "nowiki":
                out.append(html.unescape(str(n.contents or "")))
            elif isinstance(n, Comment):
                continue
            else:
                return None
        return "".join(out)

    def ref(self, tag: Tag) -> str:
        name = self.attr(tag, "name")
        for a in tag.attributes:
            if str(a.name).strip().lower() != "name":
                self.issue("ref-attr", str(a.name))
        contents = tag.contents
        if tag.self_closing or contents is None or not str(contents).strip():
            self.stats["refs:reuse"] += 1
            return self.put_ref(RefRec(name, "reuse"))
        tpls = [n for n in contents.nodes if isinstance(n, Template)]
        rest = [n for n in contents.nodes if not isinstance(n, (Template, Comment))
                and not (isinstance(n, Text) and not n.value.strip())]
        if len(tpls) == 1 and not rest and str(tpls[0].name).strip().lower() == "cite web":
            tpl = tpls[0]
            attrs = {}
            for p in tpl.params:
                key = str(p.name).strip()
                if key not in CITE_PARAMS:
                    self.issue("cite-unknown-param", key)
                    continue
                val = str(p.value).strip() if key == "url" else self.plain(p.value)
                if val:
                    attrs[CITE_PARAMS[key]] = val
            if "url" not in attrs or "title" not in attrs:
                self.issue("cite-missing-url-or-title", json.dumps(attrs)[:120])
            self.stats["refs:cite"] += 1
            return self.put_ref(RefRec(name, "cite", attrs))
        self.stats["refs:text"] += 1
        return self.put_ref(RefRec(name, "text", children=self.inline(contents)))

    # ---- quotes (MediaWiki's Parser::doQuotes) -----------------------------

    def do_quotes(self, line: str) -> list[tuple[str, str]]:
        arr = re.split(r"(''+)", line)
        if len(arr) == 1:
            return [("t", line)]
        nb = ni = 0
        for i in range(1, len(arr), 2):
            n = len(arr[i])
            if n == 4:
                arr[i - 1] += "'"
                arr[i] = "'''"
                n = 3
            elif n > 5:
                arr[i - 1] += "'" * (n - 5)
                arr[i] = "'''''"
                n = 5
            if n == 2:
                ni += 1
            elif n == 3:
                nb += 1
            elif n == 5:
                ni += 1
                nb += 1
        if nb % 2 == 1 and ni % 2 == 1:
            single = multi = space = -1
            for i in range(1, len(arr), 2):
                if len(arr[i]) == 3:
                    x1 = arr[i - 1][-1:]
                    x2 = arr[i - 1][-2:-1]
                    if x1 == " ":
                        if space == -1:
                            space = i
                    elif x2 == " ":
                        single = i
                        break
                    elif multi == -1:
                        multi = i
            pick = single if single > -1 else multi if multi > -1 else space
            if pick > -1:
                arr[pick] = "''"
                arr[pick - 1] += "'"
        out: list[tuple[str, str]] = []
        buf: list[tuple[str, str]] = []
        state = ""

        def emit(*items):
            out.extend(items)

        for i, r in enumerate(arr):
            if i % 2 == 0:
                (buf if state == "both" else out).append(("t", r))
                continue
            n = len(r)
            if n == 2:
                if state == "i":
                    emit(("m", "/i")); state = ""
                elif state == "bi":
                    emit(("m", "/i")); state = "b"
                elif state == "ib":
                    emit(("m", "/b"), ("m", "/i"), ("m", "b")); state = "b"
                elif state == "both":
                    emit(("m", "b"), ("m", "i"), *buf, ("m", "/i")); buf = []; state = "b"
                else:
                    emit(("m", "i")); state += "i"
            elif n == 3:
                if state == "b":
                    emit(("m", "/b")); state = ""
                elif state == "bi":
                    emit(("m", "/i"), ("m", "/b"), ("m", "i")); state = "i"
                elif state == "ib":
                    emit(("m", "/b")); state = "i"
                elif state == "both":
                    emit(("m", "i"), ("m", "b"), *buf, ("m", "/b")); buf = []; state = "i"
                else:
                    emit(("m", "b")); state += "b"
            elif n == 5:
                if state == "b":
                    emit(("m", "/b"), ("m", "i")); state = "i"
                elif state == "i":
                    emit(("m", "/i"), ("m", "b")); state = "b"
                elif state == "bi":
                    emit(("m", "/i"), ("m", "/b")); state = ""
                elif state == "ib":
                    emit(("m", "/b"), ("m", "/i")); state = ""
                elif state == "both":
                    emit(("m", "i"), ("m", "b"), *buf, ("m", "/b"), ("m", "/i")); buf = []; state = ""
                else:
                    buf = []; state = "both"
        if state in ("b", "ib"):
            out.append(("m", "/b"))
        if state in ("i", "bi", "ib"):
            out.append(("m", "/i"))
        if state == "bi":
            out.append(("m", "/b"))
        if state == "both" and buf:
            out.extend([("m", "b"), ("m", "i"), *buf, ("m", "/i"), ("m", "/b")])
        return out

    # ---- one line of inline content --------------------------------------

    def inline_line(self, line: str) -> str:
        items = self.do_quotes(line)
        # Pieces: ("s", markdown, first, last) or ("m", marker).
        pieces: list[list] = []
        for kind, val in items:
            if kind == "m":
                pieces.append(["m", val])
                continue
            for part in re.split(f"({ANY_TOK.pattern})", val):
                if not part:
                    continue
                if ANY_TOK.fullmatch(part):
                    e = self.tok_exp(part)
                    if e.kind == "empty":
                        continue
                    pieces.append(["s", part, e.first, e.last])
                else:
                    md = esc(part)
                    pieces.append(["s", md, part[0], part[-1]])
        self.move_spaces(pieces)
        return self.render_marks(pieces)

    @staticmethod
    def move_spaces(pieces: list[list]) -> None:
        """Whitespace just inside a marker goes outside it."""
        for idx, p in enumerate(pieces):
            if p[0] != "m":
                continue
            opening = not p[1].startswith("/")
            j = idx + 1 if opening else idx - 1
            if not (0 <= j < len(pieces)) or pieces[j][0] != "s":
                continue
            s = pieces[j]
            if opening and s[1][:1].isspace() and not ANY_TOK.match(s[1]):
                stripped = s[1].lstrip()
                moved = s[1][: len(s[1]) - len(stripped)]
                pieces[j] = ["s", stripped, stripped[:1], s[3]] if stripped else ["s", "", "", ""]
                pieces.insert(idx, ["s", moved, moved[0], moved[-1]])
                return Page.move_spaces(pieces)
            if not opening and s[1][-1:].isspace() and not ANY_TOK.search(s[1][-1:]):
                stripped = s[1].rstrip()
                moved = s[1][len(stripped):]
                pieces[j] = ["s", stripped, s[2], stripped[-1:]] if stripped else ["s", "", "", ""]
                pieces.insert(idx + 1, ["s", moved, moved[0], moved[-1]])
                return Page.move_spaces(pieces)

    def render_marks(self, pieces: list[list]) -> str:
        pieces = [p for p in pieces if not (p[0] == "s" and p[1] == "")]
        # Pair markers.
        stack: dict[str, list[int]] = {"b": [], "i": []}
        pair: dict[int, int] = {}
        for idx, p in enumerate(pieces):
            if p[0] != "m":
                continue
            t = p[1].lstrip("/")
            if p[1].startswith("/"):
                if stack[t]:
                    o = stack[t].pop()
                    pair[o] = idx
                    pair[idx] = o
            else:
                stack[t].append(idx)

        def neighbor(idx: int, step: int) -> tuple[str, bool]:
            """The visible character beyond idx, and whether a marker is adjacent."""
            j = idx + step
            adjacent = False
            while 0 <= j < len(pieces) and pieces[j][0] == "m":
                adjacent = True
                j += step
            if not (0 <= j < len(pieces)):
                return "", adjacent
            return (pieces[j][3] if step < 0 else pieces[j][2]), adjacent

        def mixed_adjacent(idx: int) -> bool:
            for step in (-1, 1):
                j = idx + step
                if 0 <= j < len(pieces) and pieces[j][0] == "m":
                    if pieces[j][1].startswith("/") != pieces[idx][1].startswith("/"):
                        return True
            return False

        style: dict[int, str] = {}
        for o, c in pair.items():
            if o > c:
                continue
            if c == o + 1:  # empty
                style[o] = style[c] = "drop"
                continue
            prev_o, _ = neighbor(o, -1)
            next_o, _ = neighbor(o, 1)
            prev_c, _ = neighbor(c, -1)
            next_c, _ = neighbor(c, 1)
            left = not is_space(next_o) and (not is_punct(next_o) or is_space(prev_o) or is_punct(prev_o))
            right = not is_space(prev_c) and (not is_punct(prev_c) or is_space(next_c) or is_punct(next_c))
            ok = left and right and not mixed_adjacent(o) and not mixed_adjacent(c)
            style[o] = style[c] = "md" if ok else "jsx"
        out = []
        for idx, p in enumerate(pieces):
            if p[0] == "s":
                out.append(p[1])
                continue
            t = p[1].lstrip("/")
            closing = p[1].startswith("/")
            st = style.get(idx, "drop")  # unpaired markers vanish
            if st == "drop":
                continue
            if st == "md":
                out.append("**" if t == "b" else "*")
                self.stats[f"emphasis:md"] += 1
            else:
                tagname = "strong" if t == "b" else "em"
                out.append(f"</{tagname}>" if closing else f"<{tagname}>")
                self.stats[f"emphasis:jsx"] += 1
        return "".join(out)

    # ---- blocks -------------------------------------------------------------

    def is_block_token(self, s: str) -> bool:
        m = TOK.fullmatch(s.strip())
        return bool(m) and self.store[int(m.group(1))].kind == "block"

    def split_block_tokens(self, skel: str) -> list[str]:
        """Lines, with every block token on a line of its own."""
        lines = []
        for line in skel.split("\n"):
            parts = []
            last = 0
            for m in TOK.finditer(line):
                if self.store[int(m.group(1))].kind == "block":
                    parts.append(line[last:m.start()])
                    parts.append(m.group(0))
                    last = m.end()
            parts.append(line[last:])
            if len(parts) == 1:
                lines.append(line)
                continue
            for part in parts:
                if part.strip():
                    lines.append(part)
        return lines

    def blocks(self, skel: str) -> str:
        """Convert a skeleton (line markup + tokens) to block MDX."""
        lines = self.split_block_tokens(skel)
        out: list[str] = []
        para: list[str] = []
        i = 0

        def flush():
            if para:
                out.append("\n".join(fix_line_start(self.inline_line(l)) for l in para))
                para.clear()

        while i < len(lines):
            line = lines[i]
            s = line.strip()
            if not s:
                flush()
                i += 1
                continue
            if s.startswith("{|"):
                flush()
                depth = 0
                tbl = []
                while i < len(lines):
                    t = lines[i].strip()
                    if t.startswith("{|"):
                        depth += 1
                    if t.startswith("|}"):
                        depth -= 1
                    tbl.append(lines[i])
                    i += 1
                    if depth == 0:
                        break
                out.append(self.table(tbl))
                continue
            m = re.fullmatch(r"(={1,6})\s*(.+?)\s*\1\s*", s)
            if m:
                flush()
                level = max(2, len(m.group(1)))
                title = m.group(2)
                if REF_TOK.search(title):
                    self.issue("ref-in-heading", title)
                    title = REF_TOK.sub("", title)
                out.append("#" * level + " " + self.inline_line(title).strip())
                i += 1
                continue
            if re.fullmatch(r"-{4,}", s):
                flush()
                out.append("---")
                i += 1
                continue
            if self.is_block_token(s):
                flush()
                out.append(s)
                i += 1
                continue
            if re.match(r"[*#:;]", s):
                flush()
                lst = []
                while i < len(lines) and re.match(r"[*#:;]", lines[i].strip()):
                    lst.append(lines[i].strip())
                    i += 1
                out.append(self.list_block(lst))
                continue
            para.append(s)
            i += 1
        flush()
        return "\n\n".join(b for b in out if b.strip())

    def list_block(self, lines: list[str]) -> str:
        out: list[str] = []
        widths = {"*": 2, "#": 3}
        for line in lines:
            m = re.match(r"([*#:;]+)\s*(.*)", line)
            prefix, rest = m.group(1), m.group(2)
            # ;term : definition on one line
            if prefix.endswith(";"):
                term, sep, defn = rest.partition(":") if ":" in rest else (rest, "", "")
                head = prefix[:-1]
                indent = self.list_indent(head, widths)
                if out:
                    out.append("")
                out.append(indent + fix_line_start("**" + self.inline_line(term.strip()) + "**")
                           if self.inline_line(term.strip()) else "")
                self.stats["list:definition"] += 1
                if sep and defn.strip():
                    out.append("")
                    out.append(indent + fix_line_start(self.inline_line(defn.strip())))
                continue
            last = prefix[-1]
            if last == ":":
                head = prefix[:-1]
                indent = self.list_indent(head, widths)
                if not head:
                    self.stats["list:indent"] += 1
                out.append("")
                out.append(indent + fix_line_start(self.inline_line(rest)))
                continue
            head = prefix[:-1]
            indent = self.list_indent(head, widths)
            marker = "-" if last == "*" else "1."
            content = fix_line_start(self.inline_line(rest)) if rest else ""
            if out and out[-1] != "" and not re.match(r"\s*(-|1\.) ", out[-1]) and not out[-1].startswith(indent + "  "):
                out.append("")
            out.append(f"{indent}{marker} {content}".rstrip())
            self.stats["list:item"] += 1
        # Tidy blank lines.
        text = "\n".join(out)
        text = re.sub(r"\n{3,}", "\n\n", text).strip("\n")
        return text

    @staticmethod
    def list_indent(head: str, widths: dict[str, int]) -> str:
        return "".join(" " * widths.get(c, 2) for c in head if c in "*#")

    # ---- tables -------------------------------------------------------------

    def table(self, lines: list[str]) -> str:
        rows: list[list[dict]] = []
        cur: list[dict] | None = None
        cell: dict | None = None
        nested = 0
        for raw in lines[1:]:
            t = raw.strip()
            if nested:
                if cell is not None:
                    cell["text"] += "\n" + t
                if t.startswith("{|"):
                    nested += 1
                elif t.startswith("|}"):
                    nested -= 1
                continue
            if t.startswith("{|"):
                nested += 1
                self.issue("nested-table", t[:40])
                if cell is not None:
                    cell["text"] += "\n" + t
                continue
            if t.startswith("|}"):
                break
            if t.startswith("|+"):
                self.issue("table-caption", t[:60])
                continue
            if t.startswith("|-"):
                cur = []
                rows.append(cur)
                cell = None
                continue
            if t.startswith("|") or t.startswith("!"):
                if cur is None:
                    cur = []
                    rows.append(cur)
                header = t.startswith("!")
                body = t[1:]
                parts = re.split(r"!!|\|\|", body) if header else body.split("||")
                for part in parts:
                    attrs, content = "", part
                    if "|" in part:
                        a, _, c = part.partition("|")
                        attrs, content = a, c
                    cell = {"th": header, "attrs": self.cell_attrs(attrs), "text": content.strip()}
                    cur.append(cell)
                continue
            if cell is not None:
                cell["text"] += "\n" + t
        rows = [r for r in rows if r]
        if not rows:
            return ""
        gfm = self.gfm_ok(rows)
        self.stats["tables:gfm" if gfm else "tables:jsx"] += 1
        return self.gfm_table(rows) if gfm else self.jsx_table(rows)

    def cell_attrs(self, attrs: str) -> dict:
        out = {}
        for m in re.finditer(r'([a-zA-Z-]+)\s*=\s*"?([^"\s]*)"?', attrs):
            k = m.group(1).lower()
            if k in ("colspan", "rowspan") and m.group(2).isdigit():
                out["colSpan" if k == "colspan" else "rowSpan"] = int(m.group(2))
            else:
                self.issue("cell-attr-dropped", f"{k}={m.group(2)}")
        return out

    def gfm_ok(self, rows: list[list[dict]]) -> bool:
        head = rows[0]
        if not all(c["th"] for c in head):
            return False
        for r in rows:
            if len(r) > len(head):
                return False
            for c in r:
                if c["attrs"] or "\n" in c["text"] or any(self.is_block_token(m.group(0)) for m in TOK.finditer(c["text"])):
                    return False
                if re.search(r"<[A-Za-z][^>]*\|[^>]*>", self.expand(self.inline_line(c["text"]))):
                    return False
        return True

    def gfm_cell(self, c: dict) -> str:
        md = self.expand(self.inline_line(c["text"]))  # only ref tokens remain
        return re.sub(r"(?<!\\)\|", r"\\|", md).strip()

    def gfm_table(self, rows: list[list[dict]]) -> str:
        n = len(rows[0])
        out = ["| " + " | ".join(self.gfm_cell(c) for c in rows[0]) + " |",
               "|" + "---|" * n]
        for r in rows[1:]:
            cells = []
            for c in r:
                md = self.gfm_cell(c)
                if c["th"] and md:
                    md = f"**{md}**"
                    self.stats["tables:body-th"] += 1
                cells.append(md)
            cells += [""] * (n - len(cells))
            out.append("| " + " | ".join(cells) + " |")
        return "\n".join(out)

    def jsx_table(self, rows: list[list[dict]]) -> str:
        out = ['<table className="wikitable">', "<tbody>"]
        for r in rows:
            out.append("<tr>")
            for c in r:
                tagname = "th" if c["th"] else "td"
                attrs = "".join(f" {k}={{{v}}}" for k, v in c["attrs"].items())
                text = c["text"]
                if "\n" in text.strip() or any(self.is_block_token(m.group(0)) for m in TOK.finditer(text)):
                    inner = self.blocks(text)
                    out.append(f"<{tagname}{attrs}>\n\n{inner}\n\n</{tagname}>")
                else:
                    out.append(f"<{tagname}{attrs}>{self.inline_line(text.strip())}</{tagname}>")
            out.append("</tr>")
        out += ["</tbody>", "</table>"]
        return "\n".join(out)

    # ---- refs: document order --------------------------------------------

    def finish_refs(self, body: str) -> str:
        order = [int(m.group(1)) for m in REF_TOK.finditer(body)]
        by_name: dict[str, list[int]] = defaultdict(list)
        for i in order:
            if self.refs[i].name:
                by_name[self.refs[i].name].append(i)
        for name, ids in by_name.items():
            defs = [i for i in ids if self.refs[i].kind != "reuse"]
            if not defs:
                self.issue("ref-never-defined", name)
                continue
            first = ids[0]
            if self.refs[first].kind == "reuse":
                d = defs[0]
                self.refs[first], self.refs[d] = self.refs[d], self.refs[first]
                self.stats["refs:moved-forward"] += 1
                defs = [first] + [i for i in defs if i != d]
            for extra in defs[1:]:
                a, b = self.refs[defs[0]], self.refs[extra]
                if (a.kind, a.attrs, a.children) != (b.kind, b.attrs, b.children):
                    self.issue("ref-redefined-differently", name)
                self.refs[extra] = RefRec(name, "reuse")
        return REF_TOK.sub(lambda m: self.expand(self.render_ref(self.refs[int(m.group(1))])), body)

    @staticmethod
    def render_ref(rec: RefRec) -> str:
        attrs = f" name={jsx_value(rec.name)}" if rec.name else ""
        if rec.kind == "cite":
            for k in CITE_ORDER:
                if k in rec.attrs:
                    attrs += f" {k}={jsx_value(rec.attrs[k])}"
            return f"<Ref{attrs} />"
        if rec.kind == "text":
            return f"<Ref{attrs}>{rec.children}</Ref>"
        return f"<Ref{attrs} />"

    # ---- description -------------------------------------------------------

    def description(self, source: str) -> str:
        code = mw.parse(source)
        lead = []
        for node in code.nodes:
            if isinstance(node, Heading):
                break
            lead.append(node)
        text = self.desc_text(lead)
        if not text:
            text = self.desc_text(list(code.nodes))
        if not text:
            return f"{self.title}." if self.ns_dir != "category" else f"Pages in the {self.title} category."
        return first_sentences(text)

    def desc_text(self, nodes) -> str:
        buf = []

        def walk(ns):
            for n in ns:
                if isinstance(n, (Template, Comment)):
                    continue
                if isinstance(n, Tag) and str(n.tag).lower() in ("ref", "references", "syntaxhighlight", "source", "pre"):
                    continue
                if isinstance(n, Wikilink) and re.match(r"\s*(category|file|image)\s*:", str(n.title).lower()):
                    continue
                if isinstance(n, Tag) and str(n.tag).lower() == "div":
                    cls = str(n.get("class").value) if n.has("class") else ""
                    if "hero-title" not in cls and n.contents is not None:
                        buf.append("\n")
                        walk(n.contents.nodes)
                        buf.append("\n")
                    continue
                buf.append(str(n))

        walk(nodes)
        wikitext = "".join(buf)
        wikitext = re.sub(r"__[A-Z]+__", "", wikitext)
        for para in re.split(r"\n\s*\n", wikitext):
            lines = [l for l in para.split("\n") if l.strip() and not re.match(r"\s*[*#:;{|!]", l)]
            if not lines:
                continue
            plain = mw.parse("\n".join(lines)).strip_code(normalize=True, collapse=True)
            plain = re.sub(r"\s+", " ", html.unescape(plain)).strip()
            plain = re.sub(r"\s+([.,;:!?)])", r"\1", plain)
            if plain:
                return plain
        return ""

    # ---- whole page -------------------------------------------------------

    def convert(self, source: str) -> str:
        src = source
        if re.search(r"__NOTOC__", src):
            self.fm["toc"] = False
        src = re.sub(r"__[A-Z]+__", "", src)
        m = re.match(r"\s*#REDIRECT\s*\[\[([^\]|]+)", src, re.I)
        if m:
            self.fm["redirect"] = norm_title(m.group(1))[0].replace("_", " ")
            self.stats["redirects"] += 1
            return ""
        code = mw.parse(src)
        self.protect(code)
        body = self.blocks(str(code))
        body = self.expand(body)
        body = self.finish_refs(body)
        body = re.sub(r"[ \t]+\n", "\n", body)
        body = re.sub(r"\n{3,}", "\n\n", body).strip()
        return body


SENT_END = re.compile(r"[.!?][\"')\]]*\s+(?=[A-Z0-9\"'(])")
ABBREV = {"e.g", "i.e", "etc", "vs", "cf", "approx", "inc", "ltd", "co", "jr", "sr", "dr",
          "mr", "ms", "st", "no", "u.s", "a.k.a", "al"}


def first_sentences(text: str, limit: int = 300) -> str:
    sentences = []
    start = 0
    for m in SENT_END.finditer(text):
        word = re.findall(r"[\w.]+$", text[start:m.start()])
        w = word[0].lower() if word else ""
        if w in ABBREV or re.fullmatch(r"[a-z]", w):
            continue
        sentences.append(text[start:m.end()].strip())
        start = m.end()
    if start < len(text):
        sentences.append(text[start:].strip())
    out = sentences[0] if sentences else text
    for s in sentences[1:]:
        if len(out) >= 80 or len(out) + 1 + len(s) > limit:
            break
        out += " " + s
    if len(out) > limit:
        cut = out[: limit - 1].rsplit(" ", 1)[0].rstrip(",;:")
        out = cut + "…"
    return out


def convert_file(path: Path, ns: str, ns_dir: str, report: Report) -> tuple[str, str]:
    title = path.stem.replace("_", " ")
    rel = f"{ns}/{path.name}"
    page = Page(title, ns_dir, report, rel)
    source = path.read_text(encoding="utf-8")
    body = page.convert(source)
    fm = {"title": page.fm.pop("title", title)}
    fm["description"] = page.description(re.sub(r'<div class="olw-hero-title">.*?</div>', "", source, flags=re.S))
    if page.categories:
        fm["categories"] = page.categories
    for key in ("verified", "infobox", "navbox", "redirect", "sort", "toc"):
        if key in page.fm:
            fm[key] = page.fm[key]
    if ns_dir == "wiki" and title != "Main Page" and "verified" not in fm and "redirect" not in fm:
        report.add(rel, "no-verified", "")
    text = "---\n" + to_yaml(fm) + "\n---\n"
    if body:
        text += "\n" + body + "\n"
    if re.search("[-]", text):
        report.add(rel, "leftover-token", "a placeholder was not expanded")
    return path.stem + ".mdx", text


def main() -> int:
    quiet = "--quiet" in sys.argv
    report = Report()
    written = changed = removed = 0
    for ns, ns_dir, _prefix in SOURCES:
        src_dir = ROOT / "content" / ns
        out_dir = ROOT / "src" / "content" / ns_dir
        out_dir.mkdir(parents=True, exist_ok=True)
        expected = set()
        for path in sorted(src_dir.glob("*.wiki")):
            name, text = convert_file(path, ns, ns_dir, report)
            expected.add(name)
            target = out_dir / name
            if not target.exists() or target.read_text(encoding="utf-8") != text:
                target.write_text(text, encoding="utf-8")
                changed += 1
            written += 1
        for stale in sorted(out_dir.glob("*.mdx")):
            if stale.name not in expected:
                stale.unlink()
                removed += 1
        report.stats[f"pages:{ns_dir}"] = len(expected)
    kinds = Counter(i["kind"] for i in report.issues)
    REPORT.write_text(json.dumps({
        "stats": dict(sorted(report.stats.items())),
        "issue_counts": dict(kinds.most_common()),
        "issues": report.issues,
    }, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Converted {written} pages ({changed} changed, {removed} stale removed).")
    print("  " + ", ".join(f"{k.split(':')[1]}: {v}" for k, v in sorted(report.stats.items()) if k.startswith("pages:")))
    if kinds:
        print("Issues: " + ", ".join(f"{k} {v}" for k, v in kinds.most_common()))
    if not quiet:
        print(f"Details in {REPORT.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
