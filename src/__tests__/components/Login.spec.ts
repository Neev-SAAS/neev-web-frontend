import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import Login from '@/views/auth/Login.vue'
import axios from 'axios'

// Helper to flush all pending microtasks and timers
const flushPromises = () => new Promise(resolve => setTimeout(resolve, 50))

// Mock vue-router
const pushMock = vi.fn()
const replaceMock = vi.fn()
vi.mock('vue-router', () => ({
  useRoute: () => ({
    query: {}
  }),
  useRouter: () => ({
    push: pushMock,
    replace: replaceMock
  }),
  RouterLink: {
    template: '<a><slot /></a>'
  }
}))

// Mock axios
vi.mock('axios', () => {
  return {
    default: {
      get: vi.fn(() => Promise.resolve({ data: {} })),
      post: vi.fn(() => Promise.resolve({ data: { token: 'mock_token' } })),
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

describe('Login.vue component tests', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('renders input fields and submit button correctly', () => {
    const wrapper = mount(Login, {
      global: {
        stubs: {
          RouterLink: true
        }
      }
    })
    
    expect(wrapper.find('h1').text()).toBe('Welcome back')
    expect(wrapper.find('label[for="email"]').text()).toContain('Email')
    expect(wrapper.find('label[for="password"]').text()).toContain('Password')
    expect(wrapper.find('button[type="submit"]').text()).toBe('Sign In')
  })

  it('validates fields and shows error messages on empty submission', async () => {
    const wrapper = mount(Login, {
      global: {
        stubs: {
          RouterLink: true
        }
      }
    })
    
    // Submit the form
    await wrapper.find('form').trigger('submit.prevent')
    
    // Wait for vee-validate async validation
    await flushPromises()
    await wrapper.vm.$nextTick()

    // Assert email error
    expect(wrapper.text()).toContain('Email is required')
    expect(wrapper.text()).toContain('Password is required')
  })

  it('shows password length validation error', async () => {
    const wrapper = mount(Login, {
      global: {
        stubs: {
          RouterLink: true
        }
      }
    })
    
    // Set email and a short password
    await wrapper.find('#email').setValue('jane@example.com')
    await wrapper.find('#password').setValue('123')
    
    await wrapper.find('form').trigger('submit.prevent')
    
    await flushPromises()
    await wrapper.vm.$nextTick()
    
    expect(wrapper.text()).toContain('Password must be at least 6 characters')
  })

  it('submits correctly on valid inputs and navigates to dashboard', async () => {
    const wrapper = mount(Login, {
      global: {
        stubs: {
          RouterLink: true
        }
      }
    })
    
    // Set correct values
    await wrapper.find('#email').setValue('jane.doe@enterprise.com')
    await wrapper.find('#password').setValue('password123')
    
    // Setup axios mock resolve
    const mockToken = 'header.' + window.btoa(JSON.stringify({ given_name: 'Jane', family_name: 'Doe', email: 'jane.doe@enterprise.com' })) + '.signature'
    vi.mocked(axios.post).mockResolvedValueOnce({
      data: { token: mockToken }
    })
    
    await wrapper.find('form').trigger('submit.prevent')
    
    await flushPromises()
    await wrapper.vm.$nextTick()
    
    // Verify API was called
    expect(axios.post).toHaveBeenCalledWith('/api/auth/login', {
      email: 'jane.doe@enterprise.com',
      password: 'password123'
    })
    
    // Assert navigation happened to dashboard
    expect(pushMock).toHaveBeenCalledWith('/dashboard')
  })

  it('displays API error toast when login API returns error', async () => {
    const wrapper = mount(Login, {
      global: {
        stubs: {
          RouterLink: true
        }
      }
    })
    
    await wrapper.find('#email').setValue('jane.doe@enterprise.com')
    await wrapper.find('#password').setValue('password123')
    
    // Mock API failure
    vi.mocked(axios.post).mockRejectedValueOnce({
      response: {
        data: { message: 'Invalid credentials provided' }
      }
    })
    
    await wrapper.find('form').trigger('submit.prevent')
    
    await flushPromises()
    await wrapper.vm.$nextTick()
    
    // Verify toast error is shown
    expect(wrapper.text()).toContain('Invalid credentials provided')
  })
})
