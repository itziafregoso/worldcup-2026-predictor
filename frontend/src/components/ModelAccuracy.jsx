import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Cpu, RefreshCw, BarChart2, CheckCircle, TrendingUp, Database, GitBranch } from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
  RadarChart, PolarGrid, PolarAngleAxis, Radar, Legend,
} from 'recharts'
import { getModelAccuracy, retrainModel } from '../api/api'

const MODEL_COLORS = { RandomForest: '#f59e0b', DecisionTree: '#3b82f6', LogisticRegression: '#10b981' }
const MODEL_ICONS = { RandomForest: '🌲', DecisionTree: '🌿', LogisticRegression: '📈' }

export default function ModelAccuracy() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [retraining, setRetraining] = useState(false)
  const [retrainMsg, setRetrainMsg] = useState('')

  const fetchData = () => {
    setLoading(true)
    getModelAccuracy()
      .then(r => { setData(r.data); setLoading(false) })
      .catch(() => setLoading(false))
  }

  useEffect(fetchData, [])

  const handleRetrain = async () => {
    setRetraining(true)
    setRetrainMsg('')
    try {
      const r = await retrainModel()
      setRetrainMsg('✅ ' + r.data.message)
      fetchData()
    } catch (e) {
      setRetrainMsg('❌ ' + e.message)
    } finally {
      setRetraining(false)
    }
  }

  const models = data?.models || {}
  const modelNames = Object.keys(models)
  const bestModel = data?.best_model || ''

  const barData = modelNames.map(name => ({
    name: MODEL_ICONS[name] + ' ' + name,
    Precisión: Math.round((models[name]?.accuracy || 0) * 100),
    F1: Math.round((models[name]?.f1 || 0) * 100),
    CV: Math.round((models[name]?.cv_mean || 0) * 100),
  }))

  const radarData = ['accuracy', 'precision', 'recall', 'f1', 'cv_mean'].map(metric => {
    const entry = { subject: metric === 'cv_mean' ? 'CV Score' : metric.charAt(0).toUpperCase() + metric.slice(1) }
    modelNames.forEach(name => {
      entry[name] = Math.round((models[name]?.[metric] || 0) * 100)
    })
    return entry
  })

  const featureImportance = data?.feature_importance || []

  const FEATURE_LABELS = {
    rank_diff: 'Dif. Ranking', goals_avg_diff: 'Dif. Goles',
    possession_diff: 'Dif. Posesión', form_diff: 'Dif. Forma',
    defense_diff: 'Dif. Defensa', offense_diff: 'Dif. Ataque',
    strength_diff: 'Dif. Fortaleza', fifa_rank_home: 'Ranking Local',
    fifa_rank_away: 'Ranking Visitante', home_goals_avg: 'Goles Local',
    away_goals_avg: 'Goles Visitante', recent_wins_home: 'Victorias Local',
    recent_wins_away: 'Victorias Visitante',
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
        className="flex items-start justify-between flex-wrap gap-4"
      >
        <div>
          <h1 className="text-3xl font-black text-white flex items-center gap-3">
            <Cpu className="text-purple-400" size={28} /> Rendimiento del Modelo IA
          </h1>
          <p className="text-slate-400 mt-1">Comparación de modelos: RandomForest, DecisionTree y Logistic Regression</p>
        </div>
        <button
          onClick={handleRetrain}
          disabled={retraining}
          className="btn-secondary flex items-center gap-2 text-sm"
        >
          <RefreshCw size={14} className={retraining ? 'animate-spin' : ''} />
          {retraining ? 'Reentrenando...' : 'Reentrenar Modelos'}
        </button>
      </motion.div>

      {retrainMsg && (
        <div className="glass-card p-3 text-sm text-green-300 border border-green-500/20">{retrainMsg}</div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(i => <div key={i} className="glass-card h-40 shimmer rounded-2xl" />)}
        </div>
      ) : (
        <>
          {/* Best Model Badge */}
          {bestModel && (
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
              className="glass-card p-5 border border-amber-500/30 flex items-center gap-4"
            >
              <div className="w-12 h-12 rounded-xl bg-amber-500/20 flex items-center justify-center text-2xl">
                {MODEL_ICONS[bestModel]}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <CheckCircle size={16} className="text-green-400" />
                  <span className="text-green-300 text-xs font-semibold uppercase tracking-wider">Mejor Modelo Seleccionado</span>
                </div>
                <h3 className="text-xl font-black text-white">{bestModel}</h3>
                <p className="text-slate-400 text-sm">
                  Precisión: <span className="text-amber-400 font-bold">{Math.round((models[bestModel]?.accuracy || 0) * 100)}%</span>
                  {' · '}CV Score: <span className="text-blue-400 font-bold">{Math.round((models[bestModel]?.cv_mean || 0) * 100)}%</span>
                </p>
              </div>
            </motion.div>
          )}

          {/* Model Cards */}
          <div className="grid md:grid-cols-3 gap-4">
            {modelNames.map((name, i) => {
              const m = models[name]
              const isBest = name === bestModel
              return (
                <motion.div
                  key={name}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0, transition: { delay: i * 0.1 } }}
                  className={`glass-card p-5 ${isBest ? 'border border-amber-500/30' : ''}`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-2xl">{MODEL_ICONS[name]}</span>
                      <span className="text-white font-bold text-sm">{name}</span>
                    </div>
                    {isBest && <span className="badge bg-amber-500/20 text-amber-400 text-xs">MEJOR</span>}
                  </div>
                  {[
                    { label: 'Accuracy', value: m?.accuracy, color: MODEL_COLORS[name] },
                    { label: 'Precisión', value: m?.precision, color: '#8b5cf6' },
                    { label: 'Recall', value: m?.recall, color: '#10b981' },
                    { label: 'F1 Score', value: m?.f1, color: '#3b82f6' },
                    { label: 'CV Score', value: m?.cv_mean, color: '#ec4899' },
                  ].map(({ label, value, color }) => (
                    <div key={label} className="mb-2">
                      <div className="flex justify-between text-xs mb-0.5">
                        <span className="text-slate-400">{label}</span>
                        <span className="font-bold" style={{ color }}>{Math.round((value || 0) * 100)}%</span>
                      </div>
                      <div className="progress-bar">
                        <motion.div className="h-full rounded-full"
                          style={{ background: color }}
                          initial={{ width: 0 }}
                          animate={{ width: `${Math.round((value || 0) * 100)}%` }}
                          transition={{ duration: 0.8, delay: i * 0.1 + 0.2 }}
                        />
                      </div>
                    </div>
                  ))}
                </motion.div>
              )
            })}
          </div>

          {/* Bar Chart Comparison */}
          <div className="grid md:grid-cols-2 gap-6">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 0.3 } }}
              className="glass-card p-5"
            >
              <h3 className="section-title flex items-center gap-2 mb-4">
                <BarChart2 size={16} className="text-blue-400" /> Comparación de Modelos
              </h3>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={barData} margin={{ left: -20 }}>
                  <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} domain={[0, 100]} />
                  <Tooltip
                    contentStyle={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }}
                    formatter={(v) => [v + '%']}
                  />
                  <Legend wrapperStyle={{ color: '#94a3b8', fontSize: 11 }} />
                  <Bar dataKey="Precisión" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="F1" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="CV" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </motion.div>

            {/* Radar Comparison */}
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 0.4 } }}
              className="glass-card p-5"
            >
              <h3 className="section-title flex items-center gap-2 mb-4">
                <TrendingUp size={16} className="text-purple-400" /> Análisis Radar
              </h3>
              <ResponsiveContainer width="100%" height={220}>
                <RadarChart data={radarData}>
                  <PolarGrid stroke="rgba(255,255,255,0.1)" />
                  <PolarAngleAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                  {modelNames.map(name => (
                    <Radar key={name} dataKey={name} stroke={MODEL_COLORS[name]} fill={MODEL_COLORS[name]} fillOpacity={0.1} name={name} />
                  ))}
                  <Legend wrapperStyle={{ color: '#94a3b8', fontSize: 11 }} />
                  <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }} />
                </RadarChart>
              </ResponsiveContainer>
            </motion.div>
          </div>

          {/* Feature Importance */}
          {featureImportance.length > 0 && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 0.5 } }}
              className="glass-card p-5"
            >
              <h3 className="section-title flex items-center gap-2 mb-4">
                <Database size={16} className="text-green-400" /> Importancia de Variables (RandomForest)
              </h3>
              <div className="space-y-2">
                {featureImportance.map(({ feature, importance }, i) => (
                  <div key={feature} className="flex items-center gap-3">
                    <span className="text-slate-400 text-xs w-36 shrink-0">
                      {FEATURE_LABELS[feature] || feature}
                    </span>
                    <div className="flex-1 progress-bar">
                      <motion.div
                        className="h-full rounded-full bg-gradient-to-r from-amber-500 to-orange-500"
                        initial={{ width: 0 }}
                        animate={{ width: `${importance * 500}%` }}
                        transition={{ duration: 0.6, delay: i * 0.05 }}
                      />
                    </div>
                    <span className="text-amber-400 text-xs font-bold w-10 text-right">
                      {(importance * 100).toFixed(1)}%
                    </span>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* Info */}
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 0.6 } }}
            className="glass-card p-5"
          >
            <h3 className="section-title flex items-center gap-2 mb-3">
              <GitBranch size={16} className="text-blue-400" /> Metodología
            </h3>
            <div className="grid sm:grid-cols-3 gap-4 text-sm text-slate-400">
              {[
                { title: 'Dataset', desc: '~8.800 partidos sintéticos generados con estadísticas reales de FIFA de las 48 selecciones.' },
                { title: 'Features', desc: '13 variables incluyendo ranking FIFA, goles promedio, posesión, forma reciente y fortaleza ofensiva/defensiva.' },
                { title: 'Validación', desc: 'Cross-validation de 5 folds con 80/20 train-test split. Selección automática del modelo más preciso.' },
              ].map(({ title, desc }) => (
                <div key={title} className="p-3 rounded-xl bg-white/3">
                  <p className="text-white font-semibold mb-1">{title}</p>
                  <p>{desc}</p>
                </div>
              ))}
            </div>
          </motion.div>
        </>
      )}
    </div>
  )
}
