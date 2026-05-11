import React, { useState, useEffect } from 'react'
import { Routes, Route } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import Navbar from './components/Navbar'
import Dashboard from './components/Dashboard'
import PredictionPage from './components/PredictionPage'
import WorldCupSimulator from './components/WorldCupSimulator'
import TeamStats from './components/TeamStats'
import ModelAccuracy from './components/ModelAccuracy'
import PredictionHistory from './components/PredictionHistory'
import { getHealth } from './api/api'

export default function App() {
  const [backendReady, setBackendReady] = useState(null)

  useEffect(() => {
    getHealth()
      .then(() => setBackendReady(true))
      .catch(() => setBackendReady(false))
  }, [])

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="pt-16">
        {backendReady === false && (
          <div className="fixed top-16 left-0 right-0 z-40 bg-red-900/90 text-red-200 text-center py-2 text-sm">
            ⚠️ Backend desconectado — inicia el servidor Flask en el puerto 5000
          </div>
        )}
        <AnimatePresence mode="wait">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/predict" element={<PredictionPage />} />
            <Route path="/simulator" element={<WorldCupSimulator />} />
            <Route path="/teams" element={<TeamStats />} />
            <Route path="/model" element={<ModelAccuracy />} />
            <Route path="/history" element={<PredictionHistory />} />
          </Routes>
        </AnimatePresence>
      </main>
    </div>
  )
}
