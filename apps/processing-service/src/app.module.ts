import { Module } from '@nestjs/common';
import { KafkaModule, DatabaseModule, RabbitMQModule, RabbitMqAlertService } from '@rtsp/infrastructure';
import { ProcessTelemetryUseCase } from '@rtsp/application';
import { TelemetryProcessingService } from './telemetry-processing.service';
import { HealthController } from './health.controller';

@Module({
  imports: [KafkaModule, DatabaseModule, RabbitMQModule],
  controllers: [HealthController],
  providers: [
    TelemetryProcessingService,
    {
      provide: ProcessTelemetryUseCase,
      useFactory: (alertService: RabbitMqAlertService) => new ProcessTelemetryUseCase(alertService),
      inject: [RabbitMqAlertService],
    },
  ],
})
export class AppModule {}