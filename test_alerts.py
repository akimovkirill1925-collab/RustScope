import datetime as dt
import unittest
from unittest.mock import patch

import alerts


class AlertTests(unittest.TestCase):
    def test_slots(self):
        now = 1800000000
        row = {"cap": 50, "p": 50, "seen": now}
        messages, state = alerts.changes({"a": row}, {"a"}, {}, now)
        self.assertFalse(messages)
        row.update(p=49, seen=now + 300)
        messages, updated = alerts.changes({"a": row}, {"a"}, state, now + 300)
        self.assertEqual(len(messages), 1)
        self.assertFalse(alerts.changes({"a": row}, {"a"}, updated, now + 300)[0])
        self.assertFalse(alerts.changes({"a": row}, {"a"}, state, now + 1200)[0])
        self.assertFalse(alerts.changes({"a": row}, {"b"}, state, now + 300)[0])

    def test_wipe(self):
        now = 1800000000
        row = {
            "cap": 50,
            "p": 20,
            "seen": now,
            "date": dt.date.fromtimestamp(now).isoformat(),
        }
        messages, state = alerts.changes({"a": row}, {"a"}, {}, now)
        self.assertEqual(len(messages), 1)
        self.assertFalse(alerts.changes({"a": row}, {"a"}, state, now)[0])

    def test_mock_delivery(self):
        with patch("alerts.urllib.request.build_opener") as opener:
            opener.return_value.open.return_value.__enter__.return_value.read.return_value = b'{"ok":true}'
            alerts.send("123:dummy", "456", "test")
            self.assertEqual(opener.return_value.open.call_count, 1)
