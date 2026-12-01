"""League leaders: the top 10 in each stat, per game and in totals.

WHERE THE NUMBERS COME FROM
---------------------------
Two league-wide stats.nba.com calls, both already used elsewhere in this app:

  LeagueDashPlayerStats (Totals)  every player's season totals
  LeagueDashTeamStats   (Totals)  each team's games played, for the qualifiers

Per-game values are derived as total / games, which is how the NBA computes
them. One player call instead of two (PerGame + Totals) keeps the two views
from ever disagreeing about who has played how much.

Like every other snapshot here, this runs in precompute.py and is served
cache-first, because stats.nba.com does not answer from the cloud host.

QUALIFYING MINIMUMS
-------------------
The NBA's own rules (nba.com/stats/help/statminimums), for an 82-game season:

  per-game categories   70% of the team's games (58 of 82)
  FG%                   300 field goals made
  3P%                   82 three-pointers made
  FT%                   125 free throws made

Mid-season the NBA publishes a game-by-game schedule of those minimums.
ceil(70% of team games) and ceil(full-season makes * team games / 82)
reproduce it (e.g. team game 30 -> 21 games, team game 40 -> 147 FGM), so
that is what is used here, measured against each player's own team.

Totals have no minimum: a counting-stat leader is a leader however few games
it took. The NBA's end-of-season exception (a player who would still lead
after being charged with the missing games) is not applied -- it only matters
on the final day and would add a rule nobody can see.
"""

from __future__ import annotations

import logging
import math
from datetime import datetime, timezone

from nba_api.stats.endpoints import leaguedashplayerstats, leaguedashteamstats

from app import data_cache
from app.utils.season import (
    get_current_nba_season,
    get_current_nba_season_start_year,
    season_string_for_start_year,
)

logger = logging.getLogger(__name__)

LEADERS_CACHE = "league_leaders.json"
TOP_N = 10

FULL_SEASON_GAMES = 82
MIN_GAMES_SHARE = 0.70
MIN_FGM = 300
MIN_FG3M = 82
MIN_FTM = 125

# key, label, short label, kind, source column(s).
# `count` categories have a per-game and a totals view; `pct` categories are a
# rate, so the per-game/totals toggle does not change them.
CATEGORIES = [
    {"key": "pts", "label": "Points", "short": "PTS", "kind": "count", "col": "PTS"},
    {"key": "reb", "label": "Rebounds", "short": "REB", "kind": "count", "col": "REB"},
    {"key": "ast", "label": "Assists", "short": "AST", "kind": "count", "col": "AST"},
    {"key": "stl", "label": "Steals", "short": "STL", "kind": "count", "col": "STL"},
    {"key": "blk", "label": "Blocks", "short": "BLK", "kind": "count", "col": "BLK"},
    {"key": "fg3m", "label": "3-Pointers Made", "short": "3PM", "kind": "count", "col": "FG3M"},
    {"key": "fg_pct", "label": "Field Goal %", "short": "FG%", "kind": "pct",
     "made": "FGM", "att": "FGA", "min_made": MIN_FGM},
    {"key": "fg3_pct", "label": "3-Point %", "short": "3P%", "kind": "pct",
     "made": "FG3M", "att": "FG3A", "min_made": MIN_FG3M},
    {"key": "ft_pct", "label": "Free Throw %", "short": "FT%", "kind": "pct",
     "made": "FTM", "att": "FTA", "min_made": MIN_FTM},
]


def _num(value, default=0.0) -> float:
    try:
        out = float(value)
    except (TypeError, ValueError):
        return default
    return default if math.isnan(out) else out


def min_games(team_games: int) -> int:
    return math.ceil(MIN_GAMES_SHARE * team_games - 1e-9)


def min_made(full_season: int, team_games: int) -> int:
    return math.ceil(full_season * team_games / FULL_SEASON_GAMES - 1e-9)


# --------------------------------------------------------------------------
# Live fetches
# --------------------------------------------------------------------------
def _fetch_player_totals(season: str):
    return leaguedashplayerstats.LeagueDashPlayerStats(
        season=season, per_mode_detailed="Totals", timeout=90,
    ).get_data_frames()[0]


def _fetch_team_games(season: str) -> dict[int, int]:
    df = leaguedashteamstats.LeagueDashTeamStats(
        season=season, per_mode_detailed="Totals", timeout=90,
    ).get_data_frames()[0]
    return {int(r["TEAM_ID"]): int(_num(r["GP"])) for _, r in df.iterrows()}


# --------------------------------------------------------------------------
# Pure transform (tested without the network)
# --------------------------------------------------------------------------
def _ranked(rows: list[dict], value_key: str) -> list[dict]:
    """Top N by value, highest first. Ties share a rank (1, 2, 2, 4)."""
    rows = sorted(rows, key=lambda r: (-r[value_key], r["name"]))[:TOP_N]
    out, prev, rank = [], None, 0
    for i, r in enumerate(rows, start=1):
        if r[value_key] != prev:
            rank, prev = i, r[value_key]
        out.append({**r, "rank": rank})
    return out


