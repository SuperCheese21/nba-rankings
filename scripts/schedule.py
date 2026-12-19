"""Check every quarter hour. Only pull the full stat tables when due."""
from datetime import datetime, timedelta, timezone
import json
from urllib.request import urlopen
from zoneinfo import ZoneInfo


def active(now):
    day = (now.astimezone(ZoneInfo("America/New_York")) - timedelta(hours=5)).date()
    url = "https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard"
    with urlopen(f"{url}?dates={day:%Y%m%d}", timeout=15) as response:
        events = json.load(response)["events"]
    for event in events:
        state = event["status"]["type"]["state"]
        tip = datetime.fromisoformat(event["date"].replace("Z", "+00:00"))
        if state == "in" or (state == "pre" and tip <= now < tip + timedelta(hours=4)):
            return True
    return False


if __name__ == "__main__":
    now = datetime.now(timezone.utc)
    with open("site/data/current.json") as f:
        last = datetime.fromisoformat(json.load(f)["updated"])
    try:
        live = active(now)
    except Exception as error:
        print(f"Scoreboard unavailable, refreshing as a precaution: {error}")
        live = True
    print(f"Live: {live}, last update {last}")
    raise SystemExit(0 if live or now - last >= timedelta(minutes=115) else 1)
