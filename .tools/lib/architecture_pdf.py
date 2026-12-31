"""Converts docs/architecture/ADR.md into ADR.pdf with pandoc and Typst inside Docker."""

import datetime
import json
import math
import os
import re
import shutil
import struct
import subprocess
import tempfile
from dataclasses import asdict, dataclass, replace
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
IMAGE = "pandoc/typst:3.14.0.0"

# Diagrams are rendered at scale 2 and their smallest letter is about 11 px before scaling.
SMALLEST_LETTER_PX = 22
SMALLEST_READABLE_PT = 5.5
MIN_SCALE = SMALLEST_READABLE_PT / SMALLEST_LETTER_PX  # points on paper per PNG pixel
# Larger scales only waste paper.
MAX_INLINE_SCALE = 0.32
MAX_PAGE_SCALE = 0.4

PAPERS_MM = {"a4": (210, 297), "a3": (297, 420), "a2": (420, 594)}
BODY_MARGIN_X_MM = 18
FIGURE_MARGIN_X_MM = 12
FIGURE_MARGIN_Y_MM = 18
CAPTION_MM = 12
TEXT_COLUMN_MM = PAPERS_MM["a4"][0] - 2 * BODY_MARGIN_X_MM
# Largest diagram that can share an A4 page with text.
INLINE_BOX_MM = (TEXT_COLUMN_MM, 230)

# Space the text of a section takes above its diagram, in points. Deliberately generous: an A4 column
# holds about 105 characters a line, and a line takes about 14 points.
CHARS_PER_LINE = 90
LINE_PT = 15
PARAGRAPH_GAP_PT = 13
HEADING_PT = 48
# When the text goes beside the diagram instead.
MIN_COLUMN_MM = 90
COLUMN_GAP_PT = 18


class BuildError(Exception):
    pass


@dataclass(frozen=True)
class DiagramLayout:
    paper: str
    flipped: bool  # landscape
    inline: bool  # flows with the text instead of taking its own page
    width: float  # points
    height: float  # points
    column: float = 0  # width of the text column beside the diagram; 0 when the text goes above
    with_intro: bool = False  # the page also opens its chapter

def _points(millimetres: float) -> float:
    return millimetres * 72 / 25.4


def _fit(width_px: int, height_px: int, box_mm: tuple[float, float]) -> float:
    return min(_points(box_mm[0]) / width_px, _points(box_mm[1]) / height_px)


def _pages():
    """Every page from the smallest, with the room it leaves for text, diagram and caption, in points."""
    for paper, (short, long) in PAPERS_MM.items():
        for flipped in (False, True):
            width, height = (long, short) if flipped else (short, long)
            room = (width - 2 * FIGURE_MARGIN_X_MM, height - 2 * FIGURE_MARGIN_Y_MM - CAPTION_MM)
            yield paper, flipped, _points(room[0]), _points(room[1])


def _text_above(width_px: int, height_px: int, text_pt: float):
    for paper, flipped, width, height in _pages():
        yield paper, flipped, min(width / width_px, (height - text_pt) / height_px), 0


def _text_beside(width_px: int, height_px: int, text_pt: float):
    for paper, flipped, width, height in _pages():
        narrowest = _points(MIN_COLUMN_MM)
        scale = min((width - narrowest - COLUMN_GAP_PT) / width_px, height / height_px)
        column = min(width - scale * width_px - COLUMN_GAP_PT, _points(TEXT_COLUMN_MM))
        # A narrower column makes the same text taller.
        if text_pt * _points(TEXT_COLUMN_MM) / column <= height:
            yield paper, flipped, scale, column


def _smallest_readable(candidates) -> tuple | None:
    """The first paper with a readable orientation, choosing the orientation with the larger diagram."""
    readable = [candidate for candidate in candidates if candidate[2] >= MIN_SCALE]
    if not readable:
        return None
    return max((c for c in readable if c[0] == readable[0][0]), key=lambda c: c[2])


def choose_layout(width_px: int, height_px: int, text_pt: float = 0) -> DiagramLayout:
    """Picks the smallest page on which the smallest letter of the diagram stays readable.

    A diagram that needs its own page shares it with `text_pt` points of text, above it or, when there
    is no room left for that, beside it.
    """
    inline_scale = _fit(width_px, height_px, INLINE_BOX_MM)
    if inline_scale >= MIN_SCALE:
        scale = min(inline_scale, MAX_INLINE_SCALE)
        return DiagramLayout("a4", False, True, width_px * scale, height_px * scale)
    above = list(_text_above(width_px, height_px, text_pt))
    found = _smallest_readable(above) or _smallest_readable(_text_beside(width_px, height_px, text_pt))
    # When no page is large enough, use A2 in its best orientation.
    paper, flipped, scale, column = found or max((c for c in above if c[0] == "a2"), key=lambda c: c[2])
    if scale <= 0:
        raise BuildError("The text of a section does not fit on one page with its diagram.")
    scale = min(scale, MAX_PAGE_SCALE)
    return DiagramLayout(paper, flipped, False, width_px * scale, height_px * scale, column)


def png_size(path: Path) -> tuple[int, int]:
    with path.open("rb") as file:
        header = file.read(24)
    if len(header) < 24 or not header.startswith(b"\x89PNG\r\n\x1a\n"):
        raise BuildError(f"{path} is not a PNG image.")
    return struct.unpack(">II", header[16:24])


