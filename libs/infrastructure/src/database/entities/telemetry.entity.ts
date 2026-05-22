import { Entity, PrimaryColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('telemetry_readings')
export class TelemetryEntity {
  @PrimaryColumn('uuid')
  id!: string;

  @Column()
  deviceId!: string;

  @CreateDateColumn({ type: 'timestamptz' })
  timestamp!: Date;

  @Column({ type: 'jsonb' })
  readings!: Record<string, unknown>;

  @Column({ type: 'text' })
  rawPayload!: string;
}
