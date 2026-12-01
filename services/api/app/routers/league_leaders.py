"""League leaders endpoint."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException

from app import league_leaders
from app.security import internal_error

router = APIRouter(prefix="/leaders", tags=["leaders"])


@router.get("")
def get_league_leaders():
    """Top 10 per category, per game and totals, with the qualifying minimums.

    No parameters: the season is resolved server-side (current if it has
    started, otherwise the one just finished), same as power rankings.
    """
    try:
        return league_leaders.get_leaders()
    except league_leaders.LeadersNotReady:
        raise HTTPException(
            status_code=503,
            detail="League leaders haven't been generated yet. Check back after the next data refresh.",
        )
    except Exception as exc:
        raise internal_error(exc, "League leaders")
