import { Injectable } from '@nestjs/common';
import { DataSource, Repository } from 'typeorm';
import { TelemetryEntity as TelemetryOrmEntity } from './entities/telemetry.entity';
import { TelemetryEntity, TelemetryRepository as ITelemetryRepository } from '@rtsp/domain';

@Injectable()
export class TelemetryRepository implements ITelemetryRepository {
  private repo: Repository<TelemetryOrmEntity>;

  constructor(private readonly dataSource: DataSource) {
    this.repo = this.dataSource.getRepository(TelemetryOrmEntity);
  }

  async save(telemetry: TelemetryEntity): Promise<void> {
    const entity = new TelemetryOrmEntity();
    entity.id = telemetry.id;
    entity.deviceId = telemetry.deviceId;
    entity.timestamp = telemetry.timestamp;
    entity.readings = telemetry.payload as unknown as Record<string, unknown>;
    entity.rawPayload = telemetry.rawPayload;
    await this.repo.save(entity);
  }

  async findByDeviceId(deviceId: string, limit = 100): Promise<TelemetryEntity[]> {
    const entities = await this.repo.find({
      where: { deviceId },
      order: { timestamp: 'DESC' },
      take: limit,
    });
    return entities.map(this.toDomain);
  }

  async findByTimeRange(start: Date, end: Date): Promise<TelemetryEntity[]> {
    const entities = await this.repo
      .createQueryBuilder('telemetry')
      .where('telemetry.timestamp BETWEEN :start AND :end', { start, end })
      .orderBy('telemetry.timestamp', 'ASC')
      .getMany();
    return entities.map(this.toDomain);
  }

  async findAll(limit = 1000): Promise<TelemetryEntity[]> {
    const entities = await this.repo.find({
      order: { timestamp: 'DESC' },
      take: limit,
    });
    return entities.map(this.toDomain);
  }

  async findById(id: string): Promise<TelemetryEntity | null> {
    const entity = await this.repo.findOne({ where: { id } });
    return entity ? this.toDomain(entity) : null;
  }

  private toDomain(entity: TelemetryOrmEntity): TelemetryEntity {
    return {
      id: entity.id,
      deviceId: entity.deviceId,
      timestamp: entity.timestamp,
      payload: entity.readings as unknown as TelemetryEntity['payload'],
      rawPayload: entity.rawPayload,
    };
  }
}