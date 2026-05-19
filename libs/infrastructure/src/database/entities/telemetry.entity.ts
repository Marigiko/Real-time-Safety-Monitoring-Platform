import { Entity, PrimaryColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('telemetry_readings')
export class TelemetryEntity {
  @PrimaryColumn('uuid')
  id!: string;

  @Column({ name: 'device_id' })
  deviceId!: string;

  @CreateDateColumn({ type: 'timestamptz' })
  timestamp!: Date;

  @Column({ type: 'jsonb' })
  readings!: Record<string, unknown>;

  @Column({ name: 'raw_payload', type: 'text' })
  rawPayload!: string;
}
