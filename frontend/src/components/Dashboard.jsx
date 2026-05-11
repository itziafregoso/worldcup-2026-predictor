import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Trophy, Zap, Globe, TrendingUp, Shield, Star, ArrowRight, Cpu, Activity } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, Radar } from 'recharts'
import { getStats, getNews, getHistory } from '../api/api'

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: (i = 0) => ({ opacity: 1, y: 0, transition: { delay: i * 0.08, duration: 0.45, ease: 'easeOut' } }),
}

const CONF_COLORS = { UEFA: '#3b82f6', CONMEBOL: '#10b981', CAF: '#f59e0b', CONCACAF: '#ef4444', AFC: '#8b5cf6', OFC: '#06b6d4' }

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const [news, setNews] = useState([])
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.allSettled([getStats(), getNews(), getHistory()]).then(([s, n, h]) => {
      if (s.status === 'fulfilled') setStats(s.value.data)
      if (n.status === 'fulfilled') setNews(n.value.data.news || [])
      if (h.status === 'fulfilled') setHistory(h.value.data.predictions?.slice(0, 5) || [])
      setLoading(false)
    })
  }, [])

  const offensiveData = stats?.top_offensive?.map(t => ({ team: t.flag + ' ' + t.team.slice(0, 3), value: t.goals_avg })) || []
  const confData = stats?.confederations ? Object.entries(stats.confederations).map(([k, v]) => ({ name: k, value: v, fill: CONF_COLORS[k] })) : []

  if (loading) return <LoadingSkeleton />

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Hero Banner */}
      <motion.div variants={fadeUp} initial="hidden" animate="show"
        className="relative overflow-hidden rounded-3xl p-8 md:p-12"
        style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0c1a30 100%)' }}
      >
        <div className="absolute inset-0 overflow-hidden">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="absolute rounded-full opacity-10 animate-pulse-slow"
              style={{
                width: `${80 + i * 40}px`, height: `${80 + i * 40}px`,
                background: i % 2 === 0 ? '#FFD700' : '#4f46e5',
                top: `${-20 + i * 10}%`, right: `${-5 + i * 8}%`,
                animationDelay: `${i * 0.5}s`,
              }}
            />
          ))}
        </div>
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 bg-amber-500/15 border border-amber-500/30 rounded-full px-4 py-1.5 mb-4">
            <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            <span className="text-amber-400 text-xs font-semibold tracking-wide uppercase">IA Activa · Modelo ML Entrenado</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-black text-white mb-3">
            WorldCup 2026
            <span className="block gradient-text">Predictor IA</span>
          </h1>
          <p className="text-slate-400 text-lg mb-6">
            Sistema inteligente de predicción de partidos usando Machine Learning, estadísticas reales de FIFA y análisis avanzado.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link to="/predict" className="btn-primary flex items-center gap-2">
              <Zap size={16} /> Predecir Partido
            </Link>
            <Link to="/simulator" className="btn-secondary flex items-center gap-2">
              <Globe size={16} /> Simular Mundial
            </Link>
          </div>
        </div>
      </motion.div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Equipos', value: stats?.total_teams || 48, icon: Shield, color: 'text-blue-400', bg: 'from-blue-500/20 to-blue-600/5' },
          { label: 'Grupos', value: 12, icon: Globe, color: 'text-green-400', bg: 'from-green-500/20 to-green-600/5' },
          { label: 'Predicciones', value: history.length, icon: Zap, color: 'text-amber-400', bg: 'from-amber-500/20 to-amber-600/5' },
          { label: 'Campeones', value: Object.keys(stats?.total_titles || {}).length, icon: Trophy, color: 'text-purple-400', bg: 'from-purple-500/20 to-purple-600/5' },
        ].map(({ label, value, icon: Icon, color, bg }, i) => (
          <motion.div key={label} variants={fadeUp} custom={i} initial="hidden" animate="show" className="glass-card-hover p-5">
            <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${bg} flex items-center justify-center mb-3`}>
              <Icon size={20} className={color} />
            </div>
            <div className="stat-number">{value}</div>
            <div className="stat-label">{label}</div>
          </motion.div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Top Offensive Teams */}
        <motion.div variants={fadeUp} custom={2} initial="hidden" animate="show" className="glass-card p-6">
          <h3 className="section-title flex items-center gap-2"><TrendingUp size={18} className="text-amber-400" /> Top Goleadores</h3>
          <p className="section-subtitle">Promedio de goles por partido</p>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={offensiveData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
              <XAxis dataKey="team" tick={{ fill: '#94a3b8', fontSize: 11 }} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} domain={[0, 3]} />
              <Tooltip
                contentStyle={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }}
                labelStyle={{ color: '#f1f5f9' }}
                formatter={(v) => [v.toFixed(2), 'Goles/partido']}
              />
              <Bar dataKey="value" fill="url(#goldGrad)" radius={[6, 6, 0, 0]} />
              <defs>
                <linearGradient id="goldGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FFD700" />
                  <stop offset="100%" stopColor="#FF8C00" />
                </linearGradient>
              </defs>
            </BarChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Confederation Distribution */}
        <motion.div variants={fadeUp} custom={3} initial="hidden" animate="show" className="glass-card p-6">
          <h3 className="section-title flex items-center gap-2"><Globe size={18} className="text-blue-400" /> Confederaciones</h3>
          <p className="section-subtitle">Equipos clasificados por confederación</p>
          <div className="space-y-3 mt-4">
            {confData.map(({ name, value }) => (
              <div key={name} className="flex items-center gap-3">
                <span className="text-slate-400 text-sm w-20">{name}</span>
                <div className="flex-1 progress-bar">
                  <div className="h-full rounded-full transition-all duration-700" style={{ width: `${(value / 48) * 100}%`, background: CONF_COLORS[name] }} />
                </div>
                <span className="text-white text-sm font-bold w-6 text-right">{value}</span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Top Teams Ranking */}
      <motion.div variants={fadeUp} custom={4} initial="hidden" animate="show" className="glass-card p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="section-title flex items-center gap-2"><Star size={18} className="text-amber-400" /> Ranking FIFA Top 10</h3>
            <p className="section-subtitle">Selecciones favoritas al título</p>
          </div>
          <Link to="/teams" className="text-amber-400 hover:text-amber-300 text-sm flex items-center gap-1">
            Ver todos <ArrowRight size={14} />
          </Link>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          {stats?.top_offensive?.slice(0, 8).map((t, i) => (
            <div key={t.team} className="flex items-center gap-3 p-3 rounded-xl bg-white/3 hover:bg-white/6 transition-colors">
              <span className="text-slate-500 text-xs font-bold w-5">#{i + 1}</span>
              <span className="text-2xl">{t.flag}</span>
              <span className="text-white font-semibold text-sm flex-1">{t.team}</span>
              <span className="text-amber-400 text-sm font-bold">{t.goals_avg} gls</span>
            </div>
          ))}
        </div>
      </motion.div>

      {/* News + Recent Predictions */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* News */}
        <motion.div variants={fadeUp} custom={5} initial="hidden" animate="show" className="glass-card p-6">
          <h3 className="section-title flex items-center gap-2"><Activity size={18} className="text-green-400" /> Noticias</h3>
          <div className="space-y-3 mt-2">
            {news.slice(0, 4).map((n) => (
              <div key={n.id} className="p-3 rounded-xl bg-white/3 border border-white/5 hover:border-white/10 transition-colors">
                <div className="flex items-center gap-2 mb-1">
                  <span className="badge bg-blue-500/20 text-blue-300">{n.category}</span>
                  <span className="text-slate-500 text-xs">{n.date}</span>
                </div>
                <p className="text-white text-sm font-medium line-clamp-1">{n.title}</p>
                <p className="text-slate-400 text-xs mt-0.5 line-clamp-1">{n.summary}</p>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Recent Predictions */}
        <motion.div variants={fadeUp} custom={6} initial="hidden" animate="show" className="glass-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="section-title flex items-center gap-2"><Cpu size={18} className="text-purple-400" /> Predicciones Recientes</h3>
            <Link to="/history" className="text-amber-400 text-sm flex items-center gap-1">
              Ver todas <ArrowRight size={14} />
            </Link>
          </div>
          {history.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              <Zap size={32} className="mx-auto mb-2 opacity-30" />
              <p className="text-sm">No hay predicciones aún.</p>
              <Link to="/predict" className="text-amber-400 text-sm mt-2 inline-block">Hacer primera predicción →</Link>
            </div>
          ) : (
            <div className="space-y-2">
              {history.map((p) => (
                <div key={p.id} className="flex items-center gap-2 p-3 rounded-xl bg-white/3">
                  <span className="text-lg">{p.home_flag || '🏳️'}</span>
                  <span className="text-white text-xs font-semibold">{p.home_team}</span>
                  <span className="text-slate-500 text-xs mx-1">vs</span>
                  <span className="text-white text-xs font-semibold">{p.away_team}</span>
                  <span className="text-lg">{p.away_flag || '🏳️'}</span>
                  <span className="ml-auto text-xs font-bold text-amber-400">
                    {p.predicted_home_goals}-{p.predicted_away_goals}
                  </span>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </div>

      {/* CTA Section */}
      <motion.div variants={fadeUp} custom={7} initial="hidden" animate="show"
        className="glass-card p-8 text-center border border-amber-500/20"
      >
        <Trophy size={40} className="mx-auto text-amber-400 mb-3 glow-gold" />
        <h3 className="text-2xl font-bold text-white mb-2">¿Quién ganará el Mundial 2026?</h3>
        <p className="text-slate-400 mb-5">Deja que nuestra IA simule todo el torneo y descubre el campeón predicho.</p>
        <Link to="/simulator" className="btn-primary inline-flex items-center gap-2">
          <Globe size={16} /> Simular el Mundial Completo
        </Link>
      </motion.div>
    </div>
  )
}

function LoadingSkeleton() {
  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
      {[1, 2, 3].map(i => (
        <div key={i} className="glass-card p-6 shimmer h-32 rounded-2xl" />
      ))}
    </div>
  )
}
