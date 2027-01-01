import contextlib
import io
import signal
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

import environment as environment_module
from environment import Environment, Step, run


class EnvironmentCase(unittest.TestCase):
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


class EnvironmentTest(EnvironmentCase):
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


def press_ctrl_c():
    signal.raise_signal(signal.SIGINT)


class CtrlCTest(EnvironmentCase):
    """The Ctrl+C is a real SIGINT raised in this process, so it works the same on Windows and Linux."""

    def setUp(self):
        super().setUp()
        self.addCleanup(signal.signal, signal.SIGINT, signal.getsignal(signal.SIGINT))
        signal.signal(signal.SIGINT, signal.default_int_handler)
        self.environment = Environment("x", start=[self.step("start")], stop=[self.step("stop1"), self.step("stop2")])

    def run_under_ctrl_c(self, **options):
        try:
            return self.run_quietly(self.environment, **options)
        except KeyboardInterrupt:
            self.fail("a Ctrl+C cut the closing of the environment")

    def test_a_second_ctrl_c_does_not_cut_the_closing(self):
        run_step = environment_module.run_step

        def run_step_while_pressing_again(step, **options):
            if step in self.environment.stop:
                press_ctrl_c()
            return run_step(step, **options)

        with mock.patch.object(environment_module, "run_step", run_step_while_pressing_again):
            self.assertEqual(self.run_under_ctrl_c(wait=press_ctrl_c), 0)
        self.assertEqual(self.steps_run(), ["start", "stop1", "stop2"])

    def test_ctrl_c_is_ignored_from_the_moment_the_first_one_arrives(self):
        handlers = []

        def wait():
            try:
                press_ctrl_c()
            except KeyboardInterrupt:
                handlers.append(signal.getsignal(signal.SIGINT))
                raise

        self.run_under_ctrl_c(wait=wait)
        self.assertEqual(handlers, [signal.SIG_IGN])

    def test_ctrl_c_is_ignored_while_closing_after_a_failed_step(self):
        self.environment = Environment("x", start=[self.step("bad", 1)], stop=[self.step("stop1")])
        handlers = []
        with mock.patch.object(
            environment_module, "close", lambda _: handlers.append(signal.getsignal(signal.SIGINT)) or True
        ):
            self.assertEqual(self.run_under_ctrl_c(), 1)
        self.assertEqual(handlers, [signal.SIG_IGN])

    def test_the_previous_handler_comes_back_after_closing(self):
        def previous(signum, frame):
            pass

        signal.signal(signal.SIGINT, previous)
        self.run_under_ctrl_c(wait=lambda: None)
        self.assertIs(signal.getsignal(signal.SIGINT), previous)

    def test_only_the_closing_steps_leave_the_process_group_of_the_console(self):
        # A Ctrl+C in the console reaches every process of its group, whatever the script does with its own.
        apart = (
            {"creationflags": subprocess.CREATE_NEW_PROCESS_GROUP}
            if sys.platform == "win32"
            else {"start_new_session": True}
        )
        with mock.patch.object(environment_module.subprocess, "run", wraps=subprocess.run) as spawn:
            self.run_under_ctrl_c(wait=lambda: None)

        options = [{key: value for key, value in call.kwargs.items() if key != "cwd"} for call in spawn.call_args_list]
        self.assertEqual(options, [{}, apart, apart])
        self.assertEqual(self.steps_run(), ["start", "stop1", "stop2"])


if __name__ == "__main__":
    unittest.main()
