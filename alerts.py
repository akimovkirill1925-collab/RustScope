"""Optional outbound notifications for explicitly watched servers."""

import datetime as dt
import json
import os
import re
import urllib.request
from pathlib import Path

STATE = Path(".telegram-state.json")


def changes(rows, watch, state, now):
    today = dt.date.fromtimestamp(now)
    messages = []
    next_state = {}
    for address in sorted(watch):
        old = state.get(address, {})
        next_state[address] = old
        row = rows.get(address)
        if not row or not 0 <= now - row["seen"] < 600:
            continue
        free = max(0, row["cap"] - row["p"])
        current = dict(old)
        events = []
        if row["cap"] > 0:
            if (
                old.get("full")
                and free
                and now - old.get("seen", 0) < 900
                and now - old.get("sent", 0) >= 1800
            ):
                events.append(f"Свободных мест: {free}")
                current["sent"] = now
            current.update(full=not free, seen=row["seen"])
        wipe = row.get("date")
        if (
            wipe in (today.isoformat(), (today + dt.timedelta(days=1)).isoformat())
            and old.get("wipe") != wipe
        ):
            events.append(f"Ожидаемый вайп: {wipe}")
            current["wipe"] = wipe
        if events:
            messages.append(address + " — " + ", ".join(events))
        next_state[address] = current
    return messages, next_state


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def send(token, chat, text):
    if not re.fullmatch(r"[0-9]+:[A-Za-z0-9_-]+", token) or not re.fullmatch(
        r"-?[0-9]+", chat
    ):
        raise ValueError("Invalid Telegram settings")
    body = json.dumps({"chat_id": chat, "text": text}).encode()
    request = urllib.request.Request(
        f"https://api.telegram.org/bot{token}/sendMessage",
        data=body,
        headers={"Content-Type": "application/json"},
    )
    with urllib.request.build_opener(NoRedirect).open(request, timeout=8) as response:
        if not json.load(response).get("ok"):
            raise ValueError("Telegram rejected message")


def notify(entries, now):
    token = os.getenv("RUSTSCOPE_TG_TOKEN")
    chat = os.getenv("RUSTSCOPE_TG_CHAT")
    watch = {
        a.strip() for a in os.getenv("RUSTSCOPE_WATCH", "").split(",") if a.strip()
    }
    if not (token and chat and watch):
        return
    try:
        if len(watch) > 20:
            raise ValueError("Too many addresses")
        state = json.loads(STATE.read_text("utf8")) if STATE.exists() else {}
        rows = {r["addr"]: r for r in entries if r["addr"] and not r.get("demo")}
        messages, updated = changes(rows, watch, state, now)
        if messages:
            send(token, chat, "RustScope\n" + "\n".join(messages))
        temp = STATE.with_suffix(".tmp")
        temp.write_text(json.dumps(updated), "utf8")
        temp.replace(STATE)
    except Exception:  # noqa: BLE001 - Never log a network error containing the bot URL.
        print(
            "Telegram update failed. Check credentials, network and local state.",
            flush=True,
        )
