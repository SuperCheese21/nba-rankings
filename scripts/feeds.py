"""Read the seven NBA.com tables used in the season rankings."""
import time

from nba_api.stats.endpoints import (
    leaguedashteamstats, leaguedashplayerstats, leaguedashptstats, leaguedashptdefend, leaguehustlestatsplayer
)


def fetch(year):
    season = f"{year - 1}-{year % 100:02d}"
    stats = leaguedashplayerstats.LeagueDashPlayerStats
    requests = {
        "teams": (leaguedashteamstats.LeagueDashTeamStats, dict(per_mode_detailed="Totals")),
        "base": (stats, dict(per_mode_detailed="Totals")),
        "rate": (stats, dict(per_mode_detailed="Per100Possessions")),
        "advanced": (stats, dict(measure_type_detailed_defense="Advanced")),
        "defense": (stats, dict(per_mode_detailed="Totals", measure_type_detailed_defense="Defense")),
        "passing": (leaguedashptstats.LeagueDashPtStats, dict(per_mode_simple="Totals", pt_measure_type="Passing", player_or_team="Player")),
        "hustle": (leaguehustlestatsplayer.LeagueHustleStatsPlayer, dict(per_mode_time="Totals")),
        "dashboard": (leaguedashptdefend.LeagueDashPtDefend, dict(per_mode_simple="Totals", defense_category="Overall")),
    }
    results = {}
    for table, (endpoint, options) in requests.items():
        for attempt in range(3):
            time.sleep(2 + 4 * attempt)
            try:
                data = endpoint(season=season, timeout=30, **options).get_normalized_dict()
                rows = next(iter(data.values()))
                if not rows:
                    raise ValueError(f"Empty {table}")
                results[table] = {int(r["TEAM_ID"] if table == "teams" else r.get("PLAYER_ID") or r["CLOSE_DEF_PERSON_ID"]): r for r in rows}
                print(season, table, len(rows), flush=True)
                break
            except Exception as error:
                print(table, type(error).__name__, flush=True)
                if attempt == 2:
                    raise
    return results
