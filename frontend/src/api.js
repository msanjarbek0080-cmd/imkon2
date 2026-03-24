import axios from 'axios'

// Vercel deployment uchun optimallashgan
const getAPIUrl = () => {
    const prodUrl =
        import.meta.env.VITE_API_URL
    if (prodUrl) return prodUrl

    // Vercel da automatic API routing ishlatamiz
    if (window.location.hostname !== 'localhost') {
        return window.location.origin
    }

    return 'http://localhost:8000'
}

const api = axios.create({
    baseURL: getAPIUrl(),
})

api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token')
    if (token) {
        config.headers.Authorization = `Bearer ${token}`
    }
    return config
})

export default api