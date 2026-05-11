"""
Database Manager - WorldCup 2026 Predictor
SQLite para historial de predicciones y favoritos
"""

import sqlite3
import json
import os
from datetime import datetime

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "database", "worldcup.db")

def get_connection():
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_connection()
    c = conn.cursor()

    c.execute("""
        CREATE TABLE IF NOT EXISTS predictions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            home_team TEXT NOT NULL,
            away_team TEXT NOT NULL,
            home_win_prob REAL,
            draw_prob REAL,
            away_win_prob REAL,
            predicted_home_goals INTEGER,
            predicted_away_goals INTEGER,
            winner TEXT,
            confidence REAL,
            model_used TEXT,
            factors TEXT,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
    """)

    c.execute("""
        CREATE TABLE IF NOT EXISTS favorites (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            team_name TEXT UNIQUE NOT NULL,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
    """)

    c.execute("""
        CREATE TABLE IF NOT EXISTS simulations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            champion TEXT,
            runner_up TEXT,
            third_place TEXT,
            data TEXT,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
    """)

    conn.commit()
    conn.close()
    print("[DB] Base de datos inicializada.")

def save_prediction(prediction: dict):
    conn = get_connection()
    c = conn.cursor()
    c.execute("""
        INSERT INTO predictions (
            home_team, away_team, home_win_prob, draw_prob, away_win_prob,
            predicted_home_goals, predicted_away_goals, winner, confidence,
            model_used, factors, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        prediction["home_team"],
        prediction["away_team"],
        prediction["home_win_probability"],
        prediction["draw_probability"],
        prediction["away_win_probability"],
        prediction["predicted_home_goals"],
        prediction["predicted_away_goals"],
        prediction["winner"],
        prediction["confidence"],
        prediction["model_used"],
        json.dumps(prediction.get("factors", [])),
        datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
    ))
    conn.commit()
    pred_id = c.lastrowid
    conn.close()
    return pred_id

def get_predictions(limit=50):
    conn = get_connection()
    c = conn.cursor()
    c.execute("SELECT * FROM predictions ORDER BY created_at DESC LIMIT ?", (limit,))
    rows = c.fetchall()
    conn.close()
    result = []
    for row in rows:
        d = dict(row)
        d["factors"] = json.loads(d["factors"]) if d["factors"] else []
        result.append(d)
    return result

def delete_prediction(pred_id):
    conn = get_connection()
    c = conn.cursor()
    c.execute("DELETE FROM predictions WHERE id = ?", (pred_id,))
    conn.commit()
    conn.close()

def add_favorite(team_name):
    conn = get_connection()
    c = conn.cursor()
    try:
        c.execute("INSERT INTO favorites (team_name) VALUES (?)", (team_name,))
        conn.commit()
        result = True
    except sqlite3.IntegrityError:
        result = False
    conn.close()
    return result

def remove_favorite(team_name):
    conn = get_connection()
    c = conn.cursor()
    c.execute("DELETE FROM favorites WHERE team_name = ?", (team_name,))
    conn.commit()
    conn.close()

def get_favorites():
    conn = get_connection()
    c = conn.cursor()
    c.execute("SELECT team_name FROM favorites ORDER BY created_at DESC")
    rows = c.fetchall()
    conn.close()
    return [row["team_name"] for row in rows]

def save_simulation(champion, runner_up, third_place, data):
    conn = get_connection()
    c = conn.cursor()
    c.execute("""
        INSERT INTO simulations (champion, runner_up, third_place, data, created_at)
        VALUES (?, ?, ?, ?, ?)
    """, (champion, runner_up, third_place, json.dumps(data), datetime.now().strftime("%Y-%m-%d %H:%M:%S")))
    conn.commit()
    conn.close()

if __name__ == "__main__":
    init_db()
