import axios from 'axios'

const BASE_URL = '/api'

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 60000,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const msg = err.response?.data?.error || err.message || 'Error de conexión'
    return Promise.reject(new Error(msg))
  }
)

export const getTeams = (params = {}) => api.get('/teams', { params })
export const getTeam = (name) => api.get(`/teams/${encodeURIComponent(name)}`)
export const predictMatch = (homeTeam, awayTeam) =>
  api.post('/predict', { home_team: homeTeam, away_team: awayTeam })
export const getStats = () => api.get('/stats')
export const simulateWorldCup = () => api.get('/simulate-worldcup')
export const getModelAccuracy = () => api.get('/model-accuracy')
export const getHistory = () => api.get('/history')
export const deletePrediction = (id) => api.delete(`/history/${id}`)
export const getFavorites = () => api.get('/favorites')
export const addFavorite = (teamName) => api.post('/favorites', { team_name: teamName })
export const removeFavorite = (teamName) => api.delete(`/favorites/${teamName}`)
export const getNews = () => api.get('/news')
export const getHealth = () => api.get('/health')
export const retrainModel = () => api.post('/retrain')

export default api
