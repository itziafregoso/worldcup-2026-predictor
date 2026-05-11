# WorldCup 2026 Predictor

Predictor de partidos del FIFA World Cup 2026 con Machine Learning. Incluye los 48 equipos clasificados, grupos reales del sorteo oficial, estadísticas de jugadores de la temporada 2025-26 y simulación completa del torneo.

---

## Requisitos previos

- **Python 3.9 o superior** — https://www.python.org/downloads/
- **Node.js 18 o superior** — https://nodejs.org/

---

## Cómo ejecutar

Necesitas **dos terminales abiertas al mismo tiempo**: una para el backend y otra para el frontend.

---

### Terminal 1 — Backend (Flask + IA)

```bash
cd backend
pip install -r requirements.txt
python app.py
```

El servidor queda en **http://localhost:5000**

> El **primer inicio** tarda 3-5 minutos: genera el dataset (~45,000 partidos simulados),
> entrena 4 modelos de ML y selecciona el mejor automáticamente.
> Los inicios siguientes cargan el modelo guardado en segundos.

---

### Terminal 2 — Frontend (React)

```bash
cd frontend
npm install
npm run dev
```

La app queda en **http://localhost:5173** — ábrela en tu navegador.

> `npm install` solo es necesario la primera vez.

---

## Archivos de acceso rápido

En la carpeta raíz hay dos archivos `.bat` para abrir cada servidor con doble clic:

- `start-backend.bat` — inicia el backend
- `start-frontend.bat` — inicia el frontend

---

## Estructura del proyecto

```
worldcup-2026-predictor/
├── backend/
│   ├── app.py              # API Flask (endpoints)
│   ├── ml_model.py         # Modelos ML: GradientBoosting, RandomForest, etc.
│   ├── data_generator.py   # Genera el dataset de partidos simulados
│   ├── teams_data.py       # 48 selecciones + jugadores clave + grupos
│   ├── database.py         # SQLite (historial y favoritos)
│   └── requirements.txt
├── frontend/
│   └── src/
│       ├── components/     # Dashboard, Predictor, Simulador, Equipos, etc.
│       └── api/api.js      # Comunicación con el backend
├── dataset/
│   └── matches_dataset.csv     # Generado automáticamente (no editar)
├── model/
│   ├── best_model.pkl          # Modelo entrenado (generado automáticamente)
│   ├── scaler.pkl
│   └── accuracy_report.pkl
├── database/
│   └── worldcup.db             # Base de datos SQLite
└── README.md
```

---

## Forzar reentrenamiento

Si modificas estadísticas de equipos o jugadores en `teams_data.py`, el modelo se reajusta solo al reiniciar el backend. También puedes forzarlo sin reiniciar llamando al endpoint:

```
POST http://localhost:5000/api/retrain
```

---

## Funcionalidades

| Sección | Descripción |
|---|---|
| Dashboard | Estadísticas generales, top equipos, noticias, últimas predicciones |
| Predictor | Predice cualquier partido entre los 48 equipos |
| Simulador | Simula el Mundial completo: fase de grupos + eliminatorias |
| Equipos | Estadísticas y gráfica radar de las 48 selecciones |
| Modelo IA | Precisión y comparación de los modelos entrenados |
| Historial | Predicciones guardadas |

---

## Grupos del Mundial 2026

| Grupo | Equipos |
|---|---|
| A | México, Sudáfrica, Corea del Sur, Chequia |
| B | Canadá, Suiza, Catar, Bosnia y Herzegovina |
| C | Brasil, Marruecos, Haití, Escocia |
| D | USA, Paraguay, Australia, Türkiye |
| E | Alemania, Curazao, Costa de Marfil, Ecuador |
| F | Países Bajos, Japón, Suecia, Túnez |
| G | Bélgica, Egipto, Irán, Nueva Zelanda |
| H | España, Cabo Verde, Arabia Saudí, Uruguay |
| I | Francia, Senegal, Noruega, Iraq |
| J | Argentina, Argelia, Austria, Jordania |
| K | Portugal, DR Congo, Uzbekistán, Colombia |
| L | Inglaterra, Croacia, Ghana, Panamá |

---

## Cómo funciona el modelo

1. **Dataset**: se simulan ~45,000 partidos entre las 48 selecciones usando goles esperados (xG) calculados con los ratings ofensivos/defensivos de cada equipo y su fortaleza relativa.

2. **Features (26 variables)**: diferencias de ranking FIFA, ratings de ataque/defensa/mediocampo, forma reciente, calidad de jugadores clave (goles, asistencias, nota y forma de la temporada 2025-26).

3. **Modelos**: se comparan GradientBoosting, RandomForest, DecisionTree y LogisticRegression. El de mayor accuracy se guarda automáticamente.

4. **Accuracy actual**: ~61% (3 posibles resultados: local gana / empate / visitante gana).
