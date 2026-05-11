# -*- coding: utf-8 -*-
"""
Machine Learning Model - WorldCup 2026 Predictor
Entrena y compara RandomForest, GradientBoosting, DecisionTree y LogisticRegression
Selecciona automáticamente el modelo más preciso
"""

import os
import sys
import joblib
import numpy as np
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.tree import DecisionTreeClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import cross_val_score, train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import accuracy_score, classification_report

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from teams_data import TEAMS_DATA
from data_generator import load_dataset, compute_team_strength, compute_player_quality

MODEL_DIR   = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "model")
MODEL_PATH  = os.path.join(MODEL_DIR, "best_model.pkl")
SCALER_PATH = os.path.join(MODEL_DIR, "scaler.pkl")
ACCURACY_PATH = os.path.join(MODEL_DIR, "accuracy_report.pkl")

FEATURE_COLS = [
    # Diferencias directas (las más informativas)
    "rank_diff",
    "strength_diff",
    "offense_diff",
    "defense_diff",
    "midfield_diff",
    "goals_avg_diff",
    "goals_conceded_diff",
    "possession_diff",
    "form_diff",
    # Valores absolutos de cada equipo
    "fifa_rank_home",     "fifa_rank_away",
    "strength_home",      "strength_away",
    "offensive_rating_home",  "offensive_rating_away",
    "defensive_rating_home",  "defensive_rating_away",
    "midfield_rating_home",   "midfield_rating_away",
    "home_goals_avg",     "away_goals_avg",
    "recent_wins_home",   "recent_wins_away",
    "player_quality_diff",
    "player_quality_home", "player_quality_away",
]

def build_features(df):
    df = df.copy()
    df["rank_diff"]           = df["fifa_rank_away"] - df["fifa_rank_home"]          # positivo = local mejor ranked
    df["goals_avg_diff"]      = df["home_goals_avg"] - df["away_goals_avg"]
    df["possession_diff"]     = df["possession_home"] - df["possession_away"]
    df["form_diff"]           = df["recent_wins_home"] - df["recent_wins_away"]
    df["goals_conceded_diff"] = df["goals_conceded_away"] - df["goals_conceded_home"]
    df["defense_diff"]        = df["defensive_rating_home"] - df["defensive_rating_away"]
    df["offense_diff"]        = df["offensive_rating_home"] - df["offensive_rating_away"]
    df["midfield_diff"]       = df["midfield_rating_home"] - df["midfield_rating_away"]
    df["strength_diff"]        = df["strength_home"] - df["strength_away"]
    df["player_quality_diff"]  = df["player_quality_home"] - df["player_quality_away"]
    return df

def train_models():
    df = load_dataset()
    df = build_features(df)

    X = df[FEATURE_COLS].values
    y = df["result"].values

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    scaler = StandardScaler()
    X_train_s = scaler.fit_transform(X_train)
    X_test_s  = scaler.transform(X_test)

    models = {
        "GradientBoosting": GradientBoostingClassifier(
            n_estimators=300, learning_rate=0.08, max_depth=5,
            subsample=0.8, random_state=42
        ),
        "RandomForest": RandomForestClassifier(
            n_estimators=300, max_depth=15, min_samples_leaf=3,
            random_state=42, n_jobs=-1
        ),
        "DecisionTree": DecisionTreeClassifier(max_depth=10, random_state=42),
        "LogisticRegression": LogisticRegression(max_iter=2000, random_state=42, C=1.5),
    }

    results = {}
    best_model_name = None
    best_accuracy   = 0
    best_model      = None

    for name, model in models.items():
        if name == "LogisticRegression":
            model.fit(X_train_s, y_train)
            y_pred    = model.predict(X_test_s)
            cv_scores = cross_val_score(model, scaler.transform(X), y, cv=5, scoring="accuracy")
        else:
            model.fit(X_train, y_train)
            y_pred    = model.predict(X_test)
            cv_scores = cross_val_score(model, X, y, cv=5, scoring="accuracy")

        acc    = accuracy_score(y_test, y_pred)
        report = classification_report(y_test, y_pred, output_dict=True)

        results[name] = {
            "accuracy":  round(float(acc), 4),
            "cv_mean":   round(float(cv_scores.mean()), 4),
            "cv_std":    round(float(cv_scores.std()), 4),
            "precision": round(float(report["weighted avg"]["precision"]), 4),
            "recall":    round(float(report["weighted avg"]["recall"]), 4),
            "f1":        round(float(report["weighted avg"]["f1-score"]), 4),
        }

        print(f"[ML] {name}: Accuracy={acc:.4f}, CV={cv_scores.mean():.4f}±{cv_scores.std():.4f}")

        if acc > best_accuracy:
            best_accuracy   = acc
            best_model_name = name
            best_model      = model

    os.makedirs(MODEL_DIR, exist_ok=True)
    joblib.dump({"model": best_model, "name": best_model_name}, MODEL_PATH)
    joblib.dump(scaler, SCALER_PATH)
    joblib.dump({"models": results, "best": best_model_name, "best_accuracy": best_accuracy}, ACCURACY_PATH)

    print(f"[ML] Mejor modelo: {best_model_name} ({best_accuracy:.4f})")
    return best_model, best_model_name, scaler, results

