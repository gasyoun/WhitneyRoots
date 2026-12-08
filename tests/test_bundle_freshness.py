"""Verify that v3_app.js is fresh relative to src/ (replaces manual CLAUDE.md rule)."""

from __future__ import annotations

import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BUNDLE_JS = ROOT / "scripts" / "bundle.js"
V3_APP_JS = ROOT / "v3_app.js"


def _expected_body() -> str:
    bundle_src = BUNDLE_JS.read_text(encoding="utf-8")
    m = re.search(r"const FILES_ORDER = \[(.*?)\];", bundle_src, re.DOTALL)
    assert m, "Could not parse FILES_ORDER from scripts/bundle.js"
    order_body = re.sub(r"//.*", "", m.group(1))
    files = re.findall(r"'([^']+)'", order_body)

    parts: list[str] = []
    for rel in files:
        src_path = ROOT / "src" / rel
        if not src_path.exists():
            continue
        content = src_path.read_text(encoding="utf-8")
        cleaned = re.sub(r"import\s+.*?\s+from\s+['\"].*?['\"];?", "", content)
        cleaned = re.sub(
            r"export\s+default\s+\{[\s\S]*?\};\s*$",
            "",
            cleaned,
            flags=re.MULTILINE,
        )
        cleaned = re.sub(r"export\s+const\s+", "const ", cleaned)
        cleaned = re.sub(r"export\s+function\s+", "function ", cleaned)
        cleaned = re.sub(r"export\s+default\s+", "", cleaned)
        parts.append(f"\n// --- FILE: {rel} ---\n{cleaned}\n")
    return "".join(parts)


def test_v3_app_bundle_is_fresh() -> None:
    """v3_app.js must match `node scripts/bundle.js` output for current src/."""
    assert V3_APP_JS.exists(), "v3_app.js missing; run `node scripts/bundle.js`"
    actual = V3_APP_JS.read_text(encoding="utf-8")
    # Strip the timestamped header comment before comparing.
    _, sep, actual_body = actual.partition("*/\n")
    assert sep, "v3_app.js missing expected header comment"
    expected_body = _expected_body()
    assert actual_body.rstrip("\n") == expected_body.rstrip("\n"), (
        "v3_app.js is stale relative to src/. Run `node scripts/bundle.js`."
    )
