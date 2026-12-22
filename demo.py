"""Synthetic fixtures with documentation-only addresses."""

from datetime import date, timedelta
from time import time


def snapshot():
    now = int(time())
    rows = []
    for i, (name, players, cap, rate, team) in enumerate(
        [
            ("North Harbor | Vanilla", 142, 200, "1", ""),
            ("Ледокол | Duo", 96, 100, "2", "duo"),
            ("Pine Valley | PvE", 48, 80, "1", ""),
            ("Плато | Trio", 120, 120, "3", "trio"),
            ("Salt Lake | Solo", 0, 60, "5", "solo"),
            ("Остров | Quad", 35, 100, "10", "quad"),
        ]
    ):
        rows.append(
            {
                "name": name,
                "addr": f"192.0.2.{i + 1}:28015",
                "p": players,
                "cap": cap,
                "type": "van" if rate == "1" else "mod",
                "rate": rate,
                "team": team,
                "day": "",
                "date": (date.today() + timedelta(days=i)).isoformat(),
                "pve": i == 2,
                "history": [
                    [now - (11 - j) * 300, max(0, players - (11 - j) * (i % 3 + 1))]
                    for j in range(12)
                ],
                "seen": now,
                "src": [0],
                "demo": True,
                "url": "",
            }
        )
    return {
        "demo": True,
        "rows": rows,
        "sources": {
            0: {
                "link": "https://example.invalid",
                "count": len(rows),
                "time": now,
                "error": False,
            }
        },
    }
