import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Users, Search, Star, Shield, TrendingUp, Zap, Heart, HeartOff } from 'lucide-react'
import { RadarChart, PolarGrid, PolarAngleAxis, Radar, ResponsiveContainer, Tooltip } from 'recharts'
import { getTeams, getFavorites, addFavorite, removeFavorite } from '../api/api'

const CONF_COLORS = { UEFA: '#3b82f6', CONMEBOL: '#10b981', CAF: '#f59e0b', CONCACAF: '#ef4444', AFC: '#8b5cf6', OFC: '#06b6d4' }

export default function TeamStats() {
  const [teams, setTeams] = useState([])
  const [favorites, setFavorites] = useState([])
  const [search, setSearch] = useState('')
  const [confederation, setConfederation] = useState('')
  const [sortBy, setSortBy] = useState('rank')
  const [selectedTeam, setSelectedTeam] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.allSettled([getTeams(), getFavorites()]).then(([t, f]) => {
      if (t.status === 'fulfilled') setTeams(t.value.data.teams || [])
      if (f.status === 'fulfilled') setFavorites(f.value.data.favorites || [])
      setLoading(false)
    })
  }, [])

  const filtered = teams
    .filter(t => t.name.toLowerCase().includes(search.toLowerCase()))
    .filter(t => !confederation || t.confederation === confederation)
    .sort((a, b) => {
      if (sortBy === 'rank') return a.rank - b.rank
      if (sortBy === 'goals') return b.goals_avg - a.goals_avg
      if (sortBy === 'defense') return a.goals_conceded_avg - b.goals_conceded_avg
      if (sortBy === 'possession') return b.possession - a.possession
      return 0
    })

  const toggleFav = async (teamName) => {
    const isFav = favorites.includes(teamName)
    if (isFav) {
      await removeFavorite(teamName).catch(() => {})
      setFavorites(f => f.filter(t => t !== teamName))
    } else {
      await addFavorite(teamName).catch(() => {})
      setFavorites(f => [...f, teamName])
    }
  }

  const radarData = selectedTeam ? [
    { subject: 'Ataque', value: selectedTeam.offensive_rating || 70 },
    { subject: 'Defensa', value: selectedTeam.defensive_rating || 70 },
    { subject: 'Posesión', value: Math.round(selectedTeam.possession) || 50 },
    { subject: 'Forma', value: (selectedTeam.recent_wins || 2) * 20 },
    { subject: 'Fuerza', value: selectedTeam.strength || 70 },
    { subject: 'Goles', value: Math.round(selectedTeam.goals_avg * 30) || 50 },
  ] : []

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-3xl font-black text-white flex items-center gap-3">
          <Users className="text-green-400" size={28} /> Estadísticas de Equipos
        </h1>
        <p className="text-slate-400 mt-1">48 selecciones clasificadas con estadísticas detalladas y análisis FIFA</p>
      </motion.div>

      {/* Filters */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 0.1 } }}
        className="glass-card p-4 flex flex-wrap gap-3 items-center"
      >
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input className="input-field pl-8 py-2 text-sm" placeholder="Buscar equipo..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select
          className="input-field py-2 text-sm w-auto"
          value={confederation}
          onChange={e => setConfederation(e.target.value)}
        >
          <option value="">Todas las Confederaciones</option>
          {['UEFA', 'CONMEBOL', 'CAF', 'CONCACAF', 'AFC', 'OFC'].map(c => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select
          className="input-field py-2 text-sm w-auto"
          value={sortBy}
          onChange={e => setSortBy(e.target.value)}
        >
          <option value="rank">Ranking FIFA</option>
          <option value="goals">Más Goleador</option>
          <option value="defense">Mejor Defensa</option>
          <option value="possession">Mayor Posesión</option>
        </select>
        <span className="text-slate-500 text-sm">{filtered.length} equipos</span>
      </motion.div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Team List */}
        <div className="lg:col-span-2">
          {loading ? (
            <div className="space-y-2">
              {[...Array(8)].map((_, i) => <div key={i} className="glass-card h-16 shimmer rounded-xl" />)}
            </div>
          ) : (
            <div className="space-y-2">
              {filtered.map((team, i) => {
                const isFav = favorites.includes(team.name)
                const isSelected = selectedTeam?.name === team.name
                return (
                  <motion.div
                    key={team.name}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0, transition: { delay: i * 0.02 } }}
                    onClick={() => setSelectedTeam(isSelected ? null : team)}
                    className={`glass-card-hover p-4 cursor-pointer flex items-center gap-3 ${
                      isSelected ? 'border border-amber-500/40 bg-amber-500/5' : ''
                    }`}
                  >
                    <span className="text-slate-500 text-xs font-bold w-6 text-center">#{team.rank}</span>
                    <span className="text-2xl">{team.flag}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-white font-semibold text-sm truncate">{team.name}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="badge text-xs" style={{ background: CONF_COLORS[team.confederation] + '20', color: CONF_COLORS[team.confederation] }}>
                          {team.confederation}
                        </span>
                        {team.titles > 0 && (
                          <span className="badge bg-amber-500/20 text-amber-400 text-xs">🏆 {team.titles}x</span>
                        )}
                      </div>
                    </div>
                    <div className="hidden sm:flex items-center gap-4 text-xs text-slate-400">
                      <div className="text-center">
                        <div className="text-white font-bold">{team.goals_avg}</div>
                        <div>Goles</div>
                      </div>
                      <div className="text-center">
                        <div className="text-white font-bold">{team.possession}%</div>
                        <div>Posesión</div>
                      </div>
                      <div className="text-center">
                        <div className="text-white font-bold">{team.recent_wins}</div>
                        <div>Victorias</div>
                      </div>
                    </div>
                    <button
                      onClick={e => { e.stopPropagation(); toggleFav(team.name) }}
                      className={`p-1.5 rounded-lg transition-colors ${isFav ? 'text-red-400 hover:text-red-300' : 'text-slate-600 hover:text-red-400'}`}
                    >
                      {isFav ? <Heart size={16} fill="currentColor" /> : <Heart size={16} />}
                    </button>
                  </motion.div>
                )
              })}
            </div>
          )}
        </div>

        {/* Team Detail Panel */}
        <div>
          {selectedTeam ? (
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="glass-card p-5 sticky top-20">
              <div className="text-center mb-4">
                <div className="text-5xl mb-2">{selectedTeam.flag}</div>
                <h3 className="text-xl font-black text-white">{selectedTeam.name}</h3>
                <p className="text-slate-400 text-sm">Ranking FIFA #{selectedTeam.rank}</p>
                {selectedTeam.titles > 0 && (
                  <div className="flex justify-center gap-1 mt-1">
                    {[...Array(selectedTeam.titles)].map((_, i) => <span key={i}>🏆</span>)}
                  </div>
                )}
              </div>

              <ResponsiveContainer width="100%" height={200}>
                <RadarChart data={radarData}>
                  <PolarGrid stroke="rgba(255,255,255,0.1)" />
                  <PolarAngleAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                  <Radar dataKey="value" stroke="#FFD700" fill="#FFD700" fillOpacity={0.15} />
                  <Tooltip
                    contentStyle={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }}
                  />
                </RadarChart>
              </ResponsiveContainer>

              <div className="grid grid-cols-2 gap-2 mt-3">
                {[
                  { label: 'Goles/partido', value: selectedTeam.goals_avg, icon: Zap, color: 'text-amber-400' },
                  { label: 'Goles concedidos', value: selectedTeam.goals_conceded_avg, icon: Shield, color: 'text-blue-400' },
                  { label: 'Posesión', value: selectedTeam.possession + '%', icon: TrendingUp, color: 'text-green-400' },
                  { label: 'Victorias recientes', value: selectedTeam.recent_wins + '/5', icon: Star, color: 'text-purple-400' },
                ].map(({ label, value, icon: Icon, color }) => (
                  <div key={label} className="bg-white/5 rounded-xl p-3">
                    <Icon size={14} className={`${color} mb-1`} />
                    <div className="text-white font-bold">{value}</div>
                    <div className="text-slate-500 text-xs">{label}</div>
                  </div>
                ))}
              </div>

              {selectedTeam.star_player && (
                <div className="mt-3 p-3 rounded-xl bg-gradient-to-r from-amber-500/10 to-orange-500/10 border border-amber-500/20">
                  <p className="text-xs text-slate-400 mb-0.5">Figura destacada</p>
                  <p className="text-amber-400 font-bold text-sm">⭐ {selectedTeam.star_player}</p>
                </div>
              )}
              {selectedTeam.coach && (
                <div className="mt-2 p-3 rounded-xl bg-white/5">
                  <p className="text-xs text-slate-400 mb-0.5">Técnico</p>
                  <p className="text-white font-medium text-sm">{selectedTeam.coach}</p>
                </div>
              )}
            </motion.div>
          ) : (
            <div className="glass-card p-6 text-center text-slate-500 sticky top-20">
              <Users size={32} className="mx-auto mb-2 opacity-30" />
              <p className="text-sm">Selecciona un equipo para ver su análisis detallado</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
