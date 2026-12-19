"""Publish only the validated public statistics JSON, never local credentials."""
import base64
from datetime import datetime, timedelta, timezone
import json
import subprocess
import sys
from schedule import active
from refresh import build
from feeds import fetch

ENDPOINT = "repos/SuperCheese21/nba-rankings/contents/current.json"


def github(*args, body=None):
    output = subprocess.run(["gh", "api", *args], input=body, text=True,
                            capture_output=True, timeout=60)
    if output.returncode:
        raise RuntimeError(output.stderr[:400])
    return json.loads(output.stdout)


def main():
    now = datetime.now(timezone.utc)
    print(now.isoformat(), flush=True)
    previous = github(ENDPOINT + "?ref=snapshots")
    data = json.loads(base64.b64decode(previous["content"]))
    try:
        live = active(now)
    except Exception as error:
        print("Scoreboard unavailable:", type(error).__name__)
        live = True
    age = now - datetime.fromisoformat(data["updated"])
    if ("--force" not in sys.argv and not live and not data.get("live")
            and age < timedelta(minutes=115) and data.get("pace") == 500):
        print("No active games. Latest snapshot:", data["updated"])
        return
    year = now.year + (now.month >= 10)
    result = build(fetch(year), year)
    result["live"] = live
    if data["year"] == year and (
        len(result["players"]) < .85 * len(data["players"])
        or max(p["gp"] for p in result["players"]) < max(p["gp"] for p in data["players"])
    ):
        raise ValueError("Refusing a partial or regressed snapshot")
    content = json.dumps(result, ensure_ascii=False, allow_nan=False, separators=(",", ":")) + "\n"
    body = dict(message="Refresh regular-season rankings", branch="snapshots",
                sha=previous["sha"], content=base64.b64encode(content.encode()).decode())
    response = github("--method", "PUT", ENDPOINT, "--input", "-", body=json.dumps(body))
    print("Published", len(result["players"]), "players", response["commit"]["sha"])


if __name__ == "__main__":
    main()
