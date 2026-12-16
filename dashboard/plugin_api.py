"""Read Codex limits through Hermes. Never forward the raw provider snapshot."""

import math
from datetime import datetime

from agent.account_usage import fetch_account_usage
from fastapi import APIRouter, HTTPException, Response

router = APIRouter()
WINDOW_KEYS = {"session": "5h", "5h": "5h", "weekly": "7d", "7d": "7d"}
NO_STORE = {"Cache-Control": "no-store"}


def _milliseconds(value):
    if not isinstance(value, datetime) or value.utcoffset() is None:
        return None
    return int(value.timestamp() * 1000)


def _account_windows(items):
    # A missing or malformed window must not hide the other allowance.
    windows = {}
    for item in items:
        key = WINDOW_KEYS.get(str(item.label).strip().lower())
        if not key or getattr(item, "scope", "account") != "account":
            continue
        used = item.used_percent
        if isinstance(used, bool) or not isinstance(used, (float, int)):
            continue
        if 0 <= used <= 100 and math.isfinite(used):
            windows[key] = {"used": used, "reset": _milliseconds(item.reset_at)}
    return windows


@router.get("/usage")
def usage(response: Response):
    response.headers.update(NO_STORE)
    try:
        snapshot = fetch_account_usage("openai-codex")
    except Exception:
        # SDK errors can include account details. Do not echo them to the UI.
        raise HTTPException(503, "Codex quota unavailable", headers=NO_STORE) from None
    if not snapshot or snapshot.unavailable_reason:
        raise HTTPException(503, "Codex quota unavailable", headers=NO_STORE)

    windows = _account_windows(snapshot.windows)
    at = _milliseconds(snapshot.fetched_at)
    if not windows or at is None:
        raise HTTPException(503, "Codex quota unavailable", headers=NO_STORE)
    plan = snapshot.plan if isinstance(snapshot.plan, str) else ""
    return {"plan": plan, "at": at, "windows": windows}
