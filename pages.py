import json
import re
import threading
import time
import urllib.error
import urllib.request as u
from pathlib import Path

folder = Path("catalog")

paths = {
    13: "rust-servers.ru/?page={}",
    70: "monwave.ru/rust?page={}",
    72: "wargm.ru/servers/rust?page={}",
    79: "rustservertrends.org/top-official-rust-servers?page={}",
    29: "rustserverlist.com/servers/{}",
    14: "www.gametracker.com/search/rust/?searchpge={}",
    75: "rustserverstats.world/rust-servers-full-list?page={}",
}


def fetch(url):
    with u.urlopen(
        u.Request(
            "https://" + url,
            headers={"User-Agent": "Mozilla/5.0 (compatible; RustScope/1.0)"},
        ),
        timeout=30,
    ) as res:
        return res.read(5000000).decode("utf8", "ignore")


def crawl(i, parse):
    n = 2
    failures = 0
    while True:
        if n > 100:
            time.sleep(3600)
            n = 2
        path = folder / f"{i}-{n}.json"
        try:
            if path.exists() and time.time() - path.stat().st_mtime < max(
                600, min(n * 10, 3600)
            ):
                more = json.loads(path.read_text("utf8"))["more"]
            else:
                time.sleep(8)
                s = fetch(paths[i].format(n))
                rows = parse(i, s)
                if not rows:
                    raise ValueError("empty")
                key = {29: "/servers/", 14: "searchpge="}.get(i, "page=")
                more = bool(re.search(re.escape(key) + str(n + 1) + r"(?!\d)", s))
                tmp = path.with_suffix(".tmp")
                tmp.write_text(
                    json.dumps(
                        {"rows": rows, "more": more, "time": int(time.time())},
                        ensure_ascii=False,
                    ),
                    "utf8",
                )
                tmp.replace(path)
            failures = 0
            if more:
                n += 1
            else:
                time.sleep(600)
                n = 2
        except (OSError, ValueError, TypeError, KeyError, IndexError) as e:
            print(i, n, e, flush=True)
            if isinstance(e, urllib.error.HTTPError) and e.code == 403:
                return
            failures += 1
            if isinstance(e, urllib.error.HTTPError) and e.code == 429:
                time.sleep(1800)
            elif failures >= 3:
                time.sleep(600)
                failures = 0
                n = 2
            else:
                time.sleep(10)


def start(parse):
    folder.mkdir(exist_ok=True)
    for i in paths:
        threading.Thread(target=crawl, args=(i, parse), daemon=True).start()


def collect():
    groups = {}
    now = time.time()
    for path in folder.glob("*.json"):
        try:
            if now - path.stat().st_mtime >= 86400:
                continue
            source = int(path.stem.split("-")[0])
            if source not in paths:
                continue
            page = json.loads(path.read_text("utf8"))
            seen = page["time"]
            if not 0 <= now - seen < 86400:
                continue
            group = groups.setdefault(source, {})
            for key, row in page["rows"].items():
                if group.get(key, {}).get("seen", 0) < seen:
                    group[key] = {**row, "seen": seen}
        except (ValueError, TypeError, KeyError, OSError, AttributeError):
            continue
    return groups
