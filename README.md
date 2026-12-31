# PULSE/26

**The World Cup 2026 match drama explorer.** One tournament, 104 matches, and a way to see which ones actually had a pulse.

PULSE/26 turns the completed 2026 tournament into an interactive archive: compare every result, explore groups and team runs, find extra-time and shootout nights, and save the matches you want to revisit.

## Product direction

- A distinct editorial-style visual system with an animated stadium-light hero, score ticker, and responsive layouts.
- A transparent, computed match pulse score built from goals, final margin, extra time, shootouts, and tournament stage.
- A searchable match explorer, group tables, team journeys, and a clickable tournament scatter plot.
- Shareable match views and a personal saved list stored in the browser.

## Data

The results archive is derived from the public-domain OpenFootball World Cup dataset:

- [OpenFootball World Cup 2026 match data](https://github.com/openfootball/worldcup/tree/master/2026--canada-usa-mexico)
- [FIFA World Cup 2026 schedule and results](https://www.fifa.com/en/tournaments/mens/worldcup/canadamexicousa2026/articles/match-schedule-fixtures-results-teams-stadiums)
- [FIFA World Cup 2026 tournament review](https://www.fifa.com/en/tournaments/mens/worldcup/2026/articles/overall-tournament-review-spain-argentina)

PULSE/26 is an independent fan project and is not affiliated with FIFA or the tournament organizers. Tournament facts remain attributed to their sources.

## Run locally

The project is a static site with no build step:

```sh
python3 -m http.server 4173
```

Then open [http://localhost:4173](http://localhost:4173).

## Product scope

The current version is a public-data frontend prototype. Saved matches stay in local browser storage; there are no user accounts, cloud sync, or payment processing.
