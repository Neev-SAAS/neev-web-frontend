import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import './index.css'
import axios from 'axios'
import { useAuthStore } from '@/stores/auth'
import { getAuthToken } from '@/lib/authHelpers'
import { initOpenTelemetry } from '@/lib/otel'

// Initialize OpenTelemetry
initOpenTelemetry()

// Set withCredentials for automatically accepting/sending cookies from/to the server
axios.defaults.withCredentials = true

// Global request interceptor to attach Bearer token in the headers for iframe-friendly authentication
axios.interceptors.request.use(
  (config) => {
    const token = getAuthToken()
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

const pinia = createPinia()
const app = createApp(App)

app.use(pinia)
app.use(router)

// Global response interceptor to handle expired sessions
axios.interceptors.response.use(
  (response) => {
    const authStore = useAuthStore()
    const url = response.config?.url || ''
    if (authStore.isLoggingOut || url.includes('/api/auth/logout')) {
      return response
    }

    // Check if the server returns 200 OK but with an error body indicating an invalid or expired session
    if (response.data && typeof response.data === 'object') {
      const data = response.data
      const errorMsg = data.error || data.message || ''
      if (
        typeof errorMsg === 'string' &&
        (errorMsg.toLowerCase().includes('invalid session') ||
         errorMsg.toLowerCase().includes('session expired') ||
         errorMsg.toLowerCase().includes('unauthorized') ||
         errorMsg.toLowerCase().includes('token expired'))
      ) {
        const wasLoggedIn = localStorage.getItem('is_logged_in') === 'true' || authStore.isLoggedInState
        authStore.logout()
        if (wasLoggedIn) {
          router.push('/login?expired=true')
        } else {
          router.push('/login')
        }
        return Promise.reject(new Error('Invalid session response from server.'))
      }
    }
    return response
  },
  (error) => {
    const authStore = useAuthStore()
    const url = error.config?.url || ''
    if (authStore.isLoggingOut || url.includes('/api/auth/logout')) {
      return Promise.reject(error)
    }

    let isInvalidSession = false

    if (error.response) {
      if (error.response.status === 401 || error.response.status === 403) {
        isInvalidSession = true
      } else if (error.response.data && typeof error.response.data === 'object') {
        const data = error.response.data
        const errorMsg = data.error || data.message || ''
        if (
          typeof errorMsg === 'string' &&
          (errorMsg.toLowerCase().includes('invalid session') ||
           errorMsg.toLowerCase().includes('session expired') ||
           errorMsg.toLowerCase().includes('unauthorized') ||
           errorMsg.toLowerCase().includes('token expired'))
        ) {
          isInvalidSession = true
        }
      }
    }

    if (isInvalidSession) {
      const wasLoggedIn = localStorage.getItem('is_logged_in') === 'true' || authStore.isLoggedInState
      authStore.logout()
      if (wasLoggedIn) {
        router.push('/login?expired=true')
      } else {
        router.push('/login')
      }
    }
    return Promise.reject(error)
  }
)

app.mount('#root')