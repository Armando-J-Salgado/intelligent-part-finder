import datetime
import struct
import subprocess
import tempfile
import unittest
from pathlib import Path

from architecture_pdf import (
    IMAGE,
    BuildError,
    build,
    choose_layout,
    document_status,
    image_links,
    latest_record_date,
    plan_diagrams,
    png_size,
    text_height,
)

DOCUMENT = """# Title

**Status:** Draft for review. No code exists yet.

![A diagram.](diagrams/a.png)

**Status:** Accepted, 2026-11-02

**Status:** Proposed, 2026-12-30. Replaces another record.
"""


def png_bytes(width, height):
    return b"\x89PNG\r\n\x1a\n" + struct.pack(">I4sII", 13, b"IHDR", width, height)


class LayoutTest(unittest.TestCase):
    def layout(self, width, height):
        layout = choose_layout(width, height)
        return layout.paper, layout.flipped, layout.inline

    def test_small_diagram_stays_in_the_text_flow(self):
        self.assertEqual(self.layout(1424, 902), ("a4", False, True))
        self.assertEqual(self.layout(1962, 1504), ("a4", False, True))

    def test_smallest_page_where_the_text_stays_readable(self):
        self.assertEqual(self.layout(3054, 1334), ("a4", True, False))
        self.assertEqual(self.layout(1612, 3044), ("a3", False, False))
        self.assertEqual(self.layout(3454, 1228), ("a3", True, False))
        self.assertEqual(self.layout(3340, 4100), ("a2", False, False))
        self.assertEqual(self.layout(4732, 3424), ("a2", True, False))

    def test_too_large_for_every_page_uses_the_best_a2(self):
        self.assertEqual(self.layout(6648, 2556), ("a2", True, False))
        self.assertEqual(self.layout(2556, 8000), ("a2", False, False))

    def test_width_keeps_the_smallest_letter_readable(self):
        # The smallest letter is 22 pixels tall in the PNG and must print at 5.5 pt or more.
        for width, height in [(1424, 902), (3054, 1334), (2838, 6182), (4732, 3424)]:
            with self.subTest(width=width, height=height):
                self.assertGreaterEqual(choose_layout(width, height).width * 22 / width, 5.5)

    def test_small_diagram_is_not_blown_up(self):
        self.assertLess(choose_layout(200, 100).width, 100)


def letter_points(layout, width_px):
    # The smallest letter is 22 pixels tall in the PNG.
    return layout.width * 22 / width_px


class SectionPageTest(unittest.TestCase):
    """A diagram with its own page shares it with the text of its section."""

    A2_PORTRAIT_WIDTH = 396 * 72 / 25.4  # without margins
    A4_COLUMN = 174 * 72 / 25.4

    def test_text_can_push_the_diagram_to_a_larger_page(self):
        layout = choose_layout(3054, 1334, text_pt=130)
        self.assertEqual((layout.paper, layout.flipped, layout.column), ("a3", True, 0))
        self.assertGreaterEqual(letter_points(layout, 3054), 5.5)

    def test_text_and_diagram_fit_the_page_height(self):
        layout = choose_layout(1612, 3044, text_pt=200)
        a3_portrait_height = (420 - 36 - 12) * 72 / 25.4  # without margins and caption
        self.assertEqual((layout.paper, layout.flipped), ("a3", False))
        self.assertLessEqual(layout.height + 200, a3_portrait_height + 0.01)

    def test_diagram_with_no_room_above_gets_the_text_beside(self):
        layout = choose_layout(2838, 6182, text_pt=220)
        self.assertEqual((layout.paper, layout.flipped), ("a2", False))
        self.assertGreaterEqual(letter_points(layout, 2838), 5.5)
        self.assertTrue(250 < layout.column <= self.A4_COLUMN)
        self.assertLessEqual(layout.column + layout.width, self.A2_PORTRAIT_WIDTH)

    def test_diagram_too_large_for_any_page_keeps_the_text_above(self):
        layout = choose_layout(6648, 2556, text_pt=150)
        self.assertEqual((layout.paper, layout.flipped, layout.column), ("a2", True, 0))

    def test_inline_diagram_ignores_the_text(self):
        self.assertEqual(choose_layout(1424, 902, text_pt=900), choose_layout(1424, 902))

    def test_text_that_fills_every_page_is_rejected(self):
        with self.assertRaisesRegex(BuildError, "does not fit"):
            choose_layout(3054, 1334, text_pt=5000)


class TextHeightTest(unittest.TestCase):
    def test_longer_text_is_taller(self):
        self.assertGreater(text_height("word " * 100), text_height("word " * 20))

    def test_is_never_lower_than_the_real_lines(self):
        # An A4 column holds about 105 characters a line, and a line takes about 14 points.
        self.assertGreaterEqual(text_height("x" * 1050), 10 * 14)

    def test_counts_each_list_item_as_its_own_lines(self):
        self.assertGreater(text_height("- one\n- two\n- three"), text_height("one two three"))

    def test_ignores_images_and_link_targets(self):
        self.assertEqual(text_height("![" + "a" * 500 + "](a.png)"), 0)
        self.assertEqual(text_height("[guide](" + "a/" * 200 + ")"), text_height("guide"))


class PlanTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.folder = Path(folder.name)
        (self.folder / "wide.png").write_bytes(png_bytes(3054, 1334))
        (self.folder / "small.png").write_bytes(png_bytes(640, 480))

    def plan(self, markdown):
        return plan_diagrams(self.folder, markdown)

    def test_the_section_text_counts_for_the_page_size(self):
        alone = choose_layout(3054, 1334).paper
        shared = self.plan("### Catalog\n\n![d](wide.png)\n\n" + "word " * 120)["wide.png"].paper
        self.assertEqual((alone, shared), ("a4", "a3"))

    def test_chapter_introduction_joins_its_first_section(self):
        layouts = self.plan("## Flows\n\nIntroduction.\n\n### Access\n\n![d](wide.png)\n")
        self.assertTrue(layouts["wide.png"].with_intro)

    def test_chapter_with_a_diagram_of_its_own_is_not_joined(self):
        layouts = self.plan("## Model\n\n![d](small.png)\n\n### Access\n\n![d](wide.png)\n")
        self.assertFalse(layouts["wide.png"].with_intro)

    def test_full_page_diagram_cannot_share_its_section_with_another_image(self):
        with self.assertRaisesRegex(BuildError, "only one image"):
            self.plan("### A\n\n![d](wide.png)\n\n![d](small.png)\n")


class DocumentTest(unittest.TestCase):
    def test_reads_the_newest_record_date(self):
        self.assertEqual(latest_record_date(DOCUMENT), datetime.date(2026, 12, 30))

    def test_document_without_dates_is_rejected(self):
        with self.assertRaisesRegex(BuildError, "date"):
            latest_record_date("# Title\n")

    def test_reads_the_status_of_the_document(self):
        self.assertEqual(document_status(DOCUMENT), "Draft for review")

    def test_lists_image_links(self):
        self.assertEqual(image_links(DOCUMENT + "[not an image](x.md)"), ["diagrams/a.png"])

    def test_reads_the_size_of_a_png(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "a.png"
            path.write_bytes(png_bytes(640, 480))
            self.assertEqual(png_size(path), (640, 480))
            path.write_bytes(b"not a png")
            with self.assertRaisesRegex(BuildError, "a.png"):
                png_size(path)


class FakeDocker:
    """Stands in for the docker program: answers each command and writes the PDF."""

    def __init__(self, running=True, converts=True, installed=True):
        self.running, self.converts, self.installed = running, converts, installed
        self.commands = []

    def __call__(self, command, **_):
        if not self.installed:
            raise FileNotFoundError(command[0])
        self.commands.append(command)
        if command[1] == "info":
            return subprocess.CompletedProcess(command, 0 if self.running else 1)
        mount = next(part for part in command if part.endswith("target=/out"))
        staging = Path(mount.split("source=")[1].split(",")[0])
        # A failed conversion may leave a partial file behind.
        (staging / "ADR.pdf").write_bytes(b"new pdf" if self.converts else b"half")
        return subprocess.CompletedProcess(command, 0 if self.converts else 1)


class BuildTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        self.folder = self.root / "docs" / "architecture"
        (self.folder / "diagrams").mkdir(parents=True)
        (self.folder / "diagrams" / "a.png").write_bytes(png_bytes(640, 480))
        (self.folder / "ADR.md").write_text(DOCUMENT, encoding="utf-8")
        self.pdf = self.folder / "ADR.pdf"
        self.pdf.write_bytes(b"old pdf")

    def assert_fails_and_keeps_the_old_pdf(self, message, docker):
        with self.assertRaisesRegex(BuildError, message):
            build(self.root, run=docker)
        self.assertEqual(self.pdf.read_bytes(), b"old pdf")
        self.assertEqual(sorted(p.name for p in self.folder.iterdir()), ["ADR.md", "ADR.pdf", "diagrams"])

    def test_success_replaces_the_pdf(self):
        docker = FakeDocker()
        self.assertEqual(build(self.root, run=docker), self.pdf)
        self.assertEqual(self.pdf.read_bytes(), b"new pdf")

    def test_conversion_is_isolated(self):
        docker = FakeDocker()
        build(self.root, run=docker)
        command = docker.commands[-1]
        self.assertIn(IMAGE, command)
        self.assertEqual(command[command.index("--network") + 1], "none")
        self.assertIn(f"type=bind,source={self.root},target=/repo,readonly", command)

    def test_failed_conversion_keeps_the_old_pdf(self):
        self.assert_fails_and_keeps_the_old_pdf("conversion failed", FakeDocker(converts=False))

    def test_docker_not_running(self):
        self.assert_fails_and_keeps_the_old_pdf("Docker is not running", FakeDocker(running=False))

    def test_docker_not_installed(self):
        self.assert_fails_and_keeps_the_old_pdf("not installed", FakeDocker(installed=False))

    def test_missing_document(self):
        (self.folder / "ADR.md").unlink()
        with self.assertRaisesRegex(BuildError, "ADR.md"):
            build(self.root, run=FakeDocker())

    def test_missing_image_starts_no_conversion(self):
        (self.folder / "diagrams" / "a.png").unlink()
        docker = FakeDocker()
        self.assert_fails_and_keeps_the_old_pdf("diagrams/a.png", docker)
        self.assertEqual(docker.commands, [])


if __name__ == "__main__":
    unittest.main()
