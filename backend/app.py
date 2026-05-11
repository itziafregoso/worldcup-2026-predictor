"""
Flask API - WorldCup 2026 Predictor
Endpoints principales para predicciones, estadísticas y simulaciones
"""

import os
import sys
import random
import itertools
from flask import Flask, jsonify, request
from flask_cors import CORS

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from teams_data import TEAMS_DATA, WORLD_CUP_2026_GROUPS, SIMULATED_NEWS
from ml_model import WorldCupPredictor
from database import init_db, save_prediction, get_predictions, delete_prediction, add_favorite, remove_favorite, get_favorites, save_simulation
from data_generator import generate_dataset

app = Flask(__name__)
CORS(app, origins=["http://localhost:5173", "http://127.0.0.1:5173"])

predictor = WorldCupPredictor()

# ──────────────────────────────────────────────
# STARTUP
# ──────────────────────────────────────────────
def initialize():
    print("[APP] Inicializando WorldCup 2026 Predictor...")
    init_db()
    predictor.initialize()
    print("[APP] Listo.")

# ──────────────────────────────────────────────
# HELPERS
# ──────────────────────────────────────────────
def team_to_dict(name):
    t = TEAMS_DATA[name].copy()
    t["name"] = name
    return t

def simulate_group_stage(groups):
    """Simula la fase de grupos y retorna clasificados."""
    group_results = {}
    all_third_place = []

    for group_letter, teams in groups.items():
        standings = {t: {"points": 0, "gf": 0, "ga": 0, "gd": 0, "w": 0, "d": 0, "l": 0} for t in teams}
        matches = []

        # Round-robin dentro del grupo
        for home, away in itertools.combinations(teams, 2):
            result = predictor.predict(home, away)
            hg = result["predicted_home_goals"]
            ag = result["predicted_away_goals"]

            matches.append({
                "home": home, "away": away,
                "home_goals": hg, "away_goals": ag,
                "home_flag": TEAMS_DATA[home]["flag"],
                "away_flag": TEAMS_DATA[away]["flag"],
            })

            standings[home]["gf"] += hg
            standings[home]["ga"] += ag
            standings[home]["gd"] += (hg - ag)
            standings[away]["gf"] += ag
            standings[away]["ga"] += hg
            standings[away]["gd"] += (ag - hg)

            if hg > ag:
                standings[home]["points"] += 3
                standings[home]["w"] += 1
                standings[away]["l"] += 1
            elif hg == ag:
                standings[home]["points"] += 1
                standings[home]["d"] += 1
                standings[away]["points"] += 1
                standings[away]["d"] += 1
            else:
                standings[away]["points"] += 3
                standings[away]["w"] += 1
                standings[home]["l"] += 1

        # Ordenar por puntos, diferencia de goles, goles a favor
        sorted_teams = sorted(
            standings.keys(),
            key=lambda t: (standings[t]["points"], standings[t]["gd"], standings[t]["gf"]),
            reverse=True
        )

        team_list = []
        for i, t in enumerate(sorted_teams):
            entry = {
                "position": i + 1,
                "team": t,
                "flag": TEAMS_DATA[t]["flag"],
                **standings[t],
                "qualified": i < 2,
            }
            team_list.append(entry)

        # Terceros para clasificación wild card
        third = team_list[2]
        third["group"] = group_letter
        all_third_place.append(third)

        group_results[group_letter] = {
            "standings": team_list,
            "matches": matches,
            "first": sorted_teams[0],
            "second": sorted_teams[1],
            "third": sorted_teams[2],
        }

    # Mejores 8 terceros
    all_third_place.sort(key=lambda x: (x["points"], x["gd"], x["gf"]), reverse=True)
    best_thirds = [t["team"] for t in all_third_place[:8]]

    return group_results, best_thirds

def simulate_knockout_round(teams, round_name):
    """Simula una ronda eliminatoria."""
    matches = []
    winners = []

    # Emparejar equipos: 0 vs 1, 2 vs 3, etc.
    for i in range(0, len(teams), 2):
        home = teams[i]
        away = teams[i + 1] if i + 1 < len(teams) else teams[i]

        result = predictor.predict(home, away)
        hg = result["predicted_home_goals"]
        ag = result["predicted_away_goals"]

        # En eliminatoria no hay empate: se decide por probabilidades
        if hg == ag:
            # Penales simulados por diferencia de ranking
            home_rank = TEAMS_DATA[home]["rank"]
            away_rank = TEAMS_DATA[away]["rank"]
            if home_rank < away_rank:
                hg += 1
            else:
                ag += 1

        winner = home if hg > ag else away
        winners.append(winner)

        matches.append({
            "home": home,
            "away": away,
            "home_goals": hg,
            "away_goals": ag,
            "winner": winner,
            "home_flag": TEAMS_DATA[home]["flag"],
            "away_flag": TEAMS_DATA[away]["flag"],
            "round": round_name,
            "extra_time": (result["predicted_home_goals"] == result["predicted_away_goals"]),
        })

    return winners, matches