def build_leaders(players_df, team_games: dict[int, int], season: str) -> dict | None:
    """Turn a season-totals player table into the leaders payload.

    Returns None when the season has no games yet, so the caller can fall back
    to the one just finished instead of publishing ten empty tables.
    """
    if players_df is None or players_df.empty or not team_games or max(team_games.values()) == 0:
        return None

    players = []
    for _, r in players_df.iterrows():
        gp = int(_num(r.get("GP")))
        if gp <= 0:
            continue
        tgp = team_games.get(int(_num(r.get("TEAM_ID"))), 0) or gp
        players.append({"row": r, "gp": gp, "team_gp": tgp})

    if not players:
        return None

    categories = []
    for cat in CATEGORIES:
        base = lambda p: {
            "player_id": int(_num(p["row"].get("PLAYER_ID"))),
            "name": str(p["row"].get("PLAYER_NAME", "")),
            "team": str(p["row"].get("TEAM_ABBREVIATION", "")),
            "gp": p["gp"],
        }
        if cat["kind"] == "count":
            per_game, totals = [], []
            for p in players:
                total = _num(p["row"].get(cat["col"]))
                totals.append({**base(p), "value": total})
                if p["gp"] >= min_games(p["team_gp"]):
                    per_game.append({**base(p), "value": total / p["gp"]})
            per_game = _ranked(per_game, "value")
            for e in per_game:
                e["value"] = round(e["value"], 1)
            totals = _ranked(totals, "value")
            for e in totals:
                e["value"] = int(e["value"])
            categories.append({
                "key": cat["key"], "label": cat["label"], "short": cat["short"],
                "kind": "count", "per_game": per_game, "totals": totals,
            })
        else:
            rows = []
            for p in players:
                made = int(_num(p["row"].get(cat["made"])))
                att = int(_num(p["row"].get(cat["att"])))
                if att <= 0 or made < min_made(cat["min_made"], p["team_gp"]):
                    continue
                rows.append({**base(p), "value": made / att, "made": made, "att": att})
            rows = _ranked(rows, "value")
            for e in rows:
                e["value"] = round(e["value"] * 100, 1)
            categories.append({
                "key": cat["key"], "label": cat["label"], "short": cat["short"],
                "kind": "pct", "leaders": rows,
            })

    # Minimums are per team; show them for the team that has played the most,
    # which is what the NBA's own chart is read against.
    ref_games = max(team_games.values())
    games_counts = set(team_games.values())
    return {
        "season": season,
        "updated_at": datetime.now(timezone.utc).isoformat(timespec="minutes"),
        "team_games": ref_games,
        "complete": len(games_counts) == 1 and ref_games >= 65,
        "qualifiers": {
            "games": min_games(ref_games),
            "games_share": MIN_GAMES_SHARE,
            "fg_pct": min_made(MIN_FGM, ref_games),
            "fg3_pct": min_made(MIN_FG3M, ref_games),
            "ft_pct": min_made(MIN_FTM, ref_games),
            "full_season": {"games": min_games(FULL_SEASON_GAMES), "fg_pct": MIN_FGM,
                            "fg3_pct": MIN_FG3M, "ft_pct": MIN_FTM},
        },
        "categories": categories,
    }


# --------------------------------------------------------------------------
# Entry points
# --------------------------------------------------------------------------
def _build_for_season(season: str) -> dict | None:
    return build_leaders(_fetch_player_totals(season), _fetch_team_games(season), season)


def fetch_leaders_live() -> dict:
    """Current season if it has tipped off, otherwise the one just finished."""
    season = get_current_nba_season()
    data = _build_for_season(season)
    if data is not None:
        data["is_prior_season"] = False
        return data

    prior = season_string_for_start_year(get_current_nba_season_start_year() - 1)
    logger.info("league leaders: %s has no games yet, using %s", season, prior)
    data = _build_for_season(prior)
    if data is None:
        raise RuntimeError(f"no player stats for {season} or {prior}")
    data["is_prior_season"] = True
    return data


class LeadersNotReady(RuntimeError):
    """No snapshot on a host that cannot fetch one live."""


def get_leaders() -> dict:
    # On the cloud host a live fetch is a guaranteed 90-second timeout, so a
    # missing snapshot should say so immediately rather than hang the page.
    if data_cache.IS_CLOUD and not data_cache.exists(LEADERS_CACHE):
        raise LeadersNotReady("league leaders snapshot has not been generated yet")
    return data_cache.cached_or_live(LEADERS_CACHE, fetch_leaders_live, kind="json")
