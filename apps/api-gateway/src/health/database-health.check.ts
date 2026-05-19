import { Injectable, OnModuleInit } from '@nestjs/common';
import { HealthService } from '@rtsp/shared';
import { DataSource } from 'typeorm';

@Injectable()
export class DatabaseHealthCheck implements OnModuleInit {
  constructor(
    private readonly dataSource: DataSource,
    private readonly healthService: HealthService,
  ) {}

  async onModuleInit() {
    this.healthService.registerCheck('database', async () => {
      try {
        await this.dataSource.query('SELECT 1');
        return {
          status: 'healthy' as const,
          service: 'database',
          timestamp: new Date(),
        };
      } catch {
        return {
          status: 'unhealthy' as const,
          service: 'database',
          timestamp: new Date(),
          details: { error: 'Database connection failed' },
        };
      }
    });
  }
}
