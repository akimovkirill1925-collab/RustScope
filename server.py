import argparse
import concurrent.futures as cf
import datetime as dt
import gzip
import html
import json
import os
import re
import threading
import time
import urllib.request as u
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import alerts
import catalog
import pages
from demo import snapshot

os.chdir(Path(__file__).parent)
sources = {
    20: "magicrust.gg/ru/servers",
    13: "rust-servers.ru",
    70: "monwave.ru/rust",
    71: "gamemonitoring.ru/rust/servers",
    72: "wargm.ru/servers/rust",
    21: "www.rust-ru.com/servers",
    79: "rustservertrends.org/top-official-rust-servers?sort=players",
    29: "rustserverlist.com",
    14: "www.gametracker.com/search/rust/",
    77: "gtscope.com/games/rust",
    23: "rustoria.co/servers",
    33: "rustfornoobs.com/servers",
    75: "rustserverstats.world/rust-servers-full-list",
}
ip = r"(?:\d+\.){3}\d+:\d+"


def match(p, s):
    m = re.search(p, s, re.IGNORECASE)
    return m[1] if m else ""


def clean(s):
    return " ".join(html.unescape(re.sub("<[^>]*>", " ", s)).split())


def classify(name, hint=""):
    h = name.casefold()
    if re.search(r"vanil+а?|ванил|классик|classic", h):
        return "van"
    if re.search(r"\bmod+ed\b|с модами|модифиц|модов", h):
        return "mod"
    return hint


def parse(i, s):
    s = " ".join(s.split())
    out = {}

    def add(n, a, t, typ="", day="", date="", url="", extra=""):
        n = clean(n)
        m = re.search(r"(\d+)\s*/\s*(\d+)", t)
        if not n or not m or not (re.fullmatch(r"[\w.-]+:\d{1,5}", a) or url):
            return
        h = (n + " " + extra).lower().replace("х", "x")
        rate = match(r"\bx(\d+(?:[.,]\d+)?)\b", h) or match(
            r"\b(\d+(?:[.,]\d+)?)x\b", h
        )
        rate = rate.replace(",", ".")
        team = next((v for v in ["quad", "trio", "duo", "solo"] if v in h), "")
        typ = classify(h, typ)
        out[a or url] = {
            "name": n,
            "addr": a,
            "p": int(m[1]),
            "cap": int(m[2]),
            "type": typ,
            "day": day,
            "date": date,
            "url": url,
            "rate": rate or ("1" if typ == "van" else ""),
            "team": team,
            "pve": "pve" in h or "пве" in h,
            "src": [i],
        }

    def upcoming(d, month):
        now = dt.date.today()
        try:
            x = dt.date(now.year, month, int(d))
            if x < now - dt.timedelta(days=1):
                x = x.replace(year=x.year + 1)
            return x.isoformat() if (x - now).days < 65 else ""
        except ValueError:
            return ""

    if i == 23:
        for obj in re.findall(
            r'\{"id"\s*:\s*"[^{}]+?"ip"\s*:\s*"[^{}]+\}', s.replace('\\"', '"')
        ):
            o = json.loads(obj)
            if o.get("status") and "maxPlayers" in o:
                add(
                    o["name"],
                    f"{o['ip']}:{o['port']}",
                    f"{o['players']}/{o['maxPlayers']}",
                    "van" if "vanilla" in o["id"] else "",
                )
        return out
    sep = {
        20: 'data-filters="',
        13: 'class="block-title fw-semibold"',
        70: 'class="server-name"',
        71: "<tr ",
        72: '<a class="name ',
        21: 'class="srv-item"',
        79: "<tr>",
        75: "<tr>",
        29: 'class="server-card-wide"',
        14: "<tr>",
        77: 'class="srv-row__name"',
        33: 'class="server-card"',
    }[i]
    for b in s.split(sep)[1:]:

        def g(p, b=b):
            return match(p, b)

        a = g("(" + ip + ")")
        t = clean(b)
        if i == 20:
            d = g(r"wipe_day_(\d)")
            add(
                "Magic Rust " + g(r'server-monitoring__name">(.*?)</div>'),
                a,
                t,
                "van" if b.startswith("vanilla|") else "mod",
                str(int(d) or 7) if d and "weekly" in b else "",
            )
        if i == 13 and a:
            w = re.search(r"Следующий вайп будет (\d+) (\w+)", b)
            months = [
                "янв",
                "фев",
                "мар",
                "апр",
                "май",
                "июн",
                "июл",
                "авг",
                "сен",
                "окт",
                "ноя",
                "дек",
            ]
            date = (
                upcoming(w[1], months.index(w[2]) + 1) if w and w[2] in months else ""
            )
            add(g(">(.*?)</a>"), a, t.split(a)[-1].replace(" из ", "/"), date=date)
        if i == 70:
            add(
                g(">(.*?)</a>"),
                a,
                g('color-swich">([^<]+)'),
                "mod" if "С модами" in b else "van" if "Ванилла" in b else "",
            )
        if i == 71:
            add(
                g(r'href="/rust/servers/\d+"[^>]*>([^<]+)'),
                a,
                t.split(a)[-1] if a else "",
            )
        if i == 72:
            add(g(">(.*?)</a>"), a, clean(g("Онлайн['\"]>(.*?)</div>")))
        if i == 21:
            add(
                g('name-txt">([^<]+)'),
                "",
                g('srv-inline">([^<]+)'),
                url="https://www.rust-ru.com" + g(r'href="(/servers/\d+)"'),
            )
        if i in (79, 75):
            w = re.search(r'data-l="next" title="\w+ (\d+) (\w+)', b)
            date = upcoming(w[1], time.strptime(w[2], "%b").tm_mon) if w else ""
            add(
                g('href="/servers/[^"]+">([^<]+)'),
                a,
                re.sub(r" [+\-−]\d+ /", " /", t.split(a)[-1]) if a else "",
                "van"
                if "chip-vanilla" in b or ">vanilla<" in b
                else "mod"
                if "modded" in b
                else "",
                date=date,
            )
        if i == 29:
            add(
                g('server-name-wide">(.*?)</span>'),
                g('data-connect="connect ([^"]+)'),
                t.partition("Online players:")[2],
                extra=g('stat-value-sm">([^<]+)'),
            )
        if i == 14:
            add(
                g('href="/server_info/[^"]+">(.*?)</a>'),
                a,
                clean(g("</a> </td> <td> (\\d+/\\d+)")),
            )
        if i == 77:
            add(
                g('href="https://gtscope.com/server/[^"]+"[^>]*>(.*?)</a>'),
                a,
                t.split(a)[-1] if a else "",
            )
        if i == 33:
            add(g("<h4[^>]*>(.*?)</h4>"), a, clean(b.partition("</h4>")[2]))
    return out


