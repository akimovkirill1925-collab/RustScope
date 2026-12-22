import json
import threading
import unittest
from http.client import HTTPConnection
from unittest.mock import patch

import catalog
import server


class CatalogTests(unittest.TestCase):
    def test_parser(self):
        item = {
            "id": "vanilla",
            "name": "Harbor Duo x2",
            "ip": "192.0.2.1",
            "port": 28015,
            "status": True,
            "players": 42,
            "maxPlayers": 100,
        }
        row = server.parse(23, json.dumps(item))["192.0.2.1:28015"]
        self.assertEqual((row["team"], row["rate"], row["p"]), ("duo", "2", 42))
        item["ip"] = "bad;quit"
        self.assertFalse(server.parse(23, json.dumps(item)))

    def test_history(self):
        rows = {}
        for i in range(15):
            rows = catalog.record({"a": {"p": i}}, rows, i * 300)["rows"]
        self.assertEqual(len(rows["a"]["history"]), 12)
        self.assertEqual(
            catalog.record({"a": {"p": 0}}, rows, 9000)["rows"]["a"]["history"],
            [[9000, 0]],
        )

    def test_merge_and_expiry(self):
        row = server.snapshot()["rows"][0]
        record = catalog.record({"a": row}, {}, 100000)
        with (
            patch.object(server, "demo", False),
            patch.object(server, "data", {"20": record, "13": record}),
            patch.object(server.time, "time", return_value=100001) as clock,
        ):
            self.assertEqual(json.loads(server.api())["rows"][0]["src"], [20, 13])
            clock.return_value += 86400
            self.assertFalse(json.loads(server.api())["rows"])

    def test_local_http(self):
        with server.LimitedServer(("127.0.0.1", 0), server.Handler) as httpd:
            worker = threading.Thread(target=httpd.serve_forever)
            worker.start()
            try:
                for path, code in [
                    ("/", 200),
                    ("/api", 200),
                    ("/app.js", 200),
                    ("/data.json", 404),
                    ("/server.py", 404),
                    ("/.git/config", 404),
                    ("/badhost", 403),
                ]:
                    conn = HTTPConnection(*httpd.server_address, timeout=3)
                    conn.request(
                        "GET", path, headers={"Host": "invalid"} if code == 403 else {}
                    )
                    response = conn.getresponse()
                    self.assertEqual(response.status, code)
                    body = response.read()
                    if path == "/api":
                        self.assertTrue(json.loads(body)["demo"])
                        self.assertEqual(len(json.loads(body)["rows"]), 6)
                    conn.close()
            finally:
                httpd.shutdown()
                worker.join()

    def test_rate_limit(self):
        with (
            server.LimitedServer(("127.0.0.1", 0), server.Handler) as httpd,
            patch.object(server.time, "monotonic", return_value=10),
        ):
            self.assertEqual(sum(httpd.allow_request("local") for _ in range(50)), 45)
