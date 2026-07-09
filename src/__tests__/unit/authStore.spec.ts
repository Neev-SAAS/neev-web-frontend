import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useAuthStore } from '@/stores/auth'
import axios from 'axios'

// Mock axios globally for store tests
vi.mock('axios', () => {
  return {
    default: {
      get: vi.fn(() => Promise.resolve({ data: {} })),
      post: vi.fn(() => Promise.resolve({ data: {} })),
      put: vi.fn(() => Promise.resolve({ data: {} })),
      defaults: {
        withCredentials: true
      },
      interceptors: {
        request: { use: vi.fn(), eject: vi.fn() },
        response: { use: vi.fn(), eject: vi.fn() }
      }
    }
  }
})

describe('auth Pinia Store unit tests', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    vi.stubGlobal('document', {
      cookie: ''
    })
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('should initialize with empty profile values and false logged in state', () => {
    const auth = useAuthStore()
    expect(auth.firstName).toBe('')
    expect(auth.lastName).toBe('')
    expect(auth.email).toBe('')
    expect(auth.isLoggedInState).toBe(false)
    expect(auth.fullName).toBe(' ')
  })

  describe('login', () => {
    it('should set isLoggedInState and call extractAndSetUserDetails', () => {
      const auth = useAuthStore()
      
      const payloadObj = { given_name: 'John', family_name: 'Doe', email: 'john.doe@test.com' }
      const payloadBase64 = window.btoa(JSON.stringify(payloadObj))
      const token = `header.${payloadBase64}.signature`

      auth.login(token)

      expect(auth.isLoggedInState).toBe(true)
      expect(auth.firstName).toBe('John')
      expect(auth.lastName).toBe('Doe')
      expect(auth.email).toBe('john.doe@test.com')
      expect(auth.fullName).toBe('John Doe')
      expect(localStorage.getItem('is_logged_in')).toBe('true')
    })
  })

  describe('logout', () => {
    it('should clear all store and localStorage properties', () => {
      const auth = useAuthStore()
      
      auth.firstName = 'Alice'
      auth.lastName = 'Smith'
      auth.email = 'alice@test.com'
      auth.isLoggedInState = true
      
      auth.logout()

      expect(auth.firstName).toBe('')
      expect(auth.lastName).toBe('')
      expect(auth.email).toBe('')
      expect(auth.isLoggedInState).toBe(false)
      expect(localStorage.getItem('is_logged_in')).toBeNull()
    })
  })

  describe('checkAuthentication', () => {
    it('should return true for a valid, non-expired token', () => {
      const auth = useAuthStore()
      const futureExpiry = Math.floor(Date.now() / 1000) + 3600 // 1 hour in the future
      const payloadObj = { given_name: 'Bob', exp: futureExpiry }
      const payloadBase64 = window.btoa(JSON.stringify(payloadObj))
      const token = `header.${payloadBase64}.signature`

      // Store token in localStorage
      localStorage.setItem('access_token', token)

      const isAuthenticated = auth.checkAuthentication()
      
      expect(isAuthenticated).toBe(true)
      expect(auth.isLoggedInState).toBe(true)
      expect(auth.firstName).toBe('Bob')
    })

    it('should return false and log out for an expired token', () => {
      const auth = useAuthStore()
      const pastExpiry = Math.floor(Date.now() / 1000) - 3600 // 1 hour in the past
      const payloadObj = { given_name: 'ExpiredBob', exp: pastExpiry }
      const payloadBase64 = window.btoa(JSON.stringify(payloadObj))
      const token = `header.${payloadBase64}.signature`

      localStorage.setItem('access_token', token)
      auth.isLoggedInState = true

      const isAuthenticated = auth.checkAuthentication()
      
      expect(isAuthenticated).toBe(false)
      expect(auth.isLoggedInState).toBe(false)
      expect(auth.firstName).toBe('')
    })
  })

  describe('fetchUserProfile', () => {
    it('should fetch details from API and update store', async () => {
      const auth = useAuthStore()
      const mockProfileData = {
        given_name: 'API_First',
        family_name: 'API_Last',
        email: 'api@example.com'
      }
      
      // Setup axios mock to return specific profile
      vi.mocked(axios.get).mockResolvedValueOnce({ data: mockProfileData })

      await auth.fetchUserProfile()

      expect(auth.firstName).toBe('API_First')
      expect(auth.lastName).toBe('API_Last')
      expect(auth.email).toBe('api@example.com')
    })
  })
})