demo = True
use_pages = False
cache = Path("data.json")
data = {}


def update(i):
    try:
        with u.urlopen(
            u.Request(
                "https://" + sources[i],
                headers={"User-Agent": "Mozilla/5.0 (compatible; RustScope/1.0)"},
            ),
            timeout=12,
        ) as res:
            rows = parse(i, res.read(5000000).decode("utf8", "ignore"))
        if not rows:
            raise ValueError("empty")
        data[str(i)] = catalog.record(
            rows, data.get(str(i), {}).get("rows", {}), int(time.time())
        )
    except (ValueError, KeyError, TypeError, OSError, IndexError) as e:
        print(i, e, flush=True)
        data[str(i)] = {**data.get(str(i), {"rows": {}, "time": 0}), "error": True}


def refresh():
    while True:
        with cf.ThreadPoolExecutor(5) as pool:
            list(pool.map(update, sources))
        tmp = cache.with_suffix(".tmp")
        tmp.write_text(json.dumps(data, ensure_ascii=False), "utf8")
        tmp.replace(cache)
        fresh = json.loads(api())
        alerts.notify(
            [
                r
                for r in fresh["rows"]
                if not fresh["sources"][str(r["src"][0])]["error"]
            ],
            int(time.time()),
        )
        time.sleep(300)


def api():
    if demo:
        return json.dumps(snapshot()).encode()
    rows = {}
    status = {}
    names = {}
    extra = pages.collect() if use_pages else {}
    for i, link in sources.items():
        item = data.get(str(i), {})
        entries = extra.get(i, {})
        if time.time() - item.get("time", 0) < 86400:
            for k, v in item.get("rows", {}).items():
                if entries.get(k, {}).get("seen", 0) <= item["time"]:
                    entries[k] = {**v, "seen": item["time"]}
        status[i] = {
            "link": "https://" + link,
            "count": len(entries),
            "time": item.get("time"),
            "error": item.get("error"),
        }

        for k, v in entries.items():
            name = v["name"].casefold()
            if i in (75, 23, 29, 79) and name in names:
                k = names[name]
            names[name] = k
            if k not in rows:
                rows[k] = {**v, "src": [i]}
            else:
                r = rows[k]
                if i not in r["src"]:
                    r["src"].append(i)
                for field in ["date", "type", "rate", "team"]:
                    r[field] = r[field] or v[field]
    for row in rows.values():
        row["type"] = classify(row["name"], row["type"])
        if row["src"][0] == 75:
            row["url"] = "https://rustserverstats.world/servers/" + row["addr"]
            row["addr"] = ""
    return json.dumps(
        {"rows": list(rows.values()), "sources": status}, ensure_ascii=False
    ).encode()


