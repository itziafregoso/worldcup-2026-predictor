# -*- coding: utf-8 -*-
"""
Dataset Generator - WorldCup 2026 Predictor
Genera un dataset sintético pero estadísticamente coherente basado en datos reales de FIFA
"""

import pandas as pd
import numpy as np
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from teams_data import TEAMS_DATA

DATASET_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "dataset", "matches_dataset.csv")

def compute_player_quality(team_name):
    """Calcula la calidad del equipo basada en estadísticas de temporada de jugadores clave."""
    t = TEAMS_DATA[team_name]
    players = t.get("key_players", [])
    available = [p for p in players if p.get("available", True)]
    if not available:
        return 40.0

    total = 0.0
    for p in available:
        g = p.get("goals_season", 0)
        a = p.get("assists_season", 0)
        r = p.get("rating", 7.0)
        f = p.get("form", 3)
        # Contribución goles+asistencias (cap 40)
        contribution = min(40.0, g * 1.0 + a * 0.7)
        # Rating (6.0→8, 9.0→32)
        rating_score = (r - 5.0) * 8.0
        # Forma reciente (1-5 → 0-20)
        form_score = (f - 1) * 5.0
        total += contribution + rating_score + form_score

    return round(total / len(available), 2)

def compute_team_strength(team_name):
    t = TEAMS_DATA[team_name]
    rank_score = max(0, (50 - t["rank"]) * 2)
    form_score = (t["recent_wins"] * 3 + t["recent_draws"]) / 18 * 30
    attack_score = min(30, t["goals_avg"] * 10)
    defense_score = max(0, (2.0 - t["goals_conceded_avg"]) * 10)
    possession_score = (t["possession"] - 45) / 20 * 10
    return rank_score + form_score + attack_score + defense_score + possession_score

def simulate_match_score(home_team, away_team, home_advantage=True):
    home = TEAMS_DATA[home_team]
    away = TEAMS_DATA[away_team]

    # Ventaja local reducida: en un Mundial casi todos los partidos son en sede neutral
    ha_boost = 1.05 if home_advantage else 1.0

    # xG basado en rating ofensivo vs rating defensivo del rival
    # Normalizar ratings alrededor de 75 (valor medio)
    home_attack  = home["offensive_rating"] / 75.0
    away_defense = away["defensive_rating"]  / 75.0
    away_attack  = away["offensive_rating"]  / 75.0
    home_defense = home["defensive_rating"]  / 75.0

    home_xg = home["goals_avg"] * ha_boost * (home_attack / max(0.5, away_defense))
    away_xg = away["goals_avg"]              * (away_attack / max(0.5, home_defense))

    # Ajuste adicional por diferencia de fortaleza global (evita sorpresas extremas)
    home_str = home["strength"] / 100.0
    away_str = away["strength"] / 100.0
    str_ratio = home_str / max(0.3, away_str)
    home_xg *= (0.6 + str_ratio * 0.4)
    away_xg *= (0.6 + (1.0 / max(0.3, str_ratio)) * 0.4)

    home_xg = max(0.2, home_xg)
    away_xg = max(0.2, away_xg)

    home_goals = int(np.random.poisson(home_xg))
    away_goals = int(np.random.poisson(away_xg))

    return home_goals, away_goals

def generate_dataset(n_iterations=20):
    """Genera el dataset de partidos internacionales sintéticos."""
    records = []
    team_names = list(TEAMS_DATA.keys())

    for iteration in range(n_iterations):
        np.random.seed(iteration * 17)

        for i, home_team in enumerate(team_names):
            for j, away_team in enumerate(team_names):
                if home_team == away_team:
                    continue

                home = TEAMS_DATA[home_team]
                away = TEAMS_DATA[away_team]

                home_goals, away_goals = simulate_match_score(home_team, away_team)

                # Resultado: 0=away, 1=draw, 2=home
                if home_goals > away_goals:
                    result = 2
                elif home_goals == away_goals:
                    result = 1
                else:
                    result = 0

                record = {
                    "home_team": home_team,
                    "away_team": away_team,
                    "fifa_rank_home": home["rank"],
                    "fifa_rank_away": away["rank"],
                    "home_goals_avg": home["goals_avg"],
                    "away_goals_avg": away["goals_avg"],
                    "possession_home": home["possession"],
                    "possession_away": away["possession"],
                    "recent_wins_home": home["recent_wins"],
                    "recent_wins_away": away["recent_wins"],
                    "goals_conceded_home": home["goals_conceded_avg"],
                    "goals_conceded_away": away["goals_conceded_avg"],
                    "offensive_rating_home": home["offensive_rating"],
                    "offensive_rating_away": away["offensive_rating"],
                    "defensive_rating_home": home["defensive_rating"],
                    "defensive_rating_away": away["defensive_rating"],
                    "midfield_rating_home": home["midfield_rating"],
                    "midfield_rating_away": away["midfield_rating"],
                    "strength_home": compute_team_strength(home_team),
                    "strength_away": compute_team_strength(away_team),
                    "player_quality_home": compute_player_quality(home_team),
                    "player_quality_away": compute_player_quality(away_team),
                    "home_goals": home_goals,
                    "away_goals": away_goals,
                    "result": result,
                }
                records.append(record)

    df = pd.DataFrame(records)

    os.makedirs(os.path.dirname(DATASET_PATH), exist_ok=True)
    df.to_csv(DATASET_PATH, index=False)
    print(f"[DataGenerator] Dataset generado: {len(df)} registros en {DATASET_PATH}")
    return df

REQUIRED_COLS = {"midfield_rating_home", "midfield_rating_away", "strength_home", "strength_away",
                 "player_quality_home", "player_quality_away"}

def load_dataset():
    if not os.path.exists(DATASET_PATH):
        print("[DataGenerator] Dataset no encontrado. Generando...")
        return generate_dataset()
    df = pd.read_csv(DATASET_PATH)
    if not REQUIRED_COLS.issubset(df.columns):
        print("[DataGenerator] Dataset desactualizado. Regenerando...")
        return generate_dataset()
    print(f"[DataGenerator] Dataset cargado: {len(df)} registros.")
    return df

if __name__ == "__main__":
    df = generate_dataset()
    print(df.head())
    print(df["result"].value_counts())
