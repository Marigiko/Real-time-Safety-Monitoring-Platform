export type HealthStatusType = 'healthy' | 'unhealthy' | 'degraded'

export interface HealthCheckProps {
  status: HealthStatusType
  service: string
  timestamp: string
  details?: Record<string, unknown>
}

export interface HealthResponseProps {
  status: string
  checks: HealthCheckProps[]
  timestamp: string
}

export class HealthCheck {
  private readonly props: HealthCheckProps

  constructor(props: HealthCheckProps) {
    this.validate(props)
    this.props = props
  }

  private validate(props: HealthCheckProps): void {
    if (!props.service || typeof props.service !== 'string') {
      throw new Error('HealthCheck: service is required')
    }
    if (!props.status || !['healthy', 'unhealthy', 'degraded'].includes(props.status)) {
      throw new Error('HealthCheck: status must be healthy, unhealthy, or degraded')
    }
    if (!props.timestamp || typeof props.timestamp !== 'string') {
      throw new Error('HealthCheck: timestamp is required')
    }
  }

  get status(): HealthStatusType {
    return this.props.status
  }

  get service(): string {
    return this.props.service
  }

  get timestamp(): string {
    return this.props.timestamp
  }

  get details(): Record<string, unknown> | undefined {
    return this.props.details ? { ...this.props.details } : undefined
  }

  get isHealthy(): boolean {
    return this.props.status === 'healthy'
  }

  toJSON(): HealthCheckProps {
    return { ...this.props }
  }

  static fromJSON(json: HealthCheckProps): HealthCheck {
    return new HealthCheck(json)
  }

  static fromAPIResponse(data: Record<string, unknown>): HealthCheck {
    return new HealthCheck({
      status: (data.status as HealthStatusType) ?? 'unhealthy',
      service: String(data.service ?? ''),
      timestamp: String(data.timestamp ?? new Date().toISOString()),
      details: data.details as Record<string, unknown> | undefined,
    })
  }
}

export class HealthResponse {
  private readonly props: HealthResponseProps

  constructor(props: HealthResponseProps) {
    this.props = props
  }

  get status(): string {
    return this.props.status
  }

  get checks(): HealthCheck[] {
    return this.props.checks.map(c => HealthCheck.fromJSON(c))
  }

  get timestamp(): string {
    return this.props.timestamp
  }

  get isHealthy(): boolean {
    return this.props.status === 'healthy'
  }

  get unhealthyServices(): string[] {
    return this.props.checks
      .filter(c => c.status !== 'healthy')
      .map(c => c.service)
  }

  toJSON(): HealthResponseProps {
    return { ...this.props }
  }

  static fromAPIResponse(data: Record<string, unknown>): HealthResponse {
    const rawChecks = (Array.isArray(data.checks) ? data.checks : data.services) as Record<string, unknown>[] | undefined
    return new HealthResponse({
      status: String(data.status ?? 'unknown'),
      checks: rawChecks
        ? rawChecks.map((c: Record<string, unknown>) => HealthCheck.fromAPIResponse(c).toJSON())
        : [],
      timestamp: String(data.timestamp ?? new Date().toISOString()),
    })
  }
}
