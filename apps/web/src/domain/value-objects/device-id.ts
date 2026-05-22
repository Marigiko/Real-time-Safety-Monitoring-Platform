export class DeviceId {
  private readonly value: string

  constructor(value: string) {
    const trimmed = value.trim()
    if (!trimmed) {
      throw new Error('DeviceId cannot be empty')
    }
    if (trimmed.length > 128) {
      throw new Error('DeviceId must be 128 characters or less')
    }
    this.value = trimmed
  }

  get raw(): string {
    return this.value
  }

  equals(other: DeviceId): boolean {
    return this.value === other.value
  }

  toString(): string {
    return this.value
  }
}