def simulate_worldcup_full():
    """Simulación completa del Mundial 2026."""
    # Fase de grupos
    group_results, best_thirds = simulate_group_stage(WORLD_CUP_2026_GROUPS)

    # Construir bracket de Ronda de 32
    qualified_by_group = []
    for letter in sorted(WORLD_CUP_2026_GROUPS.keys()):
        g = group_results[letter]
        qualified_by_group.append(g["first"])
        qualified_by_group.append(g["second"])

    # 24 clasificados de grupos + 8 mejores terceros = 32
    round_of_32_teams = qualified_by_group + best_thirds

    r32_winners, r32_matches = simulate_knockout_round(round_of_32_teams, "Ronda de 32")
    r16_winners, r16_matches = simulate_knockout_round(r32_winners, "Octavos de Final")
    qf_winners, qf_matches = simulate_knockout_round(r16_winners, "Cuartos de Final")
    sf_winners, sf_matches = simulate_knockout_round(qf_winners, "Semifinal")

    # Tercer lugar
    sf_losers = [m["home"] if m["winner"] == m["away"] else m["away"] for m in sf_matches]
    third_winner, third_matches = simulate_knockout_round(sf_losers, "Tercer Lugar")

    # Final
    final_winner, final_matches = simulate_knockout_round(sf_winners, "Final")

    champion = final_winner[0] if final_winner else "TBD"
    runner_up = final_matches[0]["away"] if final_matches and final_matches[0]["winner"] == final_matches[0]["home"] else (final_matches[0]["home"] if final_matches else "TBD")
    third_place = third_winner[0] if third_winner else "TBD"

    data = {
        "groups": group_results,
        "best_thirds": best_thirds,
        "round_of_32": {"matches": r32_matches, "qualifiers": r32_winners},
        "round_of_16": {"matches": r16_matches, "qualifiers": r16_winners},
        "quarterfinals": {"matches": qf_matches, "qualifiers": qf_winners},
        "semifinals": {"matches": sf_matches, "qualifiers": sf_winners},
        "third_place": {"matches": third_matches, "winner": third_place},
        "final": {"matches": final_matches, "winner": champion},
        "champion": champion,
        "runner_up": runner_up,
        "third_place_team": third_place,
        "champion_flag": TEAMS_DATA.get(champion, {}).get("flag", "🏆"),
    }

    save_simulation(champion, runner_up, third_place, data)
    return data

# ──────────────────────────────────────────────
# ENDPOINTS
# ──────────────────────────────────────────────

@app.route("/api/teams", methods=["GET"])
def get_teams():
    search = request.args.get("search", "").lower()
    confederation = request.args.get("confederation", "")
    teams = []
    for name, data in TEAMS_DATA.items():
        if search and search not in name.lower():
            continue
        if confederation and data["confederation"] != confederation:
            continue
        teams.append({**data, "name": name})
    teams.sort(key=lambda x: x["rank"])
    return jsonify({"teams": teams, "total": len(teams)})

@app.route("/api/teams/<team_name>", methods=["GET"])
def get_team(team_name):
    if team_name not in TEAMS_DATA:
        return jsonify({"error": f"Equipo '{team_name}' no encontrado"}), 404
    return jsonify({**TEAMS_DATA[team_name], "name": team_name})

@app.route("/api/predict", methods=["POST"])
def predict():
    data = request.get_json()
    if not data:
        return jsonify({"error": "JSON requerido"}), 400

    home_team = data.get("home_team", "").strip()
    away_team = data.get("away_team", "").strip()

    if not home_team or not away_team:
        return jsonify({"error": "Se requieren home_team y away_team"}), 400
    if home_team not in TEAMS_DATA:
        return jsonify({"error": f"Equipo local '{home_team}' no encontrado"}), 404
    if away_team not in TEAMS_DATA:
        return jsonify({"error": f"Equipo visitante '{away_team}' no encontrado"}), 404
    if home_team == away_team:
        return jsonify({"error": "Los equipos deben ser diferentes"}), 400

    try:
        result = predictor.predict(home_team, away_team)
        save_prediction(result)
        return jsonify(result)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/api/stats", methods=["GET"])
