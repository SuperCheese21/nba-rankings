"""Check every quarter hour. Only pull the full stat tables when due."""
from datetime import datetime, timedelta
import requests
from zoneinfo import ZoneInfo


def active(now):
    day = (now.astimezone(ZoneInfo("America/New_York")) - timedelta(hours=5)).date()
    url = "https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard"
    response = requests.get(url, params={"dates": day.strftime("%Y%m%d")}, timeout=15)
    response.raise_for_status()
    events = response.json()["events"]
    for event in events:
        state = event["status"]["type"]["state"]
        tip = datetime.fromisoformat(event["date"].replace("Z", "+00:00"))
        if state == "in" or (state == "pre" and tip <= now < tip + timedelta(hours=4)):
            return True
    return False
