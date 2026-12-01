"""Refuse to commit a partial or empty refresh. Run from services/api."""

import io
import json
import sys

from app import league_leaders
from app.routers import standings

ok = True

name = standings.standings_cache(standings.SEASON)
blob = json.load(io.open(f"data_cache/{name}", encoding="utf-8"))
teams = len(blob.get("East", [])) + len(blob.get("West", []))
if teams != 30:
    print(f"::error::{name} has {teams} teams, expected 30 -- refusing to commit")
    ok = False
elif blob.get("season") != standings.SEASON:
    print(f"::error::payload season {blob.get('season')} != {standings.SEASON}")
    ok = False
else:
    print(f"{name}: 30 teams, through {standings._games_played(blob)} games.")

try:
    leaders = json.load(io.open(f"data_cache/{league_leaders.LEADERS_CACHE}", encoding="utf-8"))
    cats = leaders.get("categories") or []
    if len(cats) != len(league_leaders.CATEGORIES):
        print(f"::error::league leaders has {len(cats)} categories, "
              f"expected {len(league_leaders.CATEGORIES)}")
        ok = False
    else:
        print(f"{league_leaders.LEADERS_CACHE}: {leaders.get('season')}, "
              f"through {leaders.get('team_games')} team games.")
except FileNotFoundError:
    print(f"::error::{league_leaders.LEADERS_CACHE} was not written")
    ok = False

sys.exit(0 if ok else 1)
