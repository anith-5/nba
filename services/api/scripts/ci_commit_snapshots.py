"""Commit and push data_cache if anything changed. Run from the repo root.

Python rather than shell so the same step works on a Windows, macOS or Linux
runner. `git status --porcelain` (not `git diff`) so a brand-new file -- e.g.
standings_2027-28.json after a season rollover -- is picked up too.
"""

import subprocess
import sys
from datetime import datetime, timezone

PATH = "services/api/data_cache"


def git(*args, capture=False):
    result = subprocess.run(["git", *args], check=True, text=True,
                            capture_output=capture)
    return result.stdout if capture else None


if not git("status", "--porcelain", "--", PATH, capture=True).strip():
    print("Snapshots unchanged -- nothing to commit.")
    sys.exit(0)

git("config", "user.name", "github-actions[bot]")
git("config", "user.email", "41898282+github-actions[bot]@users.noreply.github.com")
git("add", PATH)
git("commit", "-m", f"Refresh NBA snapshots {datetime.now(timezone.utc):%Y-%m-%d}")
git("push")
print("Pushed refreshed snapshots.")
