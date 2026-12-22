import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import pages


class PageTests(unittest.TestCase):
    def test_merge_and_expiry(self):
        with (
            tempfile.TemporaryDirectory() as tmp,
            patch.object(pages, "folder", Path(tmp)),
            patch.object(pages.time, "time", return_value=100000),
        ):
            for n, stamp in enumerate([99900, 99950, 100], 2):
                key = "server" if n < 4 else "expired"
                (Path(tmp) / f"13-{n}.json").write_text(
                    json.dumps({"time": stamp, "rows": {key: {"p": n}}}), "utf8"
                )
            (Path(tmp) / "13-5.json").write_text("{", "utf8")
            self.assertEqual(pages.collect(), {13: {"server": {"p": 3, "seen": 99950}}})
