import { trace, metrics, type Tracer, type Meter } from '@opentelemetry/api'
import { logs, type Logger, SeverityNumber } from '@opentelemetry/api-logs'
import { WebTracerProvider } from '@opentelemetry/sdk-trace-web'
import { SimpleSpanProcessor, ConsoleSpanExporter } from '@opentelemetry/sdk-trace-base'
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http'
import { MeterProvider, PeriodicExportingMetricReader, ConsoleMetricExporter } from '@opentelemetry/sdk-metrics'
import { OTLPMetricExporter } from '@opentelemetry/exporter-metrics-otlp-http'
import { LoggerProvider, SimpleLogRecordProcessor, ConsoleLogRecordExporter } from '@opentelemetry/sdk-logs'
import { OTLPLogExporter } from '@opentelemetry/exporter-logs-otlp-http'
import { resourceFromAttributes } from '@opentelemetry/resources'
import { registerInstrumentations } from '@opentelemetry/instrumentation'
import { FetchInstrumentation } from '@opentelemetry/instrumentation-fetch'
import { XMLHttpRequestInstrumentation } from '@opentelemetry/instrumentation-xml-http-request'

const SERVICE_NAME = 'neev-web-frontend'
const SERVICE_VERSION = '1.0.0'

// 1. Define shared resources
const resource = resourceFromAttributes({
  'service.name': SERVICE_NAME,
  'service.version': SERVICE_VERSION,
  'environment': ((import.meta as any).env?.MODE || 'development'),
})

let isInitialized = false

// Keep instances available for custom instrumentation
let tracer: Tracer | null = null
let meter: Meter | null = null
let logger: Logger | null = null

export function initOpenTelemetry() {
  if (isInitialized) return
  isInitialized = true

  const metaEnv = (import.meta as any).env || {}
  const otlpEndpoint = metaEnv.VITE_OTEL_EXPORTER_OTLP_ENDPOINT

  // --- 1. SETUP TRACING ---
  const spanProcessors = [
    new SimpleSpanProcessor(new ConsoleSpanExporter())
  ]

  if (otlpEndpoint) {
    const traceExporter = new OTLPTraceExporter({
      url: `${otlpEndpoint}/v1/traces`,
    })
    spanProcessors.push(new SimpleSpanProcessor(traceExporter))
  }

  const tracerProvider = new WebTracerProvider({
    resource,
    spanProcessors,
  })

  // Register globally
  tracerProvider.register()
  tracer = trace.getTracer(SERVICE_NAME, SERVICE_VERSION)

  // --- 2. SETUP METRICS ---
  const metricReaders = []

  // Console reader for visibility
  metricReaders.push(
    new PeriodicExportingMetricReader({
      exporter: new ConsoleMetricExporter(),
      exportIntervalMillis: 30000, // Export every 30 seconds
    })
  )

  if (otlpEndpoint) {
    metricReaders.push(
      new PeriodicExportingMetricReader({
        exporter: new OTLPMetricExporter({
          url: `${otlpEndpoint}/v1/metrics`,
        }),
        exportIntervalMillis: 10000, // Export every 10 seconds to OTLP collector
      })
    )
  }

  const meterProvider = new MeterProvider({
    resource,
    readers: metricReaders,
  })

  metrics.setGlobalMeterProvider(meterProvider)
  meter = metrics.getMeter(SERVICE_NAME, SERVICE_VERSION)

  // --- 3. SETUP LOGGING ---
  const logRecordProcessors = [
    new SimpleLogRecordProcessor({
      exporter: new ConsoleLogRecordExporter()
    })
  ]

  if (otlpEndpoint) {
    const logExporter = new OTLPLogExporter({
      url: `${otlpEndpoint}/v1/logs`,
    })
    logRecordProcessors.push(
      new SimpleLogRecordProcessor({
        exporter: logExporter
      })
    )
  }

  const loggerProvider = new LoggerProvider({
    resource,
    processors: logRecordProcessors,
  })

  logs.setGlobalLoggerProvider(loggerProvider)
  logger = logs.getLogger(SERVICE_NAME, SERVICE_VERSION)

  // --- 4. AUTO-INSTRUMENTATION ---
  registerInstrumentations({
    instrumentations: [
      new FetchInstrumentation({
        clearTimingResources: true,
        ignoreUrls: [/hot-update/, /__vite_ping/],
      }),
      new XMLHttpRequestInstrumentation({
        ignoreUrls: [/hot-update/, /__vite_ping/],
      }),
    ],
  })

  // Record a startup log entry
  logInfo('OpenTelemetry fully initialized', { service: SERVICE_NAME, version: SERVICE_VERSION })
}

// --- TELEMETRY HELPER METHODS ---

export function getTracer(): Tracer {
  if (!tracer) {
    tracer = trace.getTracer(SERVICE_NAME, SERVICE_VERSION)
  }
  return tracer
}

export function getMeter(): Meter {
  if (!meter) {
    meter = metrics.getMeter(SERVICE_NAME, SERVICE_VERSION)
  }
  return meter
}

export function getLogger(): Logger {
  if (!logger) {
    logger = logs.getLogger(SERVICE_NAME, SERVICE_VERSION)
  }
  return logger
}

/**
 * Record a trace span for a function execution
 */
export async function trackSpan<T>(name: string, fn: (span: any) => Promise<T> | T, attributes?: Record<string, any>): Promise<T> {
  const activeTracer = getTracer()
  return activeTracer.startActiveSpan(name, async (span) => {
    if (attributes) {
      span.setAttributes(attributes)
    }
    try {
      const result = await fn(span)
      span.setStatus({ code: 1 }) // Ok
      return result
    } catch (error: any) {
      span.setStatus({ code: 2, message: error.message }) // Error
      span.recordException(error)
      throw error
    } finally {
      span.end()
    }
  })
}

/**
 * Log message helpers
 */
export function logInfo(message: string, attributes?: Record<string, any>) {
  try {
    const activeLogger = getLogger()
    activeLogger.emit({
      severityNumber: SeverityNumber.INFO,
      severityText: 'INFO',
      body: message,
      attributes,
    })
  } catch (err) {
    console.warn('Telemetry logger emit failed:', err)
  }
}

export function logWarn(message: string, attributes?: Record<string, any>) {
  try {
    const activeLogger = getLogger()
    activeLogger.emit({
      severityNumber: SeverityNumber.WARN,
      severityText: 'WARN',
      body: message,
      attributes,
    })
  } catch (err) {
    console.warn('Telemetry logger emit failed:', err)
  }
}

export function logError(message: string, error?: any, attributes?: Record<string, any>) {
  try {
    const activeLogger = getLogger()
    const mergedAttributes = {
      ...attributes,
      ...(error && {
        'error.type': error.name || 'Error',
        'error.message': error.message || String(error),
        'error.stack': error.stack || '',
      }),
    }
    activeLogger.emit({
      severityNumber: SeverityNumber.ERROR,
      severityText: 'ERROR',
      body: message,
      attributes: mergedAttributes,
    })
  } catch (err) {
    console.warn('Telemetry logger emit failed:', err)
  }
}

/**
 * Metrics record helpers
 */
const counters: Record<string, any> = {}

export function incrementCounter(name: string, value: number = 1, description?: string, attributes?: Record<string, any>) {
  try {
    const activeMeter = getMeter()
    if (!counters[name]) {
      counters[name] = activeMeter.createCounter(name, { description })
    }
    counters[name].add(value, attributes)
  } catch (err) {
    console.warn('Telemetry counter record failed:', err)
  }
}
