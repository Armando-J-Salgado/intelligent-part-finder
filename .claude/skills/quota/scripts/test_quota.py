import tempfile
import unittest
from pathlib import Path

import quota

NOW = 1_000_000
LIMITS = {
    "five_hour": {"used_percentage": 42.5, "resets_at": NOW + 2 * 3600 + 600},
    "seven_day": {"used_percentage": 90, "resets_at": NOW + 3 * 86400},
}


class QuotaTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        quota.CACHE = Path(folder.name) / "cache" / "quota.json"

    def test_statusline_shows_both_windows_and_saves_them_for_agents(self):
        line = quota.statusline({"rate_limits": LIMITS}, NOW)
        self.assertIn("se renueva en 2 h 10 min", line)
        self.assertIn(quota.RED, line)
        report = quota.report(NOW + 300)
        self.assertIn("90% usado", report)
        self.assertIn("Medido hace 5 min", report)

    def test_statusline_without_limits_uses_last_measurement(self):
        quota.save(LIMITS, NOW)
        self.assertIn("90% usado", quota.statusline({}, NOW))

    def test_expired_or_missing_measurements_are_not_shown(self):
        self.assertIn("Sin medición", quota.report(NOW))
        quota.save(LIMITS, NOW)
        self.assertNotIn("5 horas", quota.report(NOW + 86400))
        self.assertIn("Sin medición", quota.report(NOW + 7 * 86400))


if __name__ == "__main__":
    unittest.main()
