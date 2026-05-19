import { Entity, PrimaryColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('alerts')
export class AlertEntity {
  @PrimaryColumn('uuid')
  id!: string;

  @Column({ name: 'device_id' })
  deviceId!: string;

  @Column({ type: 'varchar', length: 20 })
  severity!: string;

  @Column({ type: 'varchar', length: 30 })
  type!: string;

  @Column({ type: 'text' })
  message!: string;

  @CreateDateColumn({ type: 'timestamptz' })
  timestamp!: Date;

  @Column({ type: 'boolean', default: false })
  acknowledged!: boolean;

  @Column({ type: 'jsonb', nullable: true })
  metadata!: Record<string, unknown> | null;
}
