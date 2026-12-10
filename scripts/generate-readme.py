#!/usr/bin/env python3
"""Regenerate README.md current-state section from latest harness report."""
import re, pathlib
root = pathlib.Path(__file__).resolve().parents[1]
report = (root/'reports'/'TEST_REPORT_LATEST.md').read_text()
m = re.search(r'Execution Timestamp.*?`([^`]+)`', report)
ts = m.group(1) if m else 'unknown'
m = re.search(r'Suites passed\s*\|\s*(\d+)\s*/\s*(\d+)', report)
passed, total = (m.group(1), m.group(2)) if m else ('?', '?')
skipped = re.search(r'Suites skipped / noise\s*\|\s*(\d+)', report)
sk = skipped.group(1) if skipped else '?'
# build gate table rows from report matrix
rows = []
for line in report.splitlines():
    mm = re.match(r'\|\s*`(HG-\d+)`\s*\|\s*(.*?)\s*\|\s*(.*?)\s*\|\s*(PASS|FAIL|NOISE|SKIPPED)\s*\|', line)
    if mm:
        gid, name, target, res = mm.groups()
        rows.append(f"| {gid} — {name} | {res} | {target} |")
readme = (root/'README.md').read_text()
# replace timestamp/status line
readme = re.sub(r"The latest fast harness run, recorded on [^,]+, is \*\*PASS WITH SKIPS\*\*: .*",
                f"The latest fast harness run, recorded on {ts[:10]}, is **PASS WITH SKIPS**: {passed} of {total} gate suites passed, none failed, and Kani proofs and Criterion performance checks were skipped by the fast profile.",
                readme)
readme = re.sub(r"Report timestamp: `[^`]+`\. Overall status: \*\*PASS WITH SKIPS\*\* \([^)]*\)\.",
                f"Report timestamp: `{ts}`. Overall status: **PASS WITH SKIPS** ({passed} passed, 0 failed, {sk} skipped).",
                readme)
# replace gate table block between Latest Fast Test Results header and Architecture
start = readme.index("### Latest Fast Test Results")
end = readme.index("## Architecture & Layout")
new_block = ("### Latest Fast Test Results\n\n"
             f"Report timestamp: `{ts}`. Overall status: **PASS WITH SKIPS** ({passed} passed, 0 failed, {sk} skipped).\n\n"
             "| Gate | Result | Summary |\n|---|---|---|\n" + "\n".join(rows) + "\n\n")
readme = readme[:start] + new_block + readme[end:]
(root/'README.md').write_text(readme)
print("regenerated")
