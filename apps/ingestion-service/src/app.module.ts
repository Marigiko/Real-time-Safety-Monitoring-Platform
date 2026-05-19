import { Module } from '@nestjs/common';
import { MqttModule, KafkaModule, KafkaTelemetryService } from '@rtsp/infrastructure';
import { IngestTelemetryUseCase } from '@rtsp/application';
import { TelemetryController } from './telemetry.controller';
import { TelemetryIngestionService } from './telemetry-ingestion.service';
import { HealthController } from './health.controller';

@Module({
  imports: [MqttModule, KafkaModule],
  controllers: [TelemetryController, HealthController],
  providers: [
    TelemetryIngestionService,
    {
      provide: IngestTelemetryUseCase,
      useFactory: (telemetryService: KafkaTelemetryService) => new IngestTelemetryUseCase(telemetryService),
      inject: [KafkaTelemetryService],
    },
  ],
})
export class AppModule {}