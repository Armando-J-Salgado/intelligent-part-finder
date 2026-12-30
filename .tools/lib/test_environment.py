import contextlib
import io
import sys
import tempfile
import unittest
from pathlib import Path

from environment import Environment, Step, run


class EnvironmentTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.log = Path(folder.name) / "log.txt"

    def step(self, name, exit_code=0):
        code = f"open({str(self.log)!r}, 'a').write('{name} '); raise SystemExit({exit_code})"
        return Step(name, [sys.executable, "-c", code])

    def run_quietly(self, environment, **options):
        with contextlib.redirect_stdout(io.StringIO()):
            return run(environment, **options)

    def steps_run(self):
        return self.log.read_text().split() if self.log.exists() else []

    def test_interrupt_closes_the_environment(self):
        def interrupt():
            raise KeyboardInterrupt

        environment = Environment("x", start=[self.step("start")], stop=[self.step("stop")])
        self.assertEqual(self.run_quietly(environment, wait=interrupt), 0)
        self.assertEqual(self.steps_run(), ["start", "stop"])

    def test_failed_step_skips_the_rest_and_closes(self):
        environment = Environment(
            "x", start=[self.step("bad", 1), self.step("never")], stop=[self.step("stop1", 1), self.step("stop2")]
        )
        self.assertEqual(self.run_quietly(environment), 1)
        self.assertEqual(self.steps_run(), ["bad", "stop1", "stop2"])

    def test_reset_runs_only_when_asked(self):
        environment = Environment("x", start=[self.step("start")], reset=[self.step("reset")])
        self.run_quietly(environment, wait=lambda: None)
        self.run_quietly(environment, reset=True, wait=lambda: None)
        self.assertEqual(self.steps_run(), ["start", "reset", "start"])

    def test_missing_program_or_steps_starts_nothing(self):
        environment = Environment("x", requires=["programa-inexistente"], start=[self.step("start")])
        self.assertEqual(self.run_quietly(environment), 1)
        self.assertEqual(self.run_quietly(Environment("x")), 1)
        self.assertEqual(self.steps_run(), [])


if __name__ == "__main__":
    unittest.main()
