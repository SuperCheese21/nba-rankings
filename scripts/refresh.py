import json
from datetime import datetime, timezone
from pathlib import Path
if __package__:
    from .ratings import rate
else:
    from ratings import rate

DATA = Path(__file__).resolve().parents[1] / "site/data"


def qualifies(minutes, team_games):
    return team_games > 0 and minutes * 82 >= 500 * team_games


def build(tables, year):
    team_games = {t['TEAM_ID']: t['GP'] for t in tables['teams'].values()}
    rows = []
    for i, b in tables["base"].items():
        games = team_games[b["TEAM_ID"]]
        if not qualifies(b["MIN"], games):
            continue
        r, a, d, h, f = [tables[k][i] for k in ("rate", "advanced", "defense", "hustle", "dashboard")]
        p = tables["passing"].get(i, {})
        row = dict(id=int(i), name=b["PLAYER_NAME"], team=b["TEAM_ABBREVIATION"],
                   age=int(b["AGE"]), gp=b["GP"], teamGames=games, min=b["MIN"],
                   fg=b["FGM"], fga=b["FGA"], three=b["FG3M"], tpa=b["FG3A"],
                   ft=b["FTM"], fta=b["FTA"], pts=b["PTS"], tov=b["TOV"], ast=b["AST"],
                   fg100=r["FGM"], fga100=r["FGA"], pts100=r["PTS"],
                   orb=b["OREB"], drb=b["DREB"], reb=b["REB"],
                   orbPct=a["OREB_PCT"]*100, drbPct=a["DREB_PCT"]*100, rebPct=a["REB_PCT"]*100,
                   pg=p.get("GP"), pm=p.get("MIN"), passingAst=p.get("AST"),
                   secondary=p.get("SECONDARY_AST"), adj=p.get("AST_ADJ"),
                   dg=d["GP"], dm=round(d["MIN"]), stl=d["STL"], stlPct=d["PCT_STL"]*100,
                   blk=d["BLK"], blkPct=d["PCT_BLK"]*100, dfg=f["D_FGM"], dfga=f["D_FGA"],
                   dfgPct=f["D_FG_PCT"]*100, normal=f["NORMAL_FG_PCT"]*100,
                   diff=f["PCT_PLUSMINUS"]*100, deflections=h["DEFLECTIONS"], contests=h["CONTESTED_SHOTS"])
        rows.append(row)
    if len(rows) < 100 or len({p["team"] for p in rows}) < 30:
        raise ValueError("Incomplete league data")
    original = set(rows[0])
    ranked = rate(rows)
    if len(ranked) < .95 * len(rows):
        raise ValueError("Incomplete passing stats")
    keep = original | {"scoring", "rebounding", "playmaking", "defense", "overall"}
    players = [{k: round(v, 9) if isinstance(v, float) else v for k, v in p.items() if k in keep}
               for p in ranked]
    return dict(year=year, pace=500, players=players,
                updated=datetime.now(timezone.utc).isoformat(timespec="seconds"))


def save(result, filename="current"):
    path = DATA / f"{filename}.json"
    if path.exists():
        old = json.loads(path.read_text())
        if (result["year"] == old["year"] and
                (len(result["players"]) < len(old["players"]) * .85 or
                 max(p["gp"] for p in result["players"]) < max(p["gp"] for p in old["players"]))):
            raise ValueError("Refusing to replace the previous snapshot with regressed data")
    path.write_text(json.dumps(result, ensure_ascii=False, allow_nan=False, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    from feeds import fetch
    today = datetime.now(timezone.utc)
    year = today.year + (today.month >= 10)
    save(build(fetch(year), year))