def load_model():
    if not os.path.exists(MODEL_PATH):
        print("[ML] Modelo no encontrado. Entrenando...")
        return train_models()
    try:
        model_data    = joblib.load(MODEL_PATH)
        scaler        = joblib.load(SCALER_PATH)
        accuracy_data = joblib.load(ACCURACY_PATH)
        # Verificar que el modelo fue entrenado con el número correcto de features
        n_features = getattr(model_data["model"], "n_features_in_", None)
        if n_features is not None and n_features != len(FEATURE_COLS):
            print(f"[ML] Modelo desactualizado ({n_features} features vs {len(FEATURE_COLS)} requeridas). Reentrenando...")
            return train_models()
        print(f"[ML] Modelo cargado: {model_data['name']}")
        return model_data["model"], model_data["name"], scaler, accuracy_data["models"]
    except Exception as e:
        print(f"[ML] Error cargando modelo: {e}. Reentrenando...")
        return train_models()

class WorldCupPredictor:
    def __init__(self):
        self.model       = None
        self.model_name  = None
        self.scaler      = None
        self.accuracy_data = None

    def initialize(self):
        self.model, self.model_name, self.scaler, self.accuracy_data = load_model()

    def _build_feature_vector(self, home_team, away_team):
        home = TEAMS_DATA[home_team]
        away = TEAMS_DATA[away_team]

        str_home = compute_team_strength(home_team)
        str_away = compute_team_strength(away_team)
        pq_home  = compute_player_quality(home_team)
        pq_away  = compute_player_quality(away_team)

        return np.array([[
            away["rank"] - home["rank"],                                  # rank_diff
            str_home - str_away,                                          # strength_diff
            home["offensive_rating"] - away["offensive_rating"],          # offense_diff
            home["defensive_rating"] - away["defensive_rating"],          # defense_diff
            home["midfield_rating"]  - away["midfield_rating"],           # midfield_diff
            home["goals_avg"] - away["goals_avg"],                        # goals_avg_diff
            away["goals_conceded_avg"] - home["goals_conceded_avg"],      # goals_conceded_diff
            home["possession"] - away["possession"],                      # possession_diff
            home["recent_wins"] - away["recent_wins"],                    # form_diff
            home["rank"],                away["rank"],
            str_home,                    str_away,
            home["offensive_rating"],    away["offensive_rating"],
            home["defensive_rating"],    away["defensive_rating"],
            home["midfield_rating"],     away["midfield_rating"],
            home["goals_avg"],           away["goals_avg"],
            home["recent_wins"],         away["recent_wins"],
            pq_home - pq_away,           # player_quality_diff
            pq_home,                     # player_quality_home
            pq_away,                     # player_quality_away
        ]])

    def predict(self, home_team, away_team):
        if home_team not in TEAMS_DATA or away_team not in TEAMS_DATA:
            raise ValueError(f"Equipo no encontrado: {home_team} o {away_team}")

        home     = TEAMS_DATA[home_team]
        away     = TEAMS_DATA[away_team]
        features = self._build_feature_vector(home_team, away_team)

        if self.model_name == "LogisticRegression":
            proba = self.model.predict_proba(self.scaler.transform(features))[0]
        else:
            proba = self.model.predict_proba(features)[0]

        classes  = self.model.classes_
        prob_map = {c: p for c, p in zip(classes, proba)}
        p_away = prob_map.get(0, 0.0)
        p_draw = prob_map.get(1, 0.0)
        p_home = prob_map.get(2, 0.0)

        total = p_home + p_draw + p_away
        if total > 0:
            p_home /= total
            p_draw /= total
            p_away /= total

        # Marcador estimado usando la misma lógica de xG que el generador
        home_attack  = home["offensive_rating"] / 75.0
        away_defense = away["defensive_rating"]  / 75.0
        away_attack  = away["offensive_rating"]  / 75.0
        home_defense = home["defensive_rating"]  / 75.0

        home_xg = home["goals_avg"] * 1.05 * (home_attack / max(0.5, away_defense))
        away_xg = away["goals_avg"]          * (away_attack / max(0.5, home_defense))

        home_str = home["strength"] / 100.0
        away_str = away["strength"] / 100.0
        str_ratio = home_str / max(0.3, away_str)
        home_xg *= (0.6 + str_ratio * 0.4)
        away_xg *= (0.6 + (1.0 / max(0.3, str_ratio)) * 0.4)

        predicted_home_goals = max(0, round(home_xg + (p_home - p_away) * 0.4))
        predicted_away_goals = max(0, round(away_xg + (p_away - p_home) * 0.4))

        if p_home > p_away and p_home > p_draw:
            if predicted_home_goals <= predicted_away_goals:
                predicted_home_goals = predicted_away_goals + 1
        elif p_away > p_home and p_away > p_draw:
            if predicted_away_goals <= predicted_home_goals:
                predicted_away_goals = predicted_home_goals + 1
        else:
            avg = round((predicted_home_goals + predicted_away_goals) / 2)
            predicted_home_goals = avg
            predicted_away_goals = avg

        confidence = round(max(p_home, p_draw, p_away) * 100, 1)

        # Factores explicativos
        factors = []
        if home["rank"] < away["rank"]:
            factors.append(f"✅ {home_team} tiene mejor ranking FIFA (#{home['rank']} vs #{away['rank']})")
        elif away["rank"] < home["rank"]:
            factors.append(f"✅ {away_team} tiene mejor ranking FIFA (#{away['rank']} vs #{home['rank']})")

        if home["strength"] > away["strength"] + 5:
            factors.append(f"💪 {home_team} es significativamente más fuerte ({home['strength']} vs {away['strength']})")
        elif away["strength"] > home["strength"] + 5:
            factors.append(f"💪 {away_team} es significativamente más fuerte ({away['strength']} vs {home['strength']})")

        if home["offensive_rating"] > away["offensive_rating"] + 5:
            factors.append(f"⚽ {home_team} tiene mejor ataque ({home['offensive_rating']} vs {away['offensive_rating']})")
        elif away["offensive_rating"] > home["offensive_rating"] + 5:
            factors.append(f"⚽ {away_team} tiene mejor ataque ({away['offensive_rating']} vs {home['offensive_rating']})")

        if home["defensive_rating"] > away["defensive_rating"] + 5:
            factors.append(f"🛡️ {home_team} tiene mejor defensa ({home['defensive_rating']} vs {away['defensive_rating']})")
        elif away["defensive_rating"] > home["defensive_rating"] + 5:
            factors.append(f"🛡️ {away_team} tiene mejor defensa ({away['defensive_rating']} vs {home['defensive_rating']})")

        if home["recent_wins"] > away["recent_wins"]:
            factors.append(f"📈 {home_team} llega en mejor forma ({home['recent_wins']} victorias recientes vs {away['recent_wins']})")
        elif away["recent_wins"] > home["recent_wins"]:
            factors.append(f"📈 {away_team} llega en mejor forma ({away['recent_wins']} victorias recientes vs {home['recent_wins']})")

        if p_home > p_away and p_home > p_draw:
            winner = home_team
        elif p_away > p_home and p_away > p_draw:
            winner = away_team
        else:
            winner = "Empate"

        return {
            "home_team": home_team,
            "away_team": away_team,
            "home_win_probability":  round(p_home * 100, 1),
            "draw_probability":      round(p_draw * 100, 1),
            "away_win_probability":  round(p_away * 100, 1),
            "predicted_home_goals":  int(predicted_home_goals),
            "predicted_away_goals":  int(predicted_away_goals),
            "confidence":            confidence,
            "winner":                winner,
            "factors":               factors[:5],
            "model_used":            self.model_name,
            "home_flag":             home["flag"],
            "away_flag":             away["flag"],
        }

    def predict_winner_only(self, home_team, away_team, allow_draw=True):
        result = self.predict(home_team, away_team)
        p_home = result["home_win_probability"]
        p_draw = result["draw_probability"]
        p_away = result["away_win_probability"]

        if allow_draw:
            if p_draw > p_home and p_draw > p_away:
                return None, result
        if p_home >= p_away:
            return home_team, result
        return away_team, result

    def get_accuracy_report(self):
        if self.accuracy_data is None:
            return {}
        return self.accuracy_data
