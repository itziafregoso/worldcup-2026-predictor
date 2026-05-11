import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Zap, Search, Trophy, TrendingUp, Shield, Activity, BarChart2, ChevronDown } from 'lucide-react'
import { RadialBarChart, RadialBar, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, Cell } from 'recharts'
import { getTeams, predictMatch } from '../api/api'

export default function PredictionPage() {
  const [teams, setTeams] = useState([])
  const [homeTeam, setHomeTeam] = useState('')
  const [awayTeam, setAwayTeam] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [homeSearch, setHomeSearch] = useState('')
  const [awaySearch, setAwaySearch] = useState('')
  const [showHomeDropdown, setShowHomeDropdown] = useState(false)
  const [showAwayDropdown, setShowAwayDropdown] = useState(false)

  useEffect(() => {
    getTeams().then(r => setTeams(r.data.teams || [])).catch(() => {})
  }, [])

  const filteredHome = teams.filter(t => t.name.toLowerCase().includes(homeSearch.toLowerCase())).slice(0, 8)
  const filteredAway = teams.filter(t => t.name.toLowerCase().includes(awaySearch.toLowerCase())).slice(0, 8)

  const homeTeamData = teams.find(t => t.name === homeTeam)
  const awayTeamData = teams.find(t => t.name === awayTeam)

  const handlePredict = async () => {
    if (!homeTeam || !awayTeam) return setError('Selecciona ambos equipos')
    if (homeTeam === awayTeam) return setError('Los equipos deben ser diferentes')
    setError('')
    setLoading(true)
    setResult(null)
    try {
      const r = await predictMatch(homeTeam, awayTeam)
      setResult(r.data)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const selectHome = (name, flag) => {
    setHomeTeam(name)
    setHomeSearch(flag + ' ' + name)
    setShowHomeDropdown(false)
  }
  const selectAway = (name, flag) => {
    setAwayTeam(name)
    setAwaySearch(flag + ' ' + name)
    setShowAwayDropdown(false)
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-3xl font-black text-white flex items-center gap-3">
          <Zap className="text-amber-400" size={28} /> Predictor de Partidos
        </h1>
        <p className="text-slate-400 mt-1">Selecciona dos equipos y la IA calculará la predicción usando Machine Learning</p>
      </motion.div>

      {/* Team Selector */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0, transition: { delay: 0.1 } }}
        className="glass-card p-6"
      >
        <div className="grid md:grid-cols-2 gap-6 items-end">
          {/* Home Team */}
          <div>
            <label className="block text-xs font-semibold text-amber-400 uppercase tracking-wider mb-2">
              🏟️ Equipo Local
            </label>
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                className="input-field pl-8"
                placeholder="Buscar equipo local..."
                value={homeSearch}
                onChange={e => { setHomeSearch(e.target.value); setShowHomeDropdown(true) }}
                onFocus={() => setShowHomeDropdown(true)}
              />
              {showHomeDropdown && filteredHome.length > 0 && (
                <div className="absolute z-20 w-full mt-1 glass-card border border-white/10 overflow-hidden">
                  {filteredHome.map(t => (
                    <button key={t.name} onClick={() => selectHome(t.name, t.flag)}
                      className="w-full flex items-center gap-2 px-3 py-2 hover:bg-white/8 text-sm transition-colors text-left"
                    >
                      <span>{t.flag}</span>
                      <span className="text-white">{t.name}</span>
                      <span className="ml-auto text-slate-500">#{t.rank}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            {homeTeamData && <TeamMiniCard team={homeTeamData} />}
          </div>

          {/* VS divider */}
          <div className="md:hidden flex items-center gap-2">
            <div className="flex-1 h-px bg-white/10" />
            <span className="text-slate-500 text-xs font-bold">VS</span>
            <div className="flex-1 h-px bg-white/10" />
          </div>

          {/* Away Team */}
          <div>
            <label className="block text-xs font-semibold text-blue-400 uppercase tracking-wider mb-2">
              ✈️ Equipo Visitante
            </label>
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                className="input-field pl-8"
                placeholder="Buscar equipo visitante..."
                value={awaySearch}
                onChange={e => { setAwaySearch(e.target.value); setShowAwayDropdown(true) }}
                onFocus={() => setShowAwayDropdown(true)}
              />
              {showAwayDropdown && filteredAway.length > 0 && (
                <div className="absolute z-20 w-full mt-1 glass-card border border-white/10 overflow-hidden">
                  {filteredAway.map(t => (
                    <button key={t.name} onClick={() => selectAway(t.name, t.flag)}
                      className="w-full flex items-center gap-2 px-3 py-2 hover:bg-white/8 text-sm transition-colors text-left"
                    >
                      <span>{t.flag}</span>
                      <span className="text-white">{t.name}</span>
                      <span className="ml-auto text-slate-500">#{t.rank}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            {awayTeamData && <TeamMiniCard team={awayTeamData} />}
          </div>
        </div>

        {error && <p className="mt-3 text-red-400 text-sm bg-red-500/10 rounded-lg px-3 py-2">{error}</p>}

        <button
          onClick={handlePredict}
          disabled={loading || !homeTeam || !awayTeam}
          className="btn-primary w-full mt-5 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? (
            <><div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" /> Analizando con IA...</>
          ) : (
            <><Zap size={16} /> Predecir con IA</>
          )}
        </button>
      </motion.div>

      {/* Result */}
      <AnimatePresence>
        {result && <PredictionResult result={result} />}
      </AnimatePresence>

      {/* Comparison (only if both teams selected) */}
      {homeTeamData && awayTeamData && !result && (
        <TeamComparison home={homeTeamData} away={awayTeamData} />
      )}
    </div>
  )
}

function TeamMiniCard({ team }) {
  return (
    <div className="mt-2 p-3 rounded-xl bg-white/5 flex items-center gap-3 border border-white/5">
      <span className="text-3xl">{team.flag}</span>
      <div>
        <p className="text-white font-bold text-sm">{team.name}</p>
        <p className="text-slate-400 text-xs">Ranking #{team.rank} · {team.confederation}</p>
      </div>
      <div className="ml-auto text-right">
        <p className="text-amber-400 text-xs font-bold">{team.goals_avg} gls/pj</p>
        <p className="text-slate-500 text-xs">{team.recent_wins} victorias recientes</p>
      </div>
    </div>
  )
}

function PredictionResult({ result }) {
  const homeProb = result.home_win_probability
  const drawProb = result.draw_probability
  const awayProb = result.away_win_probability

  const probData = [
    { name: result.home_team, value: homeProb, fill: '#f59e0b' },
    { name: 'Empate', value: drawProb, fill: '#6b7280' },
    { name: result.away_team, value: awayProb, fill: '#3b82f6' },
  ]

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, y: 20 }}
      className="space-y-4"
    >
      {/* Main result card */}
      <div className="glass-card p-6 border border-amber-500/20 glow-gold">
        {/* Score */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 bg-amber-500/10 border border-amber-500/20 rounded-full px-4 py-1 mb-4">
            <Zap size={12} className="text-amber-400" />
            <span className="text-amber-400 text-xs font-semibold">Predicción IA · {result.model_used}</span>
          </div>
          <div className="flex items-center justify-center gap-8 mb-2">
            <div className="text-center">
              <div className="text-4xl mb-1">{result.home_flag}</div>
              <div className="text-white font-bold text-lg">{result.home_team}</div>
              <div className="text-slate-400 text-xs">Local</div>
            </div>
            <div className="text-center">
              <div className="text-5xl font-black text-white">
                {result.predicted_home_goals} – {result.predicted_away_goals}
              </div>
              <div className="text-slate-500 text-xs mt-1">Marcador estimado</div>
            </div>
            <div className="text-center">
              <div className="text-4xl mb-1">{result.away_flag}</div>
              <div className="text-white font-bold text-lg">{result.away_team}</div>
              <div className="text-slate-400 text-xs">Visitante</div>
            </div>
          </div>
          {result.winner && result.winner !== 'Empate' && (
            <div className="inline-flex items-center gap-2 bg-green-500/15 border border-green-500/30 rounded-full px-4 py-1.5 mt-2">
              <Trophy size={14} className="text-green-400" />
              <span className="text-green-300 text-sm font-semibold">Ganador predicho: {result.winner}</span>
            </div>
          )}
        </div>

        {/* Probability Bars */}
        <div className="space-y-3 mb-6">
          {probData.map(({ name, value, fill }) => (
            <div key={name}>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-slate-300 font-medium">{name}</span>
                <span className="font-bold" style={{ color: fill }}>{value.toFixed(1)}%</span>
              </div>
              <div className="progress-bar">
                <motion.div
                  className="h-full rounded-full"
                  style={{ background: fill }}
                  initial={{ width: 0 }}
                  animate={{ width: `${value}%` }}
                  transition={{ duration: 0.8, ease: 'easeOut', delay: 0.2 }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Confidence */}
        <div className="flex items-center gap-3 p-3 rounded-xl bg-white/5 mb-4">
          <Activity size={16} className="text-purple-400" />
          <span className="text-slate-400 text-sm">Confianza del modelo:</span>
          <span className="text-white font-bold">{result.confidence}%</span>
          <div className="flex-1 progress-bar ml-2">
            <motion.div className="h-full rounded-full bg-purple-500"
              initial={{ width: 0 }}
              animate={{ width: `${result.confidence}%` }}
              transition={{ duration: 0.7, delay: 0.4 }}
            />
          </div>
        </div>
      </div>

      {/* Factors */}
      {result.factors?.length > 0 && (
        <div className="glass-card p-5">
          <h3 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
            <TrendingUp size={16} className="text-green-400" /> Factores que influyeron en la predicción
          </h3>
          <div className="space-y-2">
            {result.factors.map((f, i) => (
              <motion.div key={i}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.1 }}
                className="flex items-start gap-2 text-sm text-slate-300 p-2 rounded-lg bg-white/3"
              >
                {f}
              </motion.div>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  )
}

function TeamComparison({ home, away }) {
  const stats = [
    { label: 'Ranking FIFA', home: 50 - home.rank, away: 50 - away.rank, format: (v, t) => `#${t === 'home' ? home.rank : away.rank}` },
    { label: 'Goles/partido', home: home.goals_avg * 30, away: away.goals_avg * 30, format: (v, t) => `${t === 'home' ? home.goals_avg : away.goals_avg}` },
    { label: 'Posesión', home: home.possession, away: away.possession, format: (v, t) => `${t === 'home' ? home.possession : away.possession}%` },
    { label: 'Victorias recientes', home: home.recent_wins * 20, away: away.recent_wins * 20, format: (v, t) => `${t === 'home' ? home.recent_wins : away.recent_wins}` },
    { label: 'Fortaleza', home: home.strength || 70, away: away.strength || 70, format: (v, t) => `${t === 'home' ? home.strength : away.strength}` },
  ]

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-6">
      <h3 className="section-title mb-4 flex items-center gap-2">
        <BarChart2 size={18} className="text-blue-400" /> Comparación de Equipos
      </h3>
      <div className="flex items-center justify-between mb-4 text-sm">
        <span className="text-amber-400 font-bold">{home.flag} {home.name}</span>
        <span className="text-slate-500">vs</span>
        <span className="text-blue-400 font-bold">{away.name} {away.flag}</span>
      </div>
      <div className="space-y-4">
        {stats.map(({ label, home: hv, away: av, format }) => {
          const total = hv + av || 1
          const hPct = (hv / total) * 100
          const aPct = (av / total) * 100
          return (
            <div key={label}>
              <div className="flex justify-between text-xs text-slate-400 mb-1">
                <span className="text-amber-400 font-semibold">{format(hv, 'home')}</span>
                <span className="text-slate-400">{label}</span>
                <span className="text-blue-400 font-semibold">{format(av, 'away')}</span>
              </div>
              <div className="flex gap-0.5 h-2 rounded-full overflow-hidden">
                <motion.div className="bg-amber-500 rounded-l-full"
                  initial={{ width: 0 }} animate={{ width: `${hPct}%` }}
                  transition={{ duration: 0.6 }} />
                <motion.div className="bg-blue-500 rounded-r-full"
                  initial={{ width: 0 }} animate={{ width: `${aPct}%` }}
                  transition={{ duration: 0.6, delay: 0.1 }} />
              </div>
            </div>
          )
        })}
      </div>
    </motion.div>
  )
}
