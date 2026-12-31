"""Builds docs/architecture/ADR.pdf from ADR.md: python .tools/build-architecture-pdf.py"""

import sys

from lib.architecture_pdf import BuildError, build

if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    try:
        pdf = build()
    except BuildError as error:
        sys.exit(f"Error: {error}")
    print(f"Created {pdf} ({pdf.stat().st_size / 1_000_000:.1f} MB)")
