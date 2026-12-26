#!/usr/bin/env python3
"""Newsreels finder: collects new articles, scores quality and heat, keeps the best.

Heat    (0-55)  freshness 20, coverage by our outlets 15, Hacker News 10, Wikipedia readers 7, Mastodon 3
Quality (0-45)  source trust 18, depth 12, evidence 8, topic fit 7, minus clickbait and year-end lists
Uses only the Python standard library. No keys, no cost.
"""
import concurrent.futures as cf
import datetime as dt
import email.utils
import gzip
import html
import json
import math
import re
import sys
import urllib.parse
import urllib.request
import urllib.robotparser
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
AGENT = "NewsreelsFinder/1.0 (+https://github.com/michellejnoh/newsreels)"
KST = dt.timezone(dt.timedelta(hours=9))
NOW = dt.datetime.now(dt.timezone.utc)
MAX_BYTES = 6_000_000
PER_CATEGORY, PICKS, OPENED, MIN_QUALITY = 8, 2, 20, 25
KOREA = re.compile(r"\b(south korea\w*|seoul|lee jae.?myung|people power party|democratic party of korea|cheong wa dae|blue house|yoon suk.?yeol)\b", re.I)
KOREA_AT_HOME = re.compile(KOREA.pattern + r"|\b(president lee|national assembly|assembly|ppp|dpk?|prosecut\w+|chief justice|constitutional court|ruling party|opposition)\b", re.I)

# Gossip, crime and deaths are kept out everywhere but the news category, where they can be the news.
GRIM = re.compile(r"\b(dies|dead at|death of|obituary|murder|arrest(ed)?|lawsuit|sues|suing|charged with|shooting|shot|killed|stabb\w+)\b", re.I)
# Shopping, sport scores and housekeeping posts never make the list.
SKIP = re.compile(r"\b(rape|sexual assault|porn\w*|premier league|football|soccer|cricket|tennis|gift guide|best deals?|discount|coupon|black friday|giveaway|sweepstakes|sponsored|podcast episode|"
                  r"open thread|call for papers|we.re hiring|job opening|crossword|quiz|horoscope|livestream|tickets?|tour dates|"
                  r"links? (for|of) the|weekly (links|roundup)|did you solve it|can you solve it|newsletter|in pictures|as it happened|live updates|live:|live blog|staff picks)\b", re.I)
CLICKBAIT = re.compile(r"(you won.t believe|this one trick|what happens next|mind.?blow|shocking|jaw.?dropping|\bslams?\b|\bdestroys?\b|goes viral|breaks the internet|!{1,}$|^\d+ (things|reasons|ways|best|signs))", re.I)
LISTS = re.compile(r"(\b(best|favou?rite|greatest|most popular|most.read|top \d+|\d+ best)\b.*\b(20\d\d|year|albums?|songs?|books?|stories|poems?|films?|recordings)\b|of 20\d\d$|gift)", re.I)
EVIDENCE = re.compile(r"(doi\.org/|arxiv\.org/|published (online )?(in|on) |peer.reviewed|researchers? (at|from)|professor (of|at)|university press|according to a (new )?study|jstor\.org/stable)", re.I)
STOP = set("the a an of in on for and or to is are was were be by with from at as it its this that these those how why what who when where new more most than into about after over not no can could will has have had you your we our they their his her i best year says said 2025 2026 2027".split())