def get_stats():
    teams = list(TEAMS_DATA.items())
    top_offensive = sorted(teams, key=lambda x: x[1]["goals_avg"], reverse=True)[:5]
    top_defensive = sorted(teams, key=lambda x: x[1]["goals_conceded_avg"])[:5]
    top_possession = sorted(teams, key=lambda x: x[1]["possession"], reverse=True)[:5]
    top_form = sorted(teams, key=lambda x: x[1]["recent_wins"], reverse=True)[:5]

    stats = {
        "total_teams": len(TEAMS_DATA),
        "top_offensive": [{"team": n, "goals_avg": d["goals_avg"], "flag": d["flag"]} for n, d in top_offensive],
        "top_defensive": [{"team": n, "goals_conceded": d["goals_conceded_avg"], "flag": d["flag"]} for n, d in top_defensive],
        "top_possession": [{"team": n, "possession": d["possession"], "flag": d["flag"]} for n, d in top_possession],
        "top_form": [{"team": n, "recent_wins": d["recent_wins"], "flag": d["flag"]} for n, d in top_form],
        "confederations": {
            "UEFA": len([t for t in TEAMS_DATA.values() if t["confederation"] == "UEFA"]),
            "CONMEBOL": len([t for t in TEAMS_DATA.values() if t["confederation"] == "CONMEBOL"]),
            "CAF": len([t for t in TEAMS_DATA.values() if t["confederation"] == "CAF"]),
            "CONCACAF": len([t for t in TEAMS_DATA.values() if t["confederation"] == "CONCACAF"]),
            "AFC": len([t for t in TEAMS_DATA.values() if t["confederation"] == "AFC"]),
        },
        "groups": {letter: [{"team": t, "flag": TEAMS_DATA[t]["flag"], "rank": TEAMS_DATA[t]["rank"]} for t in teams]
                   for letter, teams in WORLD_CUP_2026_GROUPS.items()},
        "total_titles": {n: d["titles"] for n, d in TEAMS_DATA.items() if d["titles"] > 0},
    }
    return jsonify(stats)

@app.route("/api/simulate-worldcup", methods=["GET"])
def simulate_worldcup():
    try:
        result = simulate_worldcup_full()
        return jsonify(result)
    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500

@app.route("/api/model-accuracy", methods=["GET"])
def model_accuracy():
    report = predictor.get_accuracy_report()
    accuracy_data = None
    try:
        import joblib
        MODEL_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "model")
        ACCURACY_PATH = os.path.join(MODEL_DIR, "accuracy_report.pkl")
        if os.path.exists(ACCURACY_PATH):
            accuracy_data = joblib.load(ACCURACY_PATH)
    except Exception:
        pass

    return jsonify({
        "models": report,
        "best_model": predictor.model_name,
        "best_accuracy": max((v["accuracy"] for v in report.values()), default=0) if report else 0,
        "feature_importance": _get_feature_importance(),
    })

def _get_feature_importance():
    try:
        from ml_model import FEATURE_COLS
        model = predictor.model
        if hasattr(model, "feature_importances_"):
            importances = model.feature_importances_
            return [{"feature": f, "importance": round(float(i), 4)} for f, i in sorted(zip(FEATURE_COLS, importances), key=lambda x: -x[1])]
    except Exception:
        pass
    return []

@app.route("/api/history", methods=["GET"])
def history():
    preds = get_predictions(limit=100)
    return jsonify({"predictions": preds, "total": len(preds)})

@app.route("/api/history/<int:pred_id>", methods=["DELETE"])
def delete_pred(pred_id):
    delete_prediction(pred_id)
    return jsonify({"success": True})

@app.route("/api/favorites", methods=["GET"])
def favorites():
    return jsonify({"favorites": get_favorites()})

@app.route("/api/favorites", methods=["POST"])
def add_fav():
    data = request.get_json()
    team = data.get("team_name", "")
    if team not in TEAMS_DATA:
        return jsonify({"error": "Equipo no encontrado"}), 404
    result = add_favorite(team)
    return jsonify({"success": result, "message": "Añadido" if result else "Ya está en favoritos"})

@app.route("/api/favorites/<team_name>", methods=["DELETE"])
def remove_fav(team_name):
    remove_favorite(team_name)
    return jsonify({"success": True})

@app.route("/api/news", methods=["GET"])
def news():
    return jsonify({"news": SIMULATED_NEWS})

@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({
        "status": "ok",
        "model": predictor.model_name,
        "teams": len(TEAMS_DATA),
        "version": "1.0.0"
    })

@app.route("/api/retrain", methods=["POST"])
def retrain():
    try:
        generate_dataset()
        predictor.initialize()
        return jsonify({"success": True, "message": "Modelo reentrenado exitosamente", "model": predictor.model_name})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# ──────────────────────────────────────────────
if __name__ == "__main__":
    initialize()
    app.run(debug=True, port=5000, host="0.0.0.0")
