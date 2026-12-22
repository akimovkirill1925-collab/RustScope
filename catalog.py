"""Keep a bounded history for each address within a single directory."""


def record(rows, previous, now):
    for key, row in rows.items():
        samples = previous.get(key, {}).get("history", [])
        row["history"] = [[t, n] for t, n in samples if 0 < now - t < 3600][-11:] + [
            [now, row["p"]]
        ]
    return {"rows": rows, "time": now, "error": False}
