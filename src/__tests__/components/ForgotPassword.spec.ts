import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import ForgotPassword from '@/views/auth/ForgotPassword.vue'
import axios from 'axios'

// Helper to flush all pending microtasks and timers
const flushPromises = () => new Promise(resolve => setTimeout(resolve, 50))

// Mock vue-router
const pushMock = vi.fn()
vi.mock('vue-router', () => ({
  useRoute: () => ({
    query: {}
  }),
  useRouter: () => ({
    push: pushMock
  }),
  RouterLink: {
    template: '<a><slot /></a>'
  }
}))

// Mock axios
vi.mock('axios', () => {
  return {
    default: {
      post: vi.fn(() => Promise.resolve({ data: { success: true } })),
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

describe('ForgotPassword.vue component tests', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('renders input fields and reset password button correctly', () => {
    const wrapper = mount(ForgotPassword, {
      global: {
        stubs: {
          RouterLink: true
        }
      }
    })

    expect(wrapper.find('h1').text()).toBe('Forgot password?')
    expect(wrapper.find('label[for="email"]').text()).toContain('Email Address')
    expect(wrapper.find('button[type="submit"]').text()).toBe('Reset Password')
  })

  it('validates fields and shows error messages on empty submission', async () => {
    const wrapper = mount(ForgotPassword, {
      global: {
        stubs: {
          RouterLink: true
        }
      }
    })

    // Submit form empty
    await wrapper.find('form').trigger('submit.prevent')

    await flushPromises()
    await wrapper.vm.$nextTick()

    expect(wrapper.text()).toContain('Email is required')
  })

  it('shows invalid email validation error', async () => {
    const wrapper = mount(ForgotPassword, {
      global: {
        stubs: {
          RouterLink: true
        }
      }
    })

    await wrapper.find('#email').setValue('not-an-email')
    await wrapper.find('form').trigger('submit.prevent')

    await flushPromises()
    await wrapper.vm.$nextTick()

    expect(wrapper.text()).toContain('Please enter a valid email address')
  })

  it('submits correctly with a valid email and shows the success screen', async () => {
    const wrapper = mount(ForgotPassword, {
      global: {
        stubs: {
          RouterLink: true
        }
      }
    })

    await wrapper.find('#email').setValue('user@example.com')

    vi.mocked(axios.post).mockResolvedValueOnce({
      data: { success: true }
    })

    await wrapper.find('form').trigger('submit.prevent')

    await flushPromises()
    await wrapper.vm.$nextTick()

    // Verify API call
    expect(axios.post).toHaveBeenCalledWith('/api/auth/reset-password', {
      email: 'user@example.com'
    })

    // Check successful state UI change
    expect(wrapper.find('h1').text()).toBe('Check your email')
    expect(wrapper.text()).toContain('We have sent a secure password reset link to user@example.com')
  })

  it('displays API error toast when reset password API returns error', async () => {
    const wrapper = mount(ForgotPassword, {
      global: {
        stubs: {
          RouterLink: true
        }
      }
    })

    await wrapper.find('#email').setValue('user@example.com')

    // Mock API failure
    vi.mocked(axios.post).mockRejectedValueOnce({
      response: {
        data: { message: 'We could not find an account with that email' }
      }
    })

    await wrapper.find('form').trigger('submit.prevent')

    await flushPromises()
    await wrapper.vm.$nextTick()

    // Verify error toast is shown
    expect(wrapper.text()).toContain('We could not find an account with that email')
  })
})