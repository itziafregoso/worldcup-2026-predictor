# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

### Backend (run from `backend/`)
```bash
pip install -r requirements.txt   # first time only
python app.py                     # starts Flask on port 5000
```
The first run auto-generates the dataset and trains the models (~1-2 min). Subsequent runs load the saved `.pkl` files from `model/`.

To force a full retrain without restarting the server, call `POST /api/retrain` or run:
```bash
python data_generator.py   # regenerate dataset only
python ml_model.py         # retrain and save models only
```

### Frontend (run from `frontend/`)
```bash
npm install     # first time only
npm run dev     # starts Vite dev server on port 5173
npm run build   # production build
```

### Python files must be opened with UTF-8 encoding
All backend files contain emoji in string literals. Any script or tool that reads them needs `encoding='utf-8'`.

---

## Architecture

### Data flow
```
teams_data.py  →  data_generator.py  →  dataset/matches_dataset.csv
                                              ↓
                                        ml_model.py  →  model/*.pkl
                                              ↓
                                          app.py (Flask API)
                                              ↑
                                    frontend/src/api/api.js (axios)
```

### Backend modules

**`teams_data.py`** — Single source of truth. Contains `TEAMS_DATA` (dict of 48 teams with all stats), `WORLD_CUP_2026_GROUPS` (12 groups of 4), and `SIMULATED_NEWS`. Any change to a team's stats propagates automatically on the next retrain because `data_generator.py` reads from this dict at generation time.

**`data_generator.py`** — Generates `dataset/matches_dataset.csv` by running every team pair (48×47×4 iterations = ~8,800 rows). Scores are sampled from a Poisson distribution using `goals_avg` and `goals_conceded_avg` as expected-goals parameters. `result` column: `0`=away win, `1`=draw, `2`=home win.

**`ml_model.py`** — Contains `FEATURE_COLS` (13 features), `build_features()` (adds derived diff columns to the dataframe), `train_models()` (trains all three, saves the best by test accuracy to `model/`), and `WorldCupPredictor` (the class used by the API). Critical invariant: `FEATURE_COLS` must stay in sync with `build_features()` and `_build_feature_vector()` — all three must use the same 13 features in the same order.

**`database.py`** — Thin SQLite wrapper. Tables: `predictions` (history), `favorites`, `simulations`. DB file is at `database/worldcup.db`.

**`app.py`** — Flask app. `predictor = WorldCupPredictor()` is a module-level singleton initialized in `initialize()`, which is called at `__main__`. The full World Cup simulation in `simulate_worldcup_full()` chains `simulate_group_stage()` → `simulate_knockout_round()` five times; it is deterministic for a given trained model (no random seed during prediction).

### Scaling asymmetry
`LogisticRegression` requires `StandardScaler`; tree-based models do not. This is handled in two places that must stay consistent: `train_models()` (fitting/scoring) and `WorldCupPredictor.predict()` (inference). If you add a new model type, check whether it needs scaling in both locations.

### Frontend routing and API
Vite proxies all `/api/*` requests to `http://localhost:5000` (see `vite.config.js`). Frontend code never uses absolute backend URLs — always relative `/api/...` paths through the axios instance in `src/api/api.js`. All pages are client-side routes managed by React Router; there are six routes (`/`, `/predict`, `/simulator`, `/teams`, `/model`, `/history`).

### Artifact locations
| Artifact | Path |
|---|---|
| Trained model | `model/best_model.pkl` |
| Scaler | `model/scaler.pkl` |
| Accuracy report | `model/accuracy_report.pkl` |
| Dataset | `dataset/matches_dataset.csv` |
| SQLite DB | `database/worldcup.db` |

All three `model/*.pkl` and `dataset/*.csv` are generated; do not edit them manually.
