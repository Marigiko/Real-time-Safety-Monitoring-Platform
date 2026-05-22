export interface TelemetryReadingProps {
  id: string
  deviceId: string
  timestamp: string
  temperature: number
  voltage: number
  pressure: number
  humidity: number
  rawData: Record<string, unknown>
}

export class TelemetryReading {
  private readonly props: TelemetryReadingProps

  constructor(props: TelemetryReadingProps) {
    this.validate(props)
    this.props = props
  }

  private validate(props: TelemetryReadingProps): void {
    if (!props.id || typeof props.id !== 'string') {
      throw new Error('TelemetryReading: id is required and must be a string')
    }
    if (!props.deviceId || typeof props.deviceId !== 'string') {
      throw new Error('TelemetryReading: deviceId is required and must be a string')
    }
    if (!props.timestamp || typeof props.timestamp !== 'string') {
      throw new Error('TelemetryReading: timestamp is required and must be a string')
    }
    if (typeof props.temperature !== 'number' || isNaN(props.temperature)) {
      throw new Error('TelemetryReading: temperature is required and must be a number')
    }
    if (typeof props.voltage !== 'number' || isNaN(props.voltage)) {
      throw new Error('TelemetryReading: voltage is required and must be a number')
    }
    if (typeof props.pressure !== 'number' || isNaN(props.pressure)) {
      throw new Error('TelemetryReading: pressure is required and must be a number')
    }
    if (typeof props.humidity !== 'number' || isNaN(props.humidity)) {
      throw new Error('TelemetryReading: humidity is required and must be a number')
    }
  }

  get id(): string {
    return this.props.id
  }

  get deviceId(): string {
    return this.props.deviceId
  }

  get timestamp(): string {
    return this.props.timestamp
  }

  get temperature(): number {
    return this.props.temperature
  }

  get voltage(): number {
    return this.props.voltage
  }

  get pressure(): number {
    return this.props.pressure
  }

  get humidity(): number {
    return this.props.humidity
  }

  get rawData(): Record<string, unknown> {
    return { ...this.props.rawData }
  }

  get isCritical(): boolean {
    return this.props.temperature > 80
  }

  get isWarning(): boolean {
    return this.props.temperature > 60 && !this.isCritical
  }

  get isNormal(): boolean {
    return !this.isCritical && !this.isWarning
  }

  toJSON(): TelemetryReadingProps {
    return { ...this.props }
  }

  static fromJSON(json: TelemetryReadingProps): TelemetryReading {
    return new TelemetryReading(json)
  }

  static fromAPIResponse(data: Record<string, unknown>): TelemetryReading {
    const readings = (data.payload as Record<string, unknown> | undefined) ?? data
    return new TelemetryReading({
      id: String(data.id ?? ''),
      deviceId: String(data.deviceId ?? data.device_id ?? ''),
      timestamp: String(data.timestamp ?? ''),
      temperature: Number(readings.temperature ?? 0),
      voltage: Number(readings.voltage ?? 0),
      pressure: Number(readings.pressure ?? 0),
      humidity: Number(readings.humidity ?? 0),
      rawData: data as Record<string, unknown>,
    })
  }
}
