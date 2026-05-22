export type Severity = 'CRITICAL' | 'WARNING' | 'INFO'

const SEVERITY_ORDER: Record<Severity, number> = {
  CRITICAL: 3,
  WARNING: 2,
  INFO: 1,
}

const SEVERITY_COLORS: Record<Severity, string> = {
  CRITICAL: '#EF4444',
  WARNING: '#F59E0B',
  INFO: '#3B82F6',
}

export class SeverityValue {
  private readonly value: Severity

  constructor(value: string) {
    const normalized = value.toUpperCase() as Severity
    if (!SEVERITY_ORDER[normalized]) {
      throw new Error(`Invalid severity: ${value}. Must be CRITICAL, WARNING, or INFO`)
    }
    this.value = normalized
  }

  get raw(): Severity {
    return this.value
  }

  get order(): number {
    return SEVERITY_ORDER[this.value]
  }

  get color(): string {
    return SEVERITY_COLORS[this.value]
  }

  get label(): string {
    return this.value
  }

  isCritical(): boolean {
    return this.value === 'CRITICAL'
  }

  isWarning(): boolean {
    return this.value === 'WARNING'
  }

  isInfo(): boolean {
    return this.value === 'INFO'
  }

  isAtLeast(other: SeverityValue): boolean {
    return this.order >= other.order
  }

  equals(other: SeverityValue): boolean {
    return this.value === other.value
  }

  toString(): string {
    return this.value
  }
}
