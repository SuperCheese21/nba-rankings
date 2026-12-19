"""League-wide calculations. Use the same sample STDEV as the workbooks."""
from statistics import mean, stdev


def rate(players, legacy=False):
    def column(key):
        return [p[key] for p in players]

    def scale(a, b):
        return stdev(column(a)) / stdev(column(b))

    def combine(key, a, b):
        factor = scale(a, b)
        for p in players:
            p[key] = p[a] + factor * p[b]

    def adjust(key, source, target):
        factor = scale(target, source)
        offset = mean(column(target)) - mean(column(source)) * factor
        for p in players:
            p[key] = p[source] * factor + offset

    def weighted(group, key, weights):
        factors = {k: weight / stdev([p[k] for p in group]) for k, weight in weights.items()}
        for p in group:
            p[key] = sum(p[k] * factor for k, factor in factors.items())

    for p in players:
        games = p["gp"]
        p["ppg"] = p["pts"] / games
        efg = (p["fg"] + .5 * p["three"]) / (p["fga"] or 1)
        ts = p["pts"] / (2 * (p["fga"] + .44 * p["fta"]) or 1)
        free = (p["ft"] / games + p["fga100"] * p["ft"] / (p["fga"] or 1)) / 2
        p["volume"] = (efg + ts) * (p["pts100"] + p["ppg"] - free)
        for key in ("orb", "drb", "reb"):
            p[key + "G"] = p[key] / games
        for key in ("stl", "blk", "deflections", "contests"):
            if p.get(key) is not None:
                p[key + "G"] = p[key] / p["dg"]
                p[key + "48"] = p[key] * 48 / p["dm"]

    adjust("scoring", "volume", "ppg")
    combine("off", "orbG", "orbPct")
    combine("def", "drbG", "drbPct")
    combine("boards", "off", "def")
    adjust("rebounding", "boards", "rebG")
    combine("steals", "stlG", "stlPct")
    combine("blocks", "blkG", "blkPct")
    combine("stocks", "steals", "blocks")
    if legacy:
        weighted(players, "defense", {"stocks": .4, "diff": -.6})
    else:
        combine("deflectionsR", "deflectionsG", "deflections48")
        combine("contestsR", "contestsG", "contests48")
        combine("hustle", "deflectionsR", "contestsR")
        weighted(players, "defense", {"stocks": .3, "hustle": .3, "diff": -.4})

    # Tracking data can have a different population and games played.
    players = [p for p in players if p.get("pm") and p["pg"]]
    for p in players:
        p["apg"] = p["passingAst"] / p["pg"]
        p["adjG"] = p["adj"] / p["pg"]
        p["adj48"] = p["adj"] * 48 / p["pm"]
    combine("creation", "adjG", "adj48")
    adjust("playmaking", "creation", "apg")
    weighted(players, "overall", {"scoring": .475, "rebounding": .096,
                                  "playmaking": .192, "defense": .237})
    return sorted(players, key=lambda p: -p["overall"])
