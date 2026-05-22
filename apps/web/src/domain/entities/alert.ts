export type Severity = 'CRITICAL' | 'WARNING' | 'INFO'

export interface AlertProps {
  id: string
  deviceId: string
  severity: Severity
  message: string
  timestamp: string
  acknowledged: boolean
  metadata: Record<string, unknown>
}

export class Alert {
  private readonly props: AlertProps

  constructor(props: AlertProps) {
    this.validate(props)
    this.props = props
  }

  private validate(props: AlertProps): void {
    if (!props.id || typeof props.id !== 'string') {
      throw new Error('Alert: id is required and must be a string')
    }
    if (!props.deviceId || typeof props.deviceId !== 'string') {
      throw new Error('Alert: deviceId is required and must be a string')
    }
    if (!props.severity || !['CRITICAL', 'WARNING', 'INFO'].includes(props.severity)) {
      throw new Error('Alert: severity must be CRITICAL, WARNING, or INFO')
    }
    if (!props.message || typeof props.message !== 'string') {
      throw new Error('Alert: message is required and must be a string')
    }
    if (!props.timestamp || typeof props.timestamp !== 'string') {
      throw new Error('Alert: timestamp is required and must be a string')
    }
    if (typeof props.acknowledged !== 'boolean') {
      throw new Error('Alert: acknowledged is required and must be a boolean')
    }
  }

  get id(): string {
    return this.props.id
  }

  get deviceId(): string {
    return this.props.deviceId
  }

  get severity(): Severity {
    return this.props.severity
  }

  get message(): string {
    return this.props.message
  }

  get timestamp(): string {
    return this.props.timestamp
  }

  get acknowledged(): boolean {
    return this.props.acknowledged
  }

  get metadata(): Record<string, unknown> {
    return { ...this.props.metadata }
  }

  acknowledge(): Alert {
    if (this.props.acknowledged) return this
    return new Alert({ ...this.props, acknowledged: true })
  }

  toJSON(): AlertProps {
    return { ...this.props }
  }

  static fromJSON(json: AlertProps): Alert {
    return new Alert(json)
  }

  static fromAPIResponse(data: Record<string, unknown>): Alert {
    return new Alert({
      id: String(data.id ?? ''),
      deviceId: String(data.deviceId ?? data.device_id ?? ''),
      severity: (data.severity as Severity) ?? 'INFO',
      message: String(data.message ?? ''),
      timestamp: String(data.timestamp ?? ''),
      acknowledged: Boolean(data.acknowledged ?? false),
      metadata: (data.metadata ?? {}) as Record<string, unknown>,
    })
  }
}
