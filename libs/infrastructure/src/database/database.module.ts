import { Module, Global } from '@nestjs/common';
import { DataSource } from 'typeorm';

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required secret: set ${name} in the environment`);
  }
  return value;
}
import { TelemetryRepository } from './telemetry.repository';
import { AlertRepository } from './alert.repository';
import { DATABASE_CONFIG, DatabaseConfig } from './database.tokens';
import { TelemetryEntity, AlertEntity } from './entities';

@Global()
@Module({
  providers: [
    {
      provide: DATABASE_CONFIG,
      useValue: {
        host: process.env.POSTGRES_HOST || 'localhost',
        port: parseInt(process.env.POSTGRES_PORT || '5432', 10),
        username: process.env.POSTGRES_USER || 'rtsp',
        password: requireEnv('POSTGRES_PASSWORD'),
        database: process.env.POSTGRES_DB || 'rtsp',
      } as DatabaseConfig,
    },
    {
      provide: DataSource,
      useFactory: async () => {
        const dataSource = new DataSource({
          type: 'postgres',
          host: process.env.POSTGRES_HOST || 'localhost',
          port: parseInt(process.env.POSTGRES_PORT || '5432', 10),
          username: process.env.POSTGRES_USER || 'rtsp',
          password: requireEnv('POSTGRES_PASSWORD'),
          database: process.env.POSTGRES_DB || 'rtsp',
          entities: [TelemetryEntity, AlertEntity],
          synchronize: process.env.NODE_ENV !== 'production',
          logging: process.env.NODE_ENV === 'development',
        });
        await dataSource.initialize();
        return dataSource;
      },
    },
    TelemetryRepository,
    AlertRepository,
  ],
  exports: [TelemetryRepository, AlertRepository, DATABASE_CONFIG, DataSource],
})
export class DatabaseModule {}