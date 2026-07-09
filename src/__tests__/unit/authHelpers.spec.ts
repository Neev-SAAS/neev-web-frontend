import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { getCookie, decodeJwt, getAuthToken } from '@/lib/authHelpers'

describe('authHelpers unit tests', () => {
  beforeEach(() => {
    // Clear cookies & localStorage
    document.cookie = ''
    localStorage.clear()
    vi.stubGlobal('document', {
      cookie: ''
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('getCookie', () => {
    it('should retrieve existing cookies', () => {
      // Mock document.cookie
      vi.stubGlobal('document', {
        cookie: 'access_token=foo_token; other_cookie=bar'
      })
      expect(getCookie('access_token')).toBe('foo_token')
      expect(getCookie('other_cookie')).toBe('bar')
    })

    it('should return null for non-existing cookies', () => {
      vi.stubGlobal('document', {
        cookie: 'access_token=foo_token'
      })
      expect(getCookie('non_existent')).toBeNull()
    })

    it('should handle spaced cookies correctly', () => {
      vi.stubGlobal('document', {
        cookie: 'foo=bar; token=xyz  '
      })
      expect(getCookie('foo')).toBe('bar')
      expect(getCookie('token')).toBe('xyz  ')
    })
  })

  describe('decodeJwt', () => {
    it('should decode valid JWT payload correctly', () => {
      const payloadObj = { given_name: 'Himadri', email: 'himadri@example.com' }
      const payloadBase64 = window.btoa(JSON.stringify(payloadObj))
      const token = `header.${payloadBase64}.signature`
      
      const decoded = decodeJwt(token)
      expect(decoded).not.toBeNull()
      expect(decoded.given_name).toBe('Himadri')
      expect(decoded.email).toBe('himadri@example.com')
    })

    it('should return null for invalid or short JWT tokens', () => {
      expect(decodeJwt('')).toBeNull()
      expect(decodeJwt('invalid-format')).toBeNull()
    })

    it('should handle base64url characters like - and _', () => {
      // {"test": "value-with-dash_and_underscore"} -> eyJ0ZXN0IjoidmFsdWUtd2l0aC1kYXNoX2FuZF91bmRlcnNjb3JlIn0
      const payloadBase64 = 'eyJ0ZXN0IjoidmFsdWUtd2l0aC1kYXNoX2FuZF91bmRlcnNjb3JlIn0'
      const token = `header.${payloadBase64}.signature`
      const decoded = decodeJwt(token)
      expect(decoded).not.toBeNull()
      expect(decoded.test).toBe('value-with-dash_and_underscore')
    })
  })

  describe('getAuthToken', () => {
    it('should retrieve from localStorage access_token first', () => {
      localStorage.setItem('access_token', 'local_access_tok')
      vi.stubGlobal('document', {
        cookie: 'access_token=cookie_access_tok'
      })
      expect(getAuthToken()).toBe('local_access_tok')
    })

    it('should fallback to document cookies', () => {
      vi.stubGlobal('document', {
        cookie: 'id_token=cookie_id_tok'
      })
      expect(getAuthToken()).toBe('cookie_id_tok')
    })

    it('should handle and strip Bearer prefixes', () => {
      localStorage.setItem('access_token', 'Bearer real_token')
      expect(getAuthToken()).toBe('real_token')
      
      localStorage.setItem('access_token', 'bearer spaces_token')
      expect(getAuthToken()).toBe('spaces_token')
    })

    it('should handle and strip enclosing double quotes', () => {
      localStorage.setItem('access_token', '"quoted_token"')
      expect(getAuthToken()).toBe('quoted_token')
    })

    it('should return null if no token exists', () => {
      expect(getAuthToken()).toBeNull()
    })
  })
})
