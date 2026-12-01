"""Fail fast if this machine can't reach stats.nba.com.

Used by .github/workflows/refresh-data.yml before any real work, so a blocked
network shows up as one clear red step instead of a job that quietly commits
nothing. Run from services/api.
"""

import sys

from nba_api.stats.endpoints import leaguestandingsv3

from app.config import settings

try:
    df = leaguestandingsv3.LeagueStandingsV3(
        season=settings.current_season, timeout=45
    ).get_data_frames()[0]
except Exception as exc:
    print(f"::error::stats.nba.com is NOT reachable from this runner: "
          f"{type(exc).__name__}: {exc}")
    print("The NBA blocks datacenter IPs. This job is meant to run on the self-hosted")
    print("runner at home -- check that the machine is on and the runner is online.")
    sys.exit(1)
print(f"Reachable. {len(df)} teams returned for {settings.current_season}.")
