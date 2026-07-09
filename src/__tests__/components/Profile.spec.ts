import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import Profile from '@/views/dashboard/Profile.vue'
import { useAuthStore } from '@/stores/auth'
import axios from 'axios'

// Helper to flush all pending microtasks and timers
const flushPromises = () => new Promise(resolve => setTimeout(resolve, 50))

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

// Mock vue-router
vi.mock('vue-router', () => ({
  useRoute: () => ({
    query: {}
  }),
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn()
  }),
  RouterLink: {
    template: '<a><slot /></a>'
  }
}))

// Mock axios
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

// Global stubs to flatten Radix Tabs so all inputs are mounted and testable
const globalTabsStubs = {
  RouterLink: true,
  Tabs: {
    template: '<div class="test-tabs"><slot /></div>'
  },
  TabsList: {
    template: '<div class="test-tabs-list"><slot /></div>'
  },
  TabsTrigger: {
    template: '<button class="test-tabs-trigger"><slot /></button>'
  },
  TabsContent: {
    template: '<div class="test-tabs-content"><slot /></div>'
  }
}

describe('Profile.vue component tests', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    vi.clearAllMocks()
    
    // Set authenticated user in auth store
    const auth = useAuthStore()
    auth.firstName = 'Jane'
    auth.lastName = 'Doe'
    auth.email = 'jane.doe@enterprise.com'
    auth.isLoggedInState = true
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('renders profile title and tabs correctly', async () => {
    const wrapper = mount(Profile, {
      global: {
        stubs: globalTabsStubs
      }
    })
    await flushPromises()
    await wrapper.vm.$nextTick()
    
    expect(wrapper.find('h2').text()).toBe('Profile Settings')
    expect(wrapper.text()).toContain('General')
    expect(wrapper.text()).toContain('Security')
    expect(wrapper.text()).toContain('Notifications')
  })

  it('pre-populates first name, last name, and email fields from store', async () => {
    const wrapper = mount(Profile, {
      global: {
        stubs: globalTabsStubs
      }
    })
    await flushPromises()
    await wrapper.vm.$nextTick()
    
    const fnInput = wrapper.find('#firstName')
    const lnInput = wrapper.find('#lastName')
    const emailInput = wrapper.find('#email')

    expect(fnInput.exists()).toBe(true)
    expect((fnInput.element as HTMLInputElement).value).toBe('Jane')
    expect((lnInput.element as HTMLInputElement).value).toBe('Doe')
    expect((emailInput.element as HTMLInputElement).value).toBe('jane.doe@enterprise.com')
  })

  it('shows validation errors in General form on clearing required inputs', async () => {
    const wrapper = mount(Profile, {
      global: {
        stubs: globalTabsStubs
      }
    })
    await flushPromises()
    await wrapper.vm.$nextTick()
    
    const emailInput = wrapper.find('#email')
    await emailInput.setValue('')
    
    // Submit General Form
    await wrapper.find('form').trigger('submit.prevent')
    
    await flushPromises()
    await wrapper.vm.$nextTick()
    
    expect(wrapper.text()).toContain('Email is required')
  })

  it('calculates password strength meter and criteria checklists dynamically', async () => {
    const wrapper = mount(Profile, {
      global: {
        stubs: globalTabsStubs
      }
    })
    await flushPromises()
    await wrapper.vm.$nextTick()
    
    // Since stubs flattened the tabs, #newPassword is mounted directly
    const newPwdInput = wrapper.find('#newPassword')
    expect(newPwdInput.exists()).toBe(true)
    
    // Initially weak/empty
    expect(wrapper.text()).toContain('Empty')
    
    // Set a password with only uppercase/lowercase letters (no number/special character, short length)
    await newPwdInput.setValue('Short')
    await flushPromises()
    await wrapper.vm.$nextTick()
    
    expect(wrapper.text()).not.toContain('Empty')
    expect(wrapper.text()).toContain('Weak')
    
    // Set strong password
    await newPwdInput.setValue('SuperSecret123!')
    await flushPromises()
    await wrapper.vm.$nextTick()
    
    expect(wrapper.text()).toContain('Strong')
  })
})
