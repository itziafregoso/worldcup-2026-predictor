import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Globe, Play, Trophy, ChevronDown, ChevronRight, Users, Loader } from 'lucide-react'
import { simulateWorldCup } from '../api/api'

const ROUND_LABELS = {
  round_of_32: 'Ronda de 32',
  round_of_16: 'Octavos de Final',
  quarterfinals: 'Cuartos de Final',
  semifinals: 'Semifinal',
  third_place: 'Tercer Lugar',
  final: 'Gran Final',
}

export default function WorldCupSimulator() {
  const [simulation, setSimulation] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [openGroup, setOpenGroup] = useState(null)
  const [activeTab, setActiveTab] = useState('groups')

  const runSimulation = async () => {
    setLoading(true)
    setError('')
    setSimulation(null)
    try {
      const r = await simulateWorldCup()
      setSimulation(r.data)
      setActiveTab('groups')
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const TABS = [
    { id: 'groups', label: 'Fase de Grupos' },
    { id: 'knockout', label: 'Fase Eliminatoria' },
    { id: 'champion', label: 'Campeón' },
  ]

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-3xl font-black text-white flex items-center gap-3">
          <Globe className="text-blue-400" size={28} /> Simulador del Mundial 2026
        </h1>
        <p className="text-slate-400 mt-1">
          La IA simula los 104 partidos del Mundial usando Machine Learning para predecir cada resultado.
        </p>
      </motion.div>

      {/* Start Button */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 0.1 } }}
        className="glass-card p-6 text-center"
      >
        {!simulation && !loading && (
          <div className="py-4">
            <Globe size={48} className="mx-auto text-blue-400 mb-4 opacity-60" />
            <h2 className="text-xl font-bold text-white mb-2">¿Quién ganará el Mundial 2026?</h2>
            <p className="text-slate-400 text-sm mb-6">
              48 equipos · 12 grupos · Ronda de 32 · Octavos · Cuartos · Semifinal · Final
            </p>
            <button onClick={runSimulation} className="btn-primary inline-flex items-center gap-2 text-lg px-8 py-4">
              <Play size={18} /> Simular Mundial Completo
            </button>
          </div>
        )}
        {loading && (
          <div className="py-8">
            <Loader size={48} className="mx-auto text-amber-400 mb-4 animate-spin" />
            <p className="text-white font-bold text-lg">Simulando 104 partidos...</p>
            <p className="text-slate-400 text-sm mt-1">La IA está calculando cada resultado con Machine Learning</p>
          </div>
        )}
        {error && <p className="text-red-400 text-sm">{error}</p>}
        {simulation && (
          <button onClick={runSimulation} className="btn-secondary inline-flex items-center gap-2">
            <Play size={14} /> Nueva Simulación
          </button>
        )}
      </motion.div>

      {/* Results */}
      {simulation && (
        <AnimatePresence>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            {/* Tabs */}
            <div className="flex gap-2 overflow-x-auto pb-1">
              {TABS.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition-all ${
                    activeTab === tab.id
                      ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                      : 'text-slate-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Groups Tab */}
            {activeTab === 'groups' && (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {Object.entries(simulation.groups || {}).map(([letter, groupData]) => (
                  <GroupCard
                    key={letter}
                    letter={letter}
                    groupData={groupData}
                    isOpen={openGroup === letter}
                    onToggle={() => setOpenGroup(openGroup === letter ? null : letter)}
                  />
                ))}
              </div>
            )}

            {/* Knockout Tab */}
            {activeTab === 'knockout' && (
              <div className="space-y-6">
                {['round_of_32', 'round_of_16', 'quarterfinals', 'semifinals', 'third_place', 'final'].map(roundKey => {
                  const round = simulation[roundKey]
                  if (!round?.matches?.length) return null
                  return (
                    <div key={roundKey} className="glass-card p-5">
                      <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                        {roundKey === 'final' ? <Trophy size={18} className="text-amber-400" /> : <ChevronRight size={18} className="text-blue-400" />}
                        {ROUND_LABELS[roundKey]}
                      </h3>
                      <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
                        {round.matches.map((match, i) => (
                          <MatchCard key={i} match={match} isFinal={roundKey === 'final'} />
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}

            {/* Champion Tab */}
            {activeTab === 'champion' && (
              <ChampionPodium simulation={simulation} />
            )}
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  )
}

function GroupCard({ letter, groupData, isOpen, onToggle }) {
  const standings = groupData.standings || []
  return (
    <div className="glass-card overflow-hidden">
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between p-4 hover:bg-white/5 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500/30 to-indigo-600/30 flex items-center justify-center">
            <span className="text-blue-300 font-black text-sm">G{letter}</span>
          </div>
          <div className="flex gap-1">
            {standings.slice(0, 4).map(t => (
              <span key={t.team} className="text-xl">{t.flag}</span>
            ))}
          </div>
        </div>
        <ChevronDown size={16} className={`text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4">
              {/* Table header */}
              <div className="grid grid-cols-7 text-xs text-slate-500 uppercase tracking-wider mb-2 px-2">
                <span className="col-span-3">Equipo</span>
                <span className="text-center">J</span>
                <span className="text-center">GD</span>
                <span className="text-center">GF</span>
                <span className="text-center font-bold">Pts</span>
              </div>
              {standings.map((t, i) => (
                <div key={t.team}
                  className={`grid grid-cols-7 items-center py-2 px-2 rounded-lg mb-1 text-sm ${
                    i < 2 ? 'bg-green-500/10 border border-green-500/20' :
                    i === 2 ? 'bg-blue-500/10 border border-blue-500/20' :
                    'bg-white/3'
                  }`}
                >
                  <div className="col-span-3 flex items-center gap-2">
                    <span className="text-slate-500 text-xs w-4">{i + 1}</span>
                    <span>{t.flag}</span>
                    <span className="text-white font-medium text-xs truncate">{t.team}</span>
                  </div>
                  <span className="text-center text-slate-400">{(t.w || 0) + (t.d || 0) + (t.l || 0)}</span>
                  <span className={`text-center font-medium ${(t.gd || 0) > 0 ? 'text-green-400' : (t.gd || 0) < 0 ? 'text-red-400' : 'text-slate-400'}`}>
                    {(t.gd || 0) > 0 ? '+' : ''}{t.gd || 0}
                  </span>
                  <span className="text-center text-slate-400">{t.gf || 0}</span>
                  <span className="text-center font-black text-white">{t.points || 0}</span>
                </div>
              ))}
              <div className="mt-3 flex gap-2 text-xs">
                <span className="flex items-center gap-1 text-green-400"><span className="w-2 h-2 rounded-full bg-green-500" /> Clasificados</span>
                <span className="flex items-center gap-1 text-blue-400"><span className="w-2 h-2 rounded-full bg-blue-500" /> Posible 3ro</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function MatchCard({ match, isFinal }) {
  const isHomeWin = match.home_goals > match.away_goals
  const isAwayWin = match.away_goals > match.home_goals
  return (
    <div className={`p-3 rounded-xl border transition-colors ${
      isFinal ? 'bg-amber-500/10 border-amber-500/30' : 'bg-white/3 border-white/5'
    }`}>
      <div className="flex items-center justify-between gap-2">
        <div className={`flex items-center gap-1.5 flex-1 ${isHomeWin ? 'opacity-100' : 'opacity-60'}`}>
          <span className="text-lg">{match.home_flag}</span>
          <span className="text-white text-xs font-semibold truncate">{match.home}</span>
        </div>
        <div className="text-center shrink-0">
          <div className="text-white font-black text-sm">{match.home_goals} – {match.away_goals}</div>
          {match.extra_time && <div className="text-slate-500 text-xs">ET</div>}
        </div>
        <div className={`flex items-center gap-1.5 flex-1 justify-end ${isAwayWin ? 'opacity-100' : 'opacity-60'}`}>
          <span className="text-white text-xs font-semibold truncate">{match.away}</span>
          <span className="text-lg">{match.away_flag}</span>
        </div>
      </div>
      {match.winner && (
        <div className="mt-1.5 text-center">
          <span className="text-xs text-green-400 font-medium">→ {match.winner}</span>
        </div>
      )}
    </div>
  )
}

function ChampionPodium({ simulation }) {
  const champion = simulation.champion
  const runnerUp = simulation.runner_up
  const third = simulation.third_place_team
  const championFlag = simulation.champion_flag

  return (
    <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="text-center space-y-6">
      {/* Trophy */}
      <div className="glass-card p-10 border border-amber-500/30 glow-gold">
        <motion.div
          animate={{ rotate: [0, -5, 5, -3, 3, 0] }}
          transition={{ duration: 1, delay: 0.5 }}
          className="text-8xl mb-4"
        >
          🏆
        </motion.div>
        <div className="text-5xl mb-3">{championFlag}</div>
        <h2 className="text-4xl font-black gradient-text mb-1">{champion}</h2>
        <p className="text-slate-400 text-lg">Campeón del Mundo · FIFA World Cup 2026</p>

        <div className="flex justify-center gap-8 mt-6">
          {[
            { pos: '🥇', label: 'Campeón', team: champion, color: 'text-amber-400' },
            { pos: '🥈', label: 'Subcampeón', team: runnerUp, color: 'text-slate-300' },
            { pos: '🥉', label: 'Tercer Lugar', team: third, color: 'text-amber-700' },
          ].map(({ pos, label, team, color }) => (
            <div key={label} className="text-center">
              <div className="text-3xl mb-1">{pos}</div>
              <div className={`font-bold ${color}`}>{team}</div>
              <div className="text-slate-500 text-xs">{label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Final match detail */}
      {simulation.final?.matches?.[0] && (
        <div className="glass-card p-6">
          <h3 className="text-lg font-bold text-white mb-4 flex items-center justify-center gap-2">
            <Trophy size={18} className="text-amber-400" /> Gran Final
          </h3>
          <MatchCard match={simulation.final.matches[0]} isFinal={true} />
        </div>
      )}
    </motion.div>
  )
}
