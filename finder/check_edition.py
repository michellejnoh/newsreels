#!/usr/bin/env python3
"""Checks an edition before it goes live and rebuilds the list of dates.
Use: python3 finder/check_edition.py 2026-12-23"""
import datetime as dt
import json
import re
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ED = ROOT / "editions"
# fewest and most stories of each section, and how many days old its news may be. Music and literature always have two.
CATS = {"politics": (0, 4, 3), "math": (0, 3, 7), "linguistics": (0, 3, 7), "memes": (0, 3, 14), "music": (2, 2, 0), "literature": (2, 2, 0)}
LIMITS = {"en": {"title": 60, "body": 175, "fact": 190, "def": 75}, "ko": {"title": 34, "body": 100, "fact": 100, "def": 34}}


def problems(d, name):
    out, items = [], d.get("items", [])
    if d.get("date") != name:
        out.append("date does not match the file name")
    if not 5 <= len(items) <= 14:
        out.append(f"{len(items)} stories; 5 at the least, 14 at the most")
    pics = {p.stem for p in (ROOT / "assets/pics").glob("*.webp")} - {"press"}
    count = Counter(i.get("cat") for i in items)
    out += [f"no section called {k}" for k in count if k not in CATS]
    out += [f"{k}: {count[k]} stories, {a} to {b} wanted" for k, (a, b, _) in CATS.items() if not a <= count[k] <= b]
    for key in ("url", "pic", "word"):
        out += [f"{key} used twice: {v}" for v, n in Counter(i.get(key) for i in items).items() if n > 1]
    for n, i in enumerate(items, 1):
        bad = lambda m: out.append(f"story {n}: {m}")
        if not re.match(r"https://[^\s<>\"]+$", i.get("url", "")):
            bad("url")
        if i.get("pic") not in pics:
            bad(f"no picture called {i.get('pic')}")
        if not re.match(r"\d{4}-\d\d-\d\d$", i.get("date", "")) or i["date"] > name:
            bad("date")
        elif (days := CATS.get(i.get("cat"), (0, 0, 0))[2]) and (dt.date.fromisoformat(name) - dt.date.fromisoformat(i["date"])).days > days:
            bad(f"too old: {i['cat']} takes news of the last {days} days; leave it out")
        if i.get("cat") == "politics" and i.get("area") not in ("kr", "world"):
            bad("area: kr (Korea) or world")
        if not re.match(r"/.+/$", i.get("ipa", "")) or not i.get("word") or not i.get("source"):
            bad("word, ipa or source")
        for lang, lim in LIMITS.items():
            t = i.get(lang, {})
            if len(t.get("facts", [])) != 3:
                bad(f"{lang}: needs three facts")
            for part, text in [("title", t.get("title", "")), ("body", t.get("body", "")), ("def", t.get("def", ""))] + [("fact", f) for f in t.get("facts", [])]:
                if not text.strip():
                    bad(f"{lang} {part}: empty")
                if len(text) > lim[part]:
                    bad(f"{lang} {part}: {len(text)} characters, {lim[part]} at most")
                if re.search(r"<[a-z/]|\*\*|https?:", text):
                    bad(f"{lang} {part}: plain text only")
            for mark, part, most in (("em", "title", 28), ("line", "body", 60)):
                m = t.get(mark, "")
                if not m or m not in t.get(part, "") or len(m) > most or m == t.get(part):
                    bad(f"{lang} {mark}: a short phrase copied exactly from the {part}")
            if lang == "ko" and not re.search("[가-힣]", t.get("title", "")):
                bad("ko title is not Korean")
    return out


def headlines():
    """One small file a month with every headline, so the back issues need not load whole editions."""
    months = {}
    for p in sorted(ED.glob("20??-??-??.json")):
        rows = [[i["cat"], i["en"]["title"], i["ko"]["title"]] for i in json.loads(p.read_text("utf-8"))["items"]]
        months.setdefault(p.stem[:7], {})[p.stem] = rows
    (ED / "heads").mkdir(exist_ok=True)
    for month, sets in months.items():
        lines = ",\n".join(json.dumps(k) + ":" + json.dumps(v, ensure_ascii=False, separators=(",", ":")) for k, v in sets.items())
        (ED / "heads" / f"{month}.json").write_text("{\n" + lines + "\n}\n", "utf-8")


def main():
    name = sys.argv[1]
    d = json.loads((ED / f"{name}.json").read_text("utf-8"))
    out = problems(d, name)
    earlier = sorted(p for p in ED.glob("20??-??-??.json") if p.stem < name)[-60:]
    for p in earlier:
        old = {i["url"] for i in json.loads(p.read_text("utf-8"))["items"]}
        out += [f"already shown on {p.stem}: {i['url']}" for i in d["items"] if i["url"] in old]
    if out:
        sys.exit("\n".join(out))
    dates = sorted((p.stem for p in ED.glob("20??-??-??.json")), reverse=True)
    (ED / "index.json").write_text(json.dumps(dates), "utf-8")
    headlines()
    print(f"{name}: {len(d['items'])} stories, ready")


if __name__ == "__main__":
    main()
