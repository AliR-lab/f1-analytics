# Still Point Lab

*Repository: `f1-analytics`*

A hands-on learning project in data analytics, big data and AI, using Formula 1 as the common thread. Each case answers a real question with real data, step by step, from simple analysis on my laptop to pipelines, machine learning and real-time telemetry.

**Website:** [stillpoint-lab.com](https://stillpoint-lab.com) · in English, Spanish and French

[![Still Point Lab: a data analytics lab, with Formula 1 as its test track](docs/assets/og/still-point-lab.jpg)](https://stillpoint-lab.com)

## Cases

| # | Section | Question | Explore | Status |
|---|---|---|---|---|
| 1 | Teams | Which teams dominated each era of F1? | [Dashboard](https://stillpoint-lab.com/#escuderias) · [Report](https://stillpoint-lab.com/teams/report.html) · [Notebook](notebooks/01_dominant_teams.ipynb) | ✅ Done |
| 2 | Drivers | Who is the best driver once you remove the effect of the car? | [Dashboard](https://stillpoint-lab.com/#pilotos) · [Report](https://stillpoint-lab.com/drivers/report.html) · [Notebook](notebooks/02_best_driver.ipynb) | ✅ Done |
| 2B | Head to head | How do the greats compare, driver by driver? | [Interactive page](https://stillpoint-lab.com/head-to-head/) · [Notebook](notebooks/02b_driver_cards.ipynb) | ✅ Done |

### Case 1 in a nutshell

Dominance measured as the percentage of races won each season (1950-2026), seen from three angles: teams, engines and factories. The highest peak of all belongs to an engine, the Ford Cosworth (87.8% in 1973), just above Mercedes in 2014-2016 (86.3%).

### Case 2 in a nutshell

Teammates share the same car, so the duels between them are the fairest comparison F1 has. Each driver gets an Elo rating from those duels, in qualifying and in the race, and the website shows three rankings with the same weight: qualifying, race and combined. In the combined ranking, Ayrton Senna and Michael Schumacher are tied at the top.

### Case 2B in a nutshell

An interactive page with 27 drivers: the top 24 of the combined ranking plus three of my own choice. Pick one to see their card, or up to four to compare them side by side across six sections: pace (their Elo, season by season), mishaps, comebacks, firsts, street vs permanent circuits, and honours. Every figure is computed in the notebook and exported to a JSON file; small samples are ranked with a Bayesian adjustment, so one lucky pole does not beat a long career. It works as a one-screen dashboard on desktop and tablet, and as a mobile layout on phones.

## How I work

- **Every choice is written down.** Each analysis decision is a numbered *Decision* in the notebook, with the evidence behind it (Case 2 has ten).
- **Decisions are stress-tested.** Key choices are checked against an alternative (sensitivity checks), and the method only changes when the evidence says so.
- **Reproducible.** Every notebook runs from top to bottom and gives the same output on every run (deterministic ordering, no hidden state).
- **No number typed by hand.** The notebooks export JSON files and the website reads them.
- **Automated layout check.** `tests/h2h_layout_check.py` opens the Head to head page in three languages, day and night, at several screen sizes, and measures cut text, overlaps, elements outside their box and untranslated text. Visual review is still done by eye.

## Repository structure

| Path | Content |
|---|---|
| `notebooks/` | One notebook per case, numbered (`01_`, `02_`, `02b_`…). The last section of each one exports the JSON files the website reads |
| `docs/` | The website, published with GitHub Pages at stillpoint-lab.com |
| `dashboard/` | The HTML template that notebook 01 fills in to build the Teams report |
| `src/` | Helper scripts (link-preview image, Head to head images) |
| `tests/` | Automated layout check of the Head to head page |
| `figures/` | Static charts and images |

## Tech stack

- **Python 3.13**, managed with [uv](https://docs.astral.sh/uv/)
- **pandas** and **DuckDB** (SQL) for data analysis
- **matplotlib** and **Plotly** for charts
- **Jupyter notebooks** in VS Code for exploration
- **Playwright** for the automated layout check
- HTML, CSS and JavaScript for the website, built with the help of Claude Code

## Reproduce

1. Clone the repo and install the environment: `uv sync`
2. Download `f1db-csv.zip` from the [F1DB releases](https://github.com/f1db/f1db/releases) (v2026.23.0) and unzip it into `data/raw/f1db/`
3. Run any notebook from top to bottom (in VS Code with the `.venv` kernel, or with `uv run jupyter lab`)
4. Optional, layout check: `uv run --with playwright python tests/h2h_layout_check.py`

## What's next

- **Case 3:** lap-by-lap telemetry with FastF1.
- **Head to head:** who caused each crash (from the stewards' penalties), rain and race starts, and the 2027 grid.

## Data and credits

Data from [F1DB](https://github.com/f1db/f1db), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Raw data is not included in this repository. Illustrations by Alicia Reig Santamaría, made with AI. A personal project, not affiliated with Formula 1.