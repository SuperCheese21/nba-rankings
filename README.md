# CourtIndex

[Explore the rankings](https://nba-rankings-p9arj.ondigitalocean.app) · [NBA Stats](https://www.nba.com/stats/players)

A static NBA regular-season leaderboard. Search names with or without accents, filter by team, click a column to sort, or select a player for underlying stats. The rank column always shows league-wide overall rank.

## Run locally

Use Python 3.12. The website is plain HTML, CSS and JavaScript.

```sh
python3 -m http.server 8080 --directory site
```

Open http://localhost:8080. The current season starts from the bundled snapshot and checks the public `snapshots` branch for newer data. The app checks again every five minutes while visible and when returning to the tab. The date on the page records the last successful pull. The NBA may post tracking stats later than box scores.

## Ratings and coverage

* Current players qualify when unrounded season minutes × 82 ≥ 500 × current team games. For traded players the minutes cover the entire season. Team and search filters run after normalization.
* [The calculation](scripts/ratings.py) uses sample standard deviations. Scoring, rebounding and playmaking are rescaled to the respective per-game mean and standard deviation. Defense blends standardized steals and blocks (30%), hustle (30%) and opponent FG percentage differential (−40%). For each category, divide the rating by its sample standard deviation and multiply by 47.5%, 9.6%, 19.2% or 23.7%, respectively. Sum the four contributions without subtracting the mean.
* [The feeds](scripts/feeds.py) provide NBA totals, per-100-possession stats, advanced stats, defense, passing, hustle, defended shots and team games. Join on NBA player IDs. Use tracking games and minutes for passing. Players lacking enough tracking data for an overall rating are excluded.
* Seasons 2013–14 to 2024–25 preserve the original season workbooks, including their populations. The first three seasons predate the hustle component and use 40% steals/blocks and 60% shooting differential. December 2025 is a separate frozen snapshot. The full 2025–26 season and current season use NBA feeds.
* Headshots and logos are from the NBA CDN. Photos and logos can reflect current uniforms and branding in historical seasons. The NBA and its teams retain their respective marks and media rights. This is an independent project.

## Verification

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m unittest discover -s tests
```

Regression tests recompute every rating for the 2023–24 and 2024–25 seasons from the archived inputs. They also check the minutes cutoff and scoring totals.

## Refreshing the public data

Use a Mac with access to NBA Stats and GitHub CLI authenticated with write access to this repository. Run `python3 scripts/install_mac.py` once and after changes to the updater. It installs a copy of the publisher and a dedicated virtual environment in `~/Library/Application Support/CourtIndex`. It does not run code from remote branches. The updater uses the GitHub CLI credential store.

A user LaunchAgent runs at login and every quarter hour while awake and logged in. It checks the ESPN scoreboard for active games, including late games after midnight Eastern. During games, on the first check after the last game ends, or if the scoreboard is unavailable, it refreshes all tables. Otherwise it refreshes every two hours. A failed fetch leaves the previous snapshot in place. GitHub publication uses the previous file SHA to prevent overwriting a concurrent update.

```sh
tail -30 ~/Library/Logs/CourtIndex.log
cd "$HOME/Library/Application Support/CourtIndex"
venv/bin/python publish.py --force
```

To stop the job, run `launchctl bootout "gui/$(id -u)" "$HOME/Library/LaunchAgents/io.stratospherelabs.nba.plist"` and move that plist out of LaunchAgents. The site remains available while the job is stopped.

## Deployment

DigitalOcean App Platform serves only `site/` from the public Git repository. The [app spec](.do/app.yaml) uses a generic Git source. After publishing UI changes, use `doctl apps create-deployment APP_ID`. Data refreshes require no rebuild. Point the DNS CNAME for `nba` at the app's default ingress hostname.

The publisher switches to the new season in October. Before the first games, the last valid rankings stay visible. To archive the previous season, copy the final snapshot into `site/data/` under its ending year, add a season selector entry, and update the bundled fallback.