def image_links(markdown: str) -> list[str]:
    return re.findall(r"!\[[^\]]*\]\(\s*([^)\s]+)[^)]*\)", markdown)


def latest_record_date(markdown: str) -> datetime.date:
    """The date of the newest record, so that building twice gives the same file."""
    dates = re.findall(r"^\*\*Status:\*\*.*?(\d{4}-\d{2}-\d{2})", markdown, re.MULTILINE)
    if not dates:
        raise BuildError("ADR.md has no dated record ('**Status:** ..., YYYY-MM-DD').")
    return datetime.date.fromisoformat(max(dates))


def document_status(markdown: str) -> str:
    status = re.search(r"^\*\*Status:\*\* ([^.,\n]+)", markdown, re.MULTILINE)
    if not status:
        raise BuildError("ADR.md has no '**Status:**' line.")
    return status.group(1).strip()


def text_height(markdown: str) -> float:
    """A generous estimate of the height of this Markdown in an A4 text column, without its images."""
    text = re.sub(r"!\[[^\]]*\]\([^)]*\)", "", markdown)
    text = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", text)
    height = 0
    # Paragraphs, list items, table rows and headings each start on a new line.
    for block in re.split(r"\n\s*\n|\n(?=\s*(?:[-*|#]|\d+\.) )", text):
        block = " ".join(block.split())
        if block.startswith("#"):
            height += HEADING_PT
        elif block:
            height += math.ceil(len(block) / CHARS_PER_LINE) * LINE_PT + PARAGRAPH_GAP_PT
    return height


def plan_diagrams(folder: Path, markdown: str) -> dict[str, DiagramLayout]:
    links = image_links(markdown)
    missing = [link for link in links if not (folder / link).is_file()]
    if missing:
        raise BuildError(f"ADR.md links to images that do not exist: {', '.join(missing)}")

    layouts = {}
    previous = ""
    for section in re.split(r"(?m)^(?=#{1,6} )", markdown):
        for link in image_links(section):
            size = png_size(folder / link)
            layout = choose_layout(*size)
            if not layout.inline:
                if len(image_links(section)) > 1:
                    raise BuildError(f"A section with a full-page diagram can hold only one image: {link}")
                # A chapter that only has an introduction would be left almost alone on its page.
                intro = section.startswith("### ") and previous.startswith("## ") and not image_links(previous)
                text_pt = text_height((previous if intro else "") + section)
                layout = replace(choose_layout(*size, text_pt), with_intro=intro)
            layouts[link] = layout
        previous = section
    return layouts


def _check_docker(run) -> None:
    try:
        result = run(["docker", "info"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    except FileNotFoundError:
        raise BuildError("Docker is not installed.") from None
    if result.returncode != 0:
        raise BuildError("Docker is not running. Start Docker Desktop and try again.")


def _docker_command(root: Path, staging: Path, status: str, date: datetime.date) -> list[str]:
    script = (
        "set -eo pipefail; "
        "pandoc ADR.md --from gfm --to typst --shift-heading-level-by=-1 "
        "--lua-filter /repo/.tools/architecture-pdf/document.lua "
        "--template /repo/.tools/architecture-pdf/template.typ "
        f"-V body-margin-x={BODY_MARGIN_X_MM}mm -V figure-margin-x={FIGURE_MARGIN_X_MM}mm "
        f"-V figure-margin-y={FIGURE_MARGIN_Y_MM}mm -V text-width={TEXT_COLUMN_MM}mm "
        f"-V column-gap={COLUMN_GAP_PT}pt -V caption-room={CAPTION_MM}mm "
        '-V status="$1" -V year="$2" -V month="$3" -V day="$4" '
        "| typst compile --root . - /out/ADR.pdf"
    )
    return [
        "docker", "run", "--rm", "--network", "none",
        "--mount", f"type=bind,source={root},target=/repo,readonly",
        "--mount", f"type=bind,source={staging},target=/out",
        "--workdir", "/repo/docs/architecture",
        "--env", "DIAGRAM_LAYOUTS=/out/layouts.json",
        "--entrypoint", "sh", IMAGE,
        "-c", script, "sh", status, str(date.year), str(date.month), str(date.day),
    ]  # fmt: skip


def _replace(source: Path, target: Path) -> None:
    # Copy next to the target first, so the final rename is atomic.
    partial = target.with_name(target.name + ".tmp")
    try:
        shutil.copyfile(source, partial)
        os.replace(partial, target)
    except OSError as error:
        raise BuildError(f"Could not write {target}. Is it open in another program? ({error})") from None
    finally:
        partial.unlink(missing_ok=True)


def build(root: Path = ROOT, run=subprocess.run) -> Path:
    folder = root / "docs" / "architecture"
    source = folder / "ADR.md"
    if not source.is_file():
        raise BuildError(f"{source} does not exist.")
    markdown = source.read_text(encoding="utf-8")
    layouts = plan_diagrams(folder, markdown)
    status, date = document_status(markdown), latest_record_date(markdown)
    _check_docker(run)

    target = folder / "ADR.pdf"
    with tempfile.TemporaryDirectory() as temporary:
        staging = Path(temporary)
        plan = {link: asdict(layout) for link, layout in layouts.items()}
        (staging / "layouts.json").write_text(json.dumps(plan), encoding="utf-8")
        if run(_docker_command(root, staging, status, date)).returncode != 0:
            raise BuildError("The conversion failed (see the messages above). ADR.pdf was not changed.")
        _replace(staging / "ADR.pdf", target)
    return target
