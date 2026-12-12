# Still Point Lab

*Repository: `f1-analytics`*

A hands-on learning project in data analytics, big data and AI, using Formula 1 as the common thread. Each case answers a real question with real data, step by step, from simple analysis on my laptop to pipelines, machine learning and real-time telemetry.

**Website:** [stillpoint-lab.com](https://stillpoint-lab.com)

[![Still Point Lab: a data analytics lab, with Formula 1 as its test track](docs/assets/og/still-point-lab.jpg)](https://stillpoint-lab.com)

## Cases

| # | Section | Question | Explore | Status |
|---|---|---|---|---|
| 1 | Teams | Which teams dominated each era of F1? | [Dashboard](https://stillpoint-lab.com/#escuderias) · [Report](https://stillpoint-lab.com/teams/report.html) · [Notebook](notebooks/01_dominant_teams.ipynb) | ✅ Done |
| 2 | Drivers | Who is the best driver once you remove the effect of the car? | [Dashboard](https://stillpoint-lab.com/#pilotos) · [Report](https://stillpoint-lab.com/drivers/report.html) · [Notebook](notebooks/02_best_driver.ipynb) | ✅ Done |

### Case 1 in a nutshell

Dominance measured as the percentage of races won each season (1950-2026), seen from three angles: teams, engines and factories. The highest peak of all belongs to an engine, the Ford Cosworth (87.8% in 1973), just above Mercedes in 2014-2016 (86.3%).

### Case 2 in a nutshell

Teammates share the same car, so the duels between them are the fairest comparison F1 has. Each driver gets an Elo rating from those duels, in qualifying and in the race, and the website shows three rankings with the same weight: qualifying, race and combined. In the combined ranking, Ayrton Senna and Michael Schumacher are tied at the top.

## Repository structure

| Path | Content |
|---|---|
| `notebooks/` | One notebook per case, numbered (`01_`, `02_`…). The last section of each one exports the JSON files the website reads |
| `docs/` | The website, published with GitHub Pages at stillpoint-lab.com |
| `dashboard/` | HTML templates the notebooks fill in (the full reports) |
| `src/` | Helper scripts (for example, the link-preview image) |
| `figures/` | Static charts and images |

## Tech stack

- **Python 3.13**, managed with [uv](https://docs.astral.sh/uv/)
- **pandas** and **DuckDB** for data analysis
- **matplotlib** and **Plotly** for charts
- **Jupyter notebooks** in VS Code for exploration
- HTML, CSS and JavaScript for the website, built with the help of Claude Code. No number on the website is written by hand: the notebooks export them

## Reproduce

1. Clone the repo and install the environment: `uv sync`
2. Download `f1db-csv.zip` from the [F1DB releases](https://github.com/f1db/f1db/releases) (v2026.23.0) and unzip it into `data/raw/f1db/`
3. Run any notebook from top to bottom (in VS Code with the `.venv` kernel, or with `uv run jupyter lab`)

## Data

Data from [F1DB](https://github.com/f1db/f1db), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Raw data is not included in this repository. A personal project, not affiliated with Formula 1.
