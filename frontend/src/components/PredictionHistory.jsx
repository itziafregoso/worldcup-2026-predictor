import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Clock, Trash2, TrendingUp, Zap, Filter } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { getHistory, deletePrediction } from '../api/api'

export default function PredictionHistory() {
  const [predictions, setPredictions] = useState([])
  const [loading, setLoading] = useState(true)
  const [filterWinner, setFilterWinner] = useState('')
  const [search, setSearch] = useState('')

  const fetch = () => {
    setLoading(true)
    getHistory()
      .then(r => { setPredictions(r.data.predictions || []); setLoading(false) })
      .catch(() => setLoading(false))
  }

  useEffect(fetch, [])

  const handleDelete = async (id) => {
    await deletePrediction(id).catch(() => {})
    setPredictions(ps => ps.filter(p => p.id !== id))
  }

  const filtered = predictions.filter(p => {
    const matchSearch = !search ||
      p.home_team.toLowerCase().includes(search.toLowerCase()) ||
      p.away_team.toLowerCase().includes(search.toLowerCase())
    return matchSearch
  })

  // Stats
  const homeWins = predictions.filter(p => p.home_win_prob > p.away_win_prob && p.home_win_prob > p.draw_prob).length
  const awayWins = predictions.filter(p => p.away_win_prob > p.home_win_prob && p.away_win_prob > p.draw_prob).length
  const draws = predictions.length - homeWins - awayWins

  const outcomeData = [
    { name: 'Victoria Local', value: homeWins, fill: '#f59e0b' },
    { name: 'Empate', value: draws, fill: '#6b7280' },
    { name: 'Victoria Visitante', value: awayWins, fill: '#3b82f6' },
  ]

  // Frecuencia de equipos
  const teamFreq = {}
  predictions.forEach(p => {
    teamFreq[p.home_team] = (teamFreq[p.home_team] || 0) + 1
    teamFreq[p.away_team] = (teamFreq[p.away_team] || 0) + 1
  })
  const topTeams = Object.entries(teamFreq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, count]) => ({ name: name.slice(0, 10), count }))

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-3xl font-black text-white flex items-center gap-3">
          <Clock className="text-blue-400" size={28} /> Historial de Predicciones
        </h1>
        <p className="text-slate-400 mt-1">{predictions.length} predicciones realizadas con el modelo IA</p>
      </motion.div>

      {/* Stats Row */}
      {predictions.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Total', value: predictions.length, color: 'text-white' },
            { label: 'Victoria Local', value: homeWins, color: 'text-amber-400' },
            { label: 'Empate', value: draws, color: 'text-slate-400' },
            { label: 'Victoria Visitante', value: awayWins, color: 'text-blue-400' },
          ].map(({ label, value, color }) => (
            <motion.div key={label} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-4 text-center">
              <div className={`text-2xl font-black ${color}`}>{value}</div>
              <div className="text-slate-500 text-xs mt-1">{label}</div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Charts */}
      {predictions.length > 2 && (
        <div className="grid md:grid-cols-2 gap-4">
          <div className="glass-card p-5">
            <h3 className="section-title mb-3 flex items-center gap-2">
              <TrendingUp size={16} className="text-amber-400" /> Distribución de Resultados
            </h3>
            <ResponsiveContainer width="100%" height={150}>
              <BarChart data={outcomeData} margin={{ left: -20 }}>
                <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} allowDecimals={false} />
                <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }} />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {outcomeData.map(({ fill }, i) => <Cell key={i} fill={fill} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="glass-card p-5">
            <h3 className="section-title mb-3 flex items-center gap-2">
              <Zap size={16} className="text-purple-400" /> Equipos Más Analizados
            </h3>
            <ResponsiveContainer width="100%" height={150}>
              <BarChart data={topTeams} margin={{ left: -20 }}>
                <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} allowDecimals={false} />
                <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }} />
                <Bar dataKey="count" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Search */}
      <div className="glass-card p-4 flex gap-3">
        <div className="relative flex-1">
          <Filter size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            className="input-field pl-8 py-2 text-sm"
            placeholder="Buscar por equipo..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="space-y-2">
          {[...Array(5)].map((_, i) => <div key={i} className="glass-card h-20 shimmer rounded-xl" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <Clock size={40} className="mx-auto text-slate-600 mb-3" />
          <p className="text-slate-400">No hay predicciones.</p>
        </div>
      ) : (
        <div className="space-y-2">
          <AnimatePresence>
            {filtered.map((p, i) => (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0, transition: { delay: i * 0.03 } }}
                exit={{ opacity: 0, x: -20 }}
                className="glass-card p-4 flex items-center gap-3"
              >
                {/* Teams & Score */}
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div className="text-center min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xl">{p.home_flag || '🏳️'}</span>
                      <span className="text-white font-semibold text-sm truncate">{p.home_team}</span>
                    </div>
                  </div>
                  <div className="text-center shrink-0 px-3">
                    <div className="text-white font-black">{p.predicted_home_goals} – {p.predicted_away_goals}</div>
                    <div className="text-slate-600 text-xs">marcador</div>
                  </div>
                  <div className="text-center min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-white font-semibold text-sm truncate">{p.away_team}</span>
                      <span className="text-xl">{p.away_flag || '🏳️'}</span>
                    </div>
                  </div>
                </div>

                {/* Probabilities */}
                <div className="hidden md:flex items-center gap-3 text-xs">
                  <div className="text-center">
                    <div className="text-amber-400 font-bold">{Number(p.home_win_prob || 0).toFixed(1)}%</div>
                    <div className="text-slate-500">Local</div>
                  </div>
                  <div className="text-center">
                    <div className="text-slate-400 font-bold">{Number(p.draw_prob || 0).toFixed(1)}%</div>
                    <div className="text-slate-500">Empate</div>
                  </div>
                  <div className="text-center">
                    <div className="text-blue-400 font-bold">{Number(p.away_win_prob || 0).toFixed(1)}%</div>
                    <div className="text-slate-500">Visitante</div>
                  </div>
                </div>

                {/* Model & Date */}
                <div className="hidden lg:block text-right shrink-0">
                  <div className="text-xs text-slate-500">{p.model_used}</div>
                  <div className="text-xs text-slate-600">{p.created_at?.slice(0, 10)}</div>
                </div>

                {/* Delete */}
                <button
                  onClick={() => handleDelete(p.id)}
                  className="p-1.5 text-slate-600 hover:text-red-400 transition-colors shrink-0"
                >
                  <Trash2 size={14} />
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  )
}
