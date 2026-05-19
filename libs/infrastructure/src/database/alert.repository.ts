import { Injectable } from '@nestjs/common';
import { DataSource, Repository } from 'typeorm';
import { AlertEntity as AlertOrmEntity } from './entities/alert.entity';
import { AlertEntity, AlertRepository as IAlertRepository, AlertSeverity } from '@rtsp/domain';

@Injectable()
export class AlertRepository implements IAlertRepository {
  private repo: Repository<AlertOrmEntity>;

  constructor(private readonly dataSource: DataSource) {
    this.repo = this.dataSource.getRepository(AlertOrmEntity);
  }

  async save(alert: AlertEntity): Promise<void> {
    const entity = new AlertOrmEntity();
    entity.id = alert.id;
    entity.deviceId = alert.deviceId;
    entity.severity = alert.severity;
    entity.type = alert.type;
    entity.message = alert.message;
    entity.timestamp = alert.timestamp;
    entity.acknowledged = alert.acknowledged;
    entity.metadata = alert.metadata ?? null;
    await this.repo.save(entity);
  }

  async findAll(limit = 100, offset = 0): Promise<AlertEntity[]> {
    const entities = await this.repo.find({
      order: { timestamp: 'DESC' },
      take: limit,
      skip: offset,
    });
    return entities.map(this.toDomain);
  }

  async findByDeviceId(deviceId: string): Promise<AlertEntity[]> {
    const entities = await this.repo.find({ where: { deviceId }, order: { timestamp: 'DESC' } });
    return entities.map(this.toDomain);
  }

  async findBySeverity(severity: AlertSeverity): Promise<AlertEntity[]> {
    const entities = await this.repo.find({ where: { severity }, order: { timestamp: 'DESC' } });
    return entities.map(this.toDomain);
  }

  async findUnacknowledged(): Promise<AlertEntity[]> {
    const entities = await this.repo.find({ where: { acknowledged: false }, order: { timestamp: 'DESC' } });
    return entities.map(this.toDomain);
  }

  async acknowledge(id: string): Promise<void> {
    await this.repo.update(id, { acknowledged: true });
  }

  async findById(id: string): Promise<AlertEntity | null> {
    const entity = await this.repo.findOne({ where: { id } });
    return entity ? this.toDomain(entity) : null;
  }

  private toDomain(entity: AlertOrmEntity): AlertEntity {
    return {
      id: entity.id,
      deviceId: entity.deviceId,
      severity: entity.severity as AlertSeverity,
      type: entity.type as AlertEntity['type'],
      message: entity.message,
      timestamp: entity.timestamp,
      acknowledged: entity.acknowledged,
      metadata: entity.metadata ?? undefined,
    };
  }
}