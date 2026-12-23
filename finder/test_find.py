import datetime as dt
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import find

D = dt.datetime.now(dt.timezone.utc)
RSS = f"""<?xml version="1.0"?><rss xmlns:dc="http://purl.org/dc/elements/1.1/"><channel><title>x</title>
<item><title>How a &lt;i&gt;dialect&lt;/i&gt; survives</title><link>https://a.org/1?utm_source=rss&amp;id=3</link><pubDate>{D:%a, %d %b %Y %H:%M:%S} +0000</pubDate><category>Language</category><description>&lt;p&gt;A study.&lt;/p&gt;</description></item>
<item><title>Old story</title><link>https://a.org/2</link><pubDate>Mon, 01 Jan 2024 00:00:00 +0000</pubDate></item></channel></rss>""".encode()
ATOM = b"""<feed xmlns="http://www.w3.org/2005/Atom"><entry><title>T</title><link rel="alternate" href="https://b.org/x"/><published>2026-12-01T00:00:00Z</published></entry></feed>"""


def art(**k):
    a = dict(title="A proof about primes", url="u", source="S", trust=8, age=1, words=900, evidence=2, fit=2, opened=True)
    a.update(k)
    find.score(a)
    return a


class T(unittest.TestCase):
    def test_feed(self):
        r = list(find.parse_feed(RSS))
        self.assertEqual(r[0]["title"], "How a dialect survives")
        self.assertEqual(r[0]["link"], "https://a.org/1?id=3")
        self.assertEqual(next(find.parse_feed(ATOM))["link"], "https://b.org/x")
        with self.assertRaises(ValueError):
            list(find.parse_feed(b"<!DOCTYPE x [<!ENTITY a 'b'>]><rss/>"))

    def test_collect_drops_old_and_seen(self):
        find.get = lambda u, *a, **k: (RSS, "utf-8")
        cfg = {"c": {"keywords": ["dialect"], "must": ["dialect"], "fresh_days": 7, "sources": [{"name": "A", "url": "https://a.org/f", "trust": 5}]}}
        log = {"feeds": [], "found": {}, "signals": {}}
        self.assertEqual(len(find.collect(cfg, set(), log)["c"]), 1)
        self.assertEqual(find.collect(cfg, {"https://a.org/1?id=3"}, log)["c"], [])

    def test_score_bounds_and_order(self):
        top = art(trust=10, words=9999, evidence=9, fit=4, age=0, hn=99999, near=99, wiki=(1, "X"), masto=99999)
        self.assertLessEqual(top["quality"], 45.01)
        self.assertLessEqual(top["heat"], 55.01)
        self.assertGreater(art(hn=300)["score"], art()["score"])
        self.assertLess(art(title="10 things you won't believe")["score"], art()["score"])

    def test_hot_beats_old(self):
        self.assertGreater(art(age=0.2, near=4, trust=7)["score"], art(age=9, trust=10, words=3000, evidence=4)["score"])

    def test_choose(self):
        r = find.choose([art(title="Prime gaps shrink again", url="1", trust=10), art(title="Prime gaps shrink", url="2"), art(title="Knots untangled", url="3"), art(title="Shapes that tile", url="4", source="Z", trust=6)])
        self.assertEqual([a["url"] for a in r if a["pick"]], ["1", "4"])
        self.assertNotIn("2", [a["url"] for a in r])

    def test_pick_must_be_readable(self):
        r = find.choose([art(title="Prime gaps shrink", url="1", trust=10, opened=False), art(title="Knots untangled", url="2", source="Z")])
        self.assertEqual([a["url"] for a in r if a["pick"]], ["2"])

    def test_hot_story_goes_to_a_readable_outlet(self):
        r = find.choose([art(title="Leaders sign border treaty in Geneva", url="1", near=8, read=False),
                         art(title="Border treaty signed: leaders meet in Geneva", url="2", source="B", age=2),
                         art(title="A new harbour opens", url="3", source="C", age=1), art(title="Ferry timetable changes", url="4", source="D", age=1)])
        self.assertEqual(r[0]["url"], "2")
        self.assertFalse(any(a["pick"] for a in r if a["url"] == "1"))

    def test_gossip_is_not_picked(self):
        self.assertFalse(find.choose([art(title="Stars trade barbs", trust=5, words=400, evidence=0, fit=1, near=9)])[0]["pick"])

    def test_topic(self):
        self.assertEqual(find.hits(find.on_topic("A large language model writes"), ["language"]), 0)
        self.assertEqual(find.hits("Many languages, one code", ["language"]), 1)

    def test_lookup(self):
        a = dict(title="Yukio Mishima in full", tags=[], blurb="")
        self.assertEqual(find.looked_up(a, {"Yukio Mishima": 40, "Clint Eastwood": 1}), (40, "Yukio Mishima"))

    def test_skip(self):
        self.assertTrue(find.GRIM.search("Rapper arrested in Miami"))
        self.assertFalse(find.SKIP.search("The shape of a song"))


if __name__ == "__main__":
    unittest.main()