payload = b""
compressed = b""


def publish():
    global payload, compressed
    while True:
        try:
            payload = api()
            compressed = gzip.compress(payload, compresslevel=3)
        except (ValueError, KeyError, TypeError, OSError) as e:
            print(e, flush=True)
        time.sleep(15)


class LimitedServer(ThreadingHTTPServer):
    slots = threading.BoundedSemaphore(32)

    def __init__(self, *args):
        self.buckets = {}
        super().__init__(*args)

    rate_lock = threading.Lock()

    def allow_request(self, address):
        with self.rate_lock:
            now = time.monotonic()
            if len(self.buckets) >= 4096:
                self.buckets = {
                    key: value
                    for key, value in self.buckets.items()
                    if now - value[0] < 60
                }
            if address not in self.buckets and len(self.buckets) >= 4096:
                return False
            last, tokens = self.buckets.get(address, (now, 45))
            tokens = min(45, tokens + (now - last) * 1.5)
            if tokens < 1:
                return False
            self.buckets[address] = (now, tokens - 1)
            return True

    def process_request(self, request, address):
        request.settimeout(4)
        if not self.slots.acquire(False):
            try:
                request.sendall(
                    b"HTTP/1.1 429 Too Many Requests\r\nRetry-After: 3\r\nConnection: close\r\nContent-Length: 0\r\n\r\n"
                )
            except OSError:
                pass
            finally:
                self.shutdown_request(request)
            return
        try:
            super().process_request(request, address)
        except Exception:
            self.slots.release()
            raise

    def process_request_thread(self, *args):
        try:
            super().process_request_thread(*args)
        finally:
            self.slots.release()


class Handler(BaseHTTPRequestHandler):
    server_version = "RustScope"
    sys_version = ""

    def end_headers(self):
        self.send_header(
            "Content-Security-Policy",
            "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'",
        )
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def allow(self):
        hostname = self.headers.get("Host", "")
        port = self.server.server_port
        allowed = hostname in (f"127.0.0.1:{port}", f"localhost:{port}")
        if not allowed:
            self.send_error(403)
            return False
        if not self.server.allow_request(self.client_address[0]):
            self.send_error(429)
            return False
        return True

    def do_GET(self):
        if not self.allow():
            return
        p = self.path.split("?")[0]
        if self.headers.get("Sec-Fetch-Site") == "cross-site" and p not in (
            "/",
            "/ads.txt",
        ):
            return self.send_error(403)
        if p == "/api":
            body = payload or api()
            mime = "application/json"
        elif p in [
            "/",
            "/app.js",
            "/style.css",
            "/catalog-ui.css",
            "/land.svg",
        ]:
            body = Path(p[1:] or "index.html").read_bytes()
            mime = {
                "/": "text/html",
                "/app.js": "text/javascript",
                "/style.css": "text/css",
                "/catalog-ui.css": "text/css",
                "/land.svg": "image/svg+xml",
            }[p]
        else:
            return self.send_error(404)
        self.send_response(200)
        self.send_header("Content-Type", mime + "; charset=utf-8")
        if (
            p == "/api"
            and compressed
            and "gzip" in self.headers.get("Accept-Encoding", "")
        ):
            body = compressed
            self.send_header("Content-Encoding", "gzip")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description="RustScope local server browser")
    cli.add_argument(
        "--live",
        action="store_true",
        help="Refresh directory front pages and crawl linked pages. Refresh first pages every five minutes",
    )
    cli.add_argument("--port", type=int, default=8766)
    cli.add_argument(
        "--open", action="store_true", help="Open the local page in a browser"
    )
    args = cli.parse_args()
    demo = not args.live
    use_pages = args.live
    with LimitedServer(("127.0.0.1", args.port), Handler) as httpd:
        if not demo:
            if cache.exists():
                data = json.loads(cache.read_text("utf8"))
            pages.start(parse)
            threading.Thread(target=refresh, daemon=True).start()
            threading.Thread(target=publish, daemon=True).start()
        print(
            f"http://127.0.0.1:{httpd.server_port}/",
            "DEMO" if demo else "LIVE",
            flush=True,
        )
        if args.open:
            import webbrowser

            webbrowser.open(f"http://127.0.0.1:{httpd.server_port}/")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            pass
