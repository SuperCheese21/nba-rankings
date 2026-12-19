from datetime import datetime
import unittest
from unittest.mock import patch

from scripts.schedule import active


class ScheduleTests(unittest.TestCase):
    @patch("scripts.schedule.requests.get")
    def test_game_states_and_midnight(self, get):
        # Saturday night's last game can still be running on Sunday at 1 AM ET.
        now = datetime.fromisoformat("2026-12-20T06:00:00+00:00")
        for status, start, expected in [
            ("in", "2026-12-20T03:00Z", True),
            ("post", "2026-12-20T03:00Z", False),
            ("pre", "2026-12-20T03:00Z", True),
            ("pre", "2026-12-20T07:00Z", False),
        ]:
            get.return_value.json.return_value = {
                "events": [{"date": start, "status": {"type": {"state": status}}}]
            }
            self.assertEqual(active(now), expected)
            self.assertEqual(get.call_args.kwargs["params"]["dates"], "20261219")

    @patch("scripts.schedule.requests.get")
    def test_no_games(self, get):
        get.return_value.json.return_value = {"events": []}
        self.assertFalse(active(datetime.fromisoformat("2026-12-20T20:00:00+00:00")))
