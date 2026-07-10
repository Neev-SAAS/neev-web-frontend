import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import router from '@/router'
import { useAuthStore } from '@/stores/auth'
import axios from 'axios'

// Global test-controlled token value to isolate from virtual cookie jar quirks
let mockTokenValue: string | null = null

// Mock the authHelpers module to return our controlled token value
vi.mock('@/lib/authHelpers', async (importOriginal) => {
  const actual: any = await importOriginal()
  return {
    ...actual,
    getAuthToken: () => mockTokenValue
  }
})

// Helper to flush promises
const flushPromises = () => new Promise(resolve => setTimeout(resolve, 100))

// Mock intl-tel-input
vi.mock('intl-tel-input', () => {
  return {
    default: vi.fn(() => ({
      destroy: vi.fn(),
      getSelectedCountry: vi.fn(() => ({ dialCode: '1', iso2: 'us' })),
      getSelectedCountryData: vi.fn(() => ({ dialCode: '1', iso2: 'us' })),
      setNumber: vi.fn(),
      isValidNumber: vi.fn(() => true)
    }))
  }
})

// Mock axios globally for the E2E flow
vi.mock('axios', () => {
  return {
    default: {
      get: vi.fn(() => Promise.resolve({
        data: {
          firstName: 'Jane',
          lastName: 'Doe',
          email: 'jane.doe@enterprise.com',
          countryCode: '1',
          mobileNumber: '5551234567'
        }
      })),
      post: vi.fn(() => Promise.resolve({ data: { valid: true } })),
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

describe('End-to-End (E2E) Authentication and Navigation Flow', () => {
  let authStore: any

  beforeEach(async () => {
    setActivePinia(createPinia())
    localStorage.clear()
    mockTokenValue = null
    vi.clearAllMocks()
    
    authStore = useAuthStore()
    
    // Explicitly reset router to /login before each test for perfect isolation
    await router.push('/login')
    await flushPromises()
  })

  afterEach(() => {
    mockTokenValue = null
    vi.restoreAllMocks()
  })

  it('Flow 1: redirects unauthenticated user from /dashboard to /login', async () => {
    // Assert we start with no token and on /login
    expect(authStore.isLoggedInState).toBe(false)
    expect(router.currentRoute.value.path).toBe('/login')

    // Attempt to access protected dashboard route
    await router.push('/dashboard')
    await flushPromises()

    // Assert the route guard redirected us to /login
    expect(router.currentRoute.value.path).toBe('/login')
  })

  it('Flow 2: allows authenticated user to access /dashboard and redirects them from /login', async () => {
    // 1. Simulate authentication by setting a valid mock token
    const payloadObj = { given_name: 'E2E_Jane', family_name: 'E2E_Doe', email: 'e2e.jane@enterprise.com', exp: Math.floor(Date.now() / 1000) + 3600 }
    const payloadBase64 = window.btoa(JSON.stringify(payloadObj))
    const mockToken = `header.${payloadBase64}.signature`
    
    mockTokenValue = mockToken
    authStore.checkAuthentication()

    expect(authStore.isLoggedInState).toBe(true)
    expect(authStore.firstName).toBe('E2E_Jane')

    // 2. Navigate to protected dashboard
    await router.push('/dashboard')
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/dashboard')

    // 3. User shouldn't be able to visit /login while already logged in
    await router.push('/login')
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/dashboard')
  })

  it('Flow 3: updates user profile and correctly executes logout flow', async () => {
    // 1. Log in
    const payloadObj = { given_name: 'E2E_Jane', family_name: 'E2E_Doe', email: 'e2e.jane@enterprise.com', exp: Math.floor(Date.now() / 1000) + 3600 }
    const payloadBase64 = window.btoa(JSON.stringify(payloadObj))
    const mockToken = `header.${payloadBase64}.signature`
    
    mockTokenValue = mockToken
    authStore.checkAuthentication()
    expect(authStore.isLoggedInState).toBe(true)

    // 2. Access profile page
    await router.push('/profile')
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/profile')

    // 3. Simulate logging out
    authStore.logout()
    mockTokenValue = null // clear our reactive token mock
    authStore.checkAuthentication() // synchronize state

    expect(authStore.isLoggedInState).toBe(false)

    // 4. Navigate away from profile to another page (like /login)
    await router.push('/login')
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/login')

    // 5. Accessing profile should now run the guard and redirect back to /login
    await router.push('/profile')
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/login')
  })

  it('Flow 4: allows unauthenticated user to access /forgot-password but redirects authenticated user away', async () => {
    // 1. Unauthenticated state
    expect(authStore.isLoggedInState).toBe(false)
    await router.push('/forgot-password')
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/forgot-password')

    // Navigate to /login to ensure the next push is a real route change
    await router.push('/login')
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/login')

    // 2. Authenticate the user
    const payloadObj = { given_name: 'E2E_Jane', family_name: 'E2E_Doe', email: 'e2e.jane@enterprise.com', exp: Math.floor(Date.now() / 1000) + 3600 }
    const payloadBase64 = window.btoa(JSON.stringify(payloadObj))
    const mockToken = `header.${payloadBase64}.signature`
    
    mockTokenValue = mockToken
    authStore.checkAuthentication()
    expect(authStore.isLoggedInState).toBe(true)

    // 3. Authenticated user should be redirected to /dashboard when accessing /forgot-password
    await router.push('/forgot-password')
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/dashboard')
  })
})