def get(url, timeout=25, accept="*/*"):
    if not url.lower().startswith(("http://", "https://")):
        raise ValueError("not a web address")
    req = urllib.request.Request(url, headers={"User-Agent": AGENT, "Accept": accept, "Accept-Encoding": "gzip"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        raw = r.read(MAX_BYTES)
        if r.headers.get("Content-Encoding") == "gzip":
            raw = gzip.decompress(raw)[:MAX_BYTES * 3]
        return raw, r.headers.get_content_charset() or "utf-8"


def plain(s):
    s = re.sub(r"<(script|style)\b.*?</\1>", " ", s or "", flags=re.S | re.I)
    s = html.unescape(re.sub(r"<[^>]+>", " ", s))
    return re.sub(r"\s+", " ", html.unescape(s)).strip()


def when(s):
    if not s:
        return None
    try:
        d = email.utils.parsedate_to_datetime(s.strip())
    except (TypeError, ValueError, IndexError):
        try:
            d = dt.datetime.fromisoformat(s.strip().replace("Z", "+00:00"))
        except ValueError:
            return None
    return d if d.tzinfo else d.replace(tzinfo=dt.timezone.utc)


def clean_url(u):
    p = urllib.parse.urlsplit(html.unescape(u.strip()))
    q = [(k, v) for k, v in urllib.parse.parse_qsl(p.query) if not re.match(r"(utm_|cmp$|ref$|source$|ftag|mc_)", k, re.I)]
    return urllib.parse.urlunsplit((p.scheme, p.netloc.lower(), p.path, urllib.parse.urlencode(q), ""))


def parse_feed(raw):
    if b"<!ENTITY" in raw[:20000]:
        raise ValueError("feed declares entities")
    root = ET.fromstring(raw.lstrip())
    tag = lambda e: e.tag.rsplit("}", 1)[-1].lower()
    for it in (e for e in root.iter() if tag(e) in ("item", "entry")):
        f = {"title": "", "link": "", "date": None, "text": "", "tags": []}
        for c in it:
            t = tag(c)
            if t == "title":
                f["title"] = plain("".join(c.itertext()))
            elif t == "link" and (not f["link"] or c.get("rel") == "alternate"):
                f["link"] = (c.get("href") or c.text or "").strip()
            elif t in ("pubdate", "published", "date") or (t == "updated" and not f["date"]):
                f["date"] = when(c.text)
            elif t in ("description", "summary", "content", "encoded"):
                f["text"] += " " + plain("".join(c.itertext()))
            elif t == "category":
                f["tags"].append(c.get("term") or c.text or "")
        if f["title"] and f["link"].startswith("http"):
            f["link"] = clean_url(f["link"])
            yield f


def words_of(title):
    return {w for w in re.findall(r"[a-z0-9]+", title.lower()) if w not in STOP and len(w) > 2}


def hits(text, words):
    text = " " + text.lower()
    return sum(1 for w in words if re.search(r"\b" + re.escape(w.strip().lower()), text))


def on_topic(text):  # "large language models" alone is not linguistics
    return re.sub(r"(large )?language models?|language (&|and) literature", " ", text, flags=re.I)


def collect(cfg, seen, log):
    """Read every feed once, then hand its items to each category that lists it."""
    urls = sorted({s["url"] for c in cfg.values() for s in c["sources"]})
    feeds = {}

    def one(u):
        try:
            return u, list(parse_feed(get(u)[0])), None
        except Exception as e:  # one broken feed must not stop the others
            return u, [], f"{type(e).__name__}: {str(e)[:90]}"

    with cf.ThreadPoolExecutor(8) as ex:
        for u, items, err in ex.map(one, urls):
            feeds[u] = items
            log["feeds"].append({"url": u, "items": len(items), **({"error": err} if err else {})})
    out = {}
    for cat, c in cfg.items():
        rows = {}
        for s in c["sources"]:
            for f in feeds[s["url"]]:
                head = f["title"] + " " + " ".join(f["tags"])
                if not f["date"] or f["link"] in seen or f["link"] in rows or SKIP.search(f["title"])\
                        or (not c.get("hard_news") and GRIM.search(f["title"])):
                    continue
                age = (NOW - f["date"]).total_seconds() / 86400
                if age > c["fresh_days"] * 3 or age < -1:
                    continue
                if not s.get("all") and not hits(on_topic(head), c["must"]) and hits(on_topic(f["text"][:400]), c["must"]) < 3:
                    continue
                rows[f["link"]] = {"title": f["title"], "url": f["link"], "source": s["name"], "trust": s["trust"], "age": max(age, 0),
                                   "date": f["date"].astimezone(KST).date().isoformat(), "blurb": f["text"].strip(), "tags": f["tags"],
                                   "fit": min(hits(head + " " + f["text"][:600], c["keywords"]), 4), "words": len(f["text"].split()),
                                   "evidence": 0, "opened": False, "read": s.get("read", True)}
                if c.get("areas"):  # news from Korea and news from the rest of the world are chosen side by side
                    home = KOREA_AT_HOME.search(f["title"]) if s.get("home") else None
                    rows[f["link"]]["area"] = "kr" if home or KOREA.search(f["title"]) else "world"
        rows = list(rows.values())
        for a in rows:  # how many of our own outlets are on the same story right now
            a["near"] = len({b["source"] for b in rows if b is a or near_story(a, b)})
        new = [a for a in rows if a["age"] <= c["fresh_days"]]
        out[cat] = rows if c.get("steady") and len(new) < 5 else new  # music and literature look further back in a quiet week
        log["found"][cat] = len(out[cat])
    return out


ROBOTS = {}


def allowed(url):
    host = "{0.scheme}://{0.netloc}".format(urllib.parse.urlsplit(url))
    if host not in ROBOTS:
        rp = urllib.robotparser.RobotFileParser()
        try:
            rp.parse(get(host + "/robots.txt", 10)[0].decode("utf-8", "replace").splitlines())
        except Exception:
            rp = None  # unreadable rules: stay out
        ROBOTS[host] = rp
    return bool(ROBOTS[host] and ROBOTS[host].can_fetch(AGENT, url))


def open_article(a):
    """Measure length and evidence. Nothing from the page is stored but the counts."""
    try:
        if not allowed(a["url"]):
            return
        raw, enc = get(a["url"], 20, "text/html")
        page = raw.decode(enc, "replace")
        body = re.search(r"<article\b.*?</article>", page, re.S | re.I)
        body = body[0] if body else page
        n = sum(len(plain(p).split()) for p in re.findall(r"<p\b[^>]*>(.*?)</p>", body, re.S | re.I))
        a["words"] = max(a["words"], n)
        a["evidence"] = len({m[0].lower() for m in EVIDENCE.finditer(body)})
        a["opened"] = True
    except Exception:
        pass


def hacker_news(a):
    u = urllib.parse.urlsplit(a["url"])
    q = urllib.parse.urlencode({"query": u.netloc.removeprefix("www.") + u.path, "restrictSearchableAttributes": "url", "tags": "story", "hitsPerPage": 5})
    rows = json.loads(get("https://hn.algolia.com/api/v1/search?" + q, 15)[0])["hits"]
    key = lambda x: (lambda p: (p.netloc.removeprefix("www."), p.path.rstrip("/"), p.query))(urllib.parse.urlsplit(clean_url(x)))
    same = [r for r in rows if r.get("url") and key(r["url"]) == key(a["url"])]
    return sum((r.get("points") or 0) for r in same), sum((r.get("num_comments") or 0) for r in same)


def wikipedia(log):
    """The most-read English Wikipedia pages of the last full day: who and what people are looking up."""
    for back in (1, 2):
        d = NOW - dt.timedelta(days=back)
        try:
            raw = get(f"https://wikimedia.org/api/rest_v1/metrics/pageviews/top/en.wikipedia/all-access/{d:%Y/%m/%d}", 20)[0]
            rows = json.loads(raw)["items"][0]["articles"]
            names = {}
            for r in rows:
                n = re.sub(r"\s*\(.*?\)", "", r["article"].replace("_", " ")).strip()
                # only full names and phrases, or single words would match by accident
                if len(n.split()) >= 2 and ":" not in n and not re.search(r"^(List of|Deaths in|\d{4} in)|^Main Page$", n):
                    names.setdefault(n, r["rank"])
            log["signals"]["wikipedia"] = f"ok, {len(names)} names from {d:%Y-%m-%d}"
            return names
        except Exception as e:
            log["signals"]["wikipedia"] = f"unavailable: {type(e).__name__}"
    return {}


def looked_up(a, names):
    text = a["title"] + " " + " ".join(a["tags"]) + " " + a["blurb"][:300]
    found = [(rank, n) for n, rank in names.items() if n in text and re.search(r"\b" + re.escape(n) + r"\b", text)]
    return min(found) if found else None


def mastodon(log):
    links = {}
    try:
        for off in (0, 20, 40):
            for r in json.loads(get(f"https://mastodon.social/api/v1/trends/links?limit=20&offset={off}", 15)[0]):
                links[clean_url(r["url"])] = sum(int(h["accounts"]) for h in r.get("history", [])[:3])
        log["signals"]["mastodon"] = f"ok, {len(links)} links"
    except Exception as e:
        log["signals"]["mastodon"] = f"unavailable: {type(e).__name__}"
    return links


def score(a):
    q = {"trust": round(1.8 * a["trust"], 1), "depth": round(12 * min(a["words"], 1200) / 1200, 1),
         "evidence": min(a["evidence"], 4) * 2, "fit": round(min(a["fit"], 4) * 1.75, 1)}
    if CLICKBAIT.search(a["title"]):
        q["clickbait"] = -12
    if LISTS.search(a["title"]):
        q["list"] = -10
    grow = lambda n, full, top: round(min(top, top * math.log1p(max(n, 0)) / math.log1p(full)), 1)
    h = {"fresh": round(20 * math.exp(-a["age"] / 3), 1),
         "coverage": grow(a.get("near", 1) - 1, 6, 15),
         "hacker_news": grow(a.get("hn", 0) + a.get("hn_comments", 0), 500, 10),
         "wikipedia": round(7 * (1 - a["wiki"][0] / 1100), 1) if a.get("wiki") else 0,
         "mastodon": grow(a.get("masto", 0), 200, 3)}
    a["quality"], a["heat"] = round(max(0, sum(q.values())), 1), round(sum(h.values()), 1)
    a["score"], a["parts"] = round(a["quality"] + a["heat"], 1), {**q, **h}


def same_topic(a, b):
    return len(words_of(a["title"]) & words_of(b["title"])) >= 2


def near_story(a, b):
    x, y = words_of(a["title"]), words_of(b["title"])
    return len(x & y) >= 3 or same_story(a, b)


def same_story(a, b):
    x, y = words_of(a["title"]), words_of(b["title"])
    return bool(x and y) and len(x & y) / min(len(x), len(y)) >= 0.6


def choose(rows):
    """The list for one category: up to PICKS chosen articles first, then the rest by score."""
    readable = lambda a: a.get("read", True) and a["opened"] and a["words"] >= 300 and a["quality"] >= MIN_QUALITY
    # a story led by an outlet we cannot summarise still counts: its heat passes to a readable article on it
    lead = lambda a: (a["score"] + max(b["score"] for b in rows if b is a or near_story(a, b))) / 2
    picks = []
    for a in sorted(filter(readable, rows), key=lambda r: -lead(r)):
        if len(picks) < PICKS and not any(b["source"] == a["source"] or same_topic(a, b) for b in picks):
            picks.append(a)
    rest = []
    for a in sorted(rows, key=lambda r: -r["score"]):
        if a not in picks and not any(same_story(a, b) for b in picks + rest) and sum(b["source"] == a["source"] for b in rest) < 3:
            rest.append(a)
    for a in rows:
        a["pick"] = a in picks
    return (picks + rest)[:PER_CATEGORY]


def main():
    cfg = json.loads((ROOT / "finder/sources.json").read_text("utf-8"))["categories"]
    today = NOW.astimezone(KST).date()
    seen = set()  # nothing shown on the site in the last 45 days comes back; the list is for the next issue, so today's counts too
    for p in (ROOT / "editions").glob("20??-??-??.json"):
        if (today - dt.date.fromisoformat(p.stem)).days <= 45:
            seen |= {i["url"] for i in json.loads(p.read_text("utf-8"))["items"]}
    log = {"feeds": [], "found": {}, "signals": {}}
    found = collect(cfg, seen, log)
    links, names = mastodon(log), wikipedia(log)
    taken, result, hn_bad = set(), {}, 0
    # narrow categories choose first, so a language story in a general feed lands in linguistics
    for cat in sorted(cfg, key=lambda c: ["math", "linguistics", "memes", "literature", "music", "politics"].index(c)):
        rows = [a for a in found[cat] if a["url"] not in taken]
        for a in rows:
            a["masto"], a["wiki"] = links.get(a["url"], 0), looked_up(a, names)
            score(a)
        result[cat], every = [], rows
        for area in (("kr", "world") if cfg[cat].get("areas") else (None,)):
            rows = [a for a in every if a.get("area") == area]
            rows = sorted(rows, key=lambda r: -r["score"])
            short, per = [], {}
            for a in rows:
                # half of the places are for sources that can be summarised
                room = sum(b["read"] == a["read"] for b in short) < OPENED // 2 or len(short) >= OPENED
                if per.get(a["source"], 0) < 4 and room and len(short) < OPENED:
                    short.append(a)
                    per[a["source"]] = per.get(a["source"], 0) + 1
            with cf.ThreadPoolExecutor(6) as ex:
                list(ex.map(open_article, short))
            for a in short:
                try:
                    a["hn"], a["hn_comments"] = hacker_news(a)
                except Exception:
                    hn_bad += 1
                score(a)
            result[cat] += choose(short)
        taken |= {a["url"] for a in result[cat]}
    log["signals"]["hacker_news"] = f"{hn_bad} failed"
    keep = ("title", "url", "source", "date", "score", "quality", "heat", "words", "opened", "read", "hn", "hn_comments", "near", "wiki", "masto", "parts", "pick", "area")
    out = {"date": today.isoformat(), "made": NOW.isoformat(timespec="seconds"),
           "categories": {c: [{k: a[k] for k in keep if k in a} for a in result[c]] for c in cfg}}
    if not any(out["categories"].values()):
        print(json.dumps(log, indent=1))
        sys.exit("no articles found: yesterday's list is kept")
    DATA.mkdir(exist_ok=True)
    text = json.dumps(out, ensure_ascii=False, indent=1)
    (DATA / "latest.json").write_text(text, "utf-8")
    (DATA / "log.json").write_text(json.dumps(log, ensure_ascii=False, indent=1), "utf-8")
    for c, rows in out["categories"].items():
        print("\n" + c, f"({log['found'][c]} found)")
        for a in rows:
            print(f"  {'*' if a['pick'] else ' '} {a['score']:5} q{a['quality']} h{a['heat']}  {a['source']}: {a['title'][:80]}")


if __name__ == "__main__":
    main()
