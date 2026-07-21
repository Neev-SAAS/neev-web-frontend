import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import {
  initOpenTelemetry,
  getTracer,
  getMeter,
  getLogger,
  trackSpan,
  logInfo,
  logWarn,
  logError,
  incrementCounter
} from '@/lib/otel'

describe('OpenTelemetry Integration unit tests', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('exports all standard OpenTelemetry utilities and initialization functions', () => {
    expect(initOpenTelemetry).toBeTypeOf('function')
    expect(getTracer).toBeTypeOf('function')
    expect(getMeter).toBeTypeOf('function')
    expect(getLogger).toBeTypeOf('function')
    expect(trackSpan).toBeTypeOf('function')
    expect(logInfo).toBeTypeOf('function')
    expect(logWarn).toBeTypeOf('function')
    expect(logError).toBeTypeOf('function')
    expect(incrementCounter).toBeTypeOf('function')
  })

  it('can initialize OpenTelemetry without throwing any errors', () => {
    expect(() => initOpenTelemetry()).not.toThrow()
  })

  it('returns valid Tracer, Meter, and Logger instances', () => {
    initOpenTelemetry()
    const tracer = getTracer()
    const meter = getMeter()
    const logger = getLogger()

    expect(tracer).toBeDefined()
    expect(meter).toBeDefined()
    expect(logger).toBeDefined()
  })

  it('can run trackSpan helper synchronously or asynchronously and return values', async () => {
    initOpenTelemetry()
    const result = await trackSpan('test.span', () => {
      return 42
    }, { testAttr: 'yes' })

    expect(result).toBe(42)
  })

  it('can execute logging helpers without throwing', () => {
    initOpenTelemetry()
    expect(() => logInfo('test info message', { count: 1 })).not.toThrow()
    expect(() => logWarn('test warn message', { warning: true })).not.toThrow()
    expect(() => logError('test error message', new Error('Something failed'), { critical: false })).not.toThrow()
  })

  it('can execute counter increments without throwing', () => {
    initOpenTelemetry()
    expect(() => incrementCounter('test_counter', 1, 'description', { app: 'vue' })).not.toThrow()
    expect(() => incrementCounter('test_counter', 5, 'description', { app: 'vue' })).not.toThrow()
  })
})
