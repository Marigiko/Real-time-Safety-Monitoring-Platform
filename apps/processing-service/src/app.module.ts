import { Module } from '@nestjs/common';
import { KafkaModule, DatabaseModule, RabbitMQModule } from '@rtsp/infrastructure';
import { TelemetryProcessingService } from './telemetry-processing.service';
import { HealthController } from './health.controller';

@Module({
  imports: [KafkaModule, DatabaseModule, RabbitMQModule],
  controllers: [HealthController],
  providers: [TelemetryProcessingService],
})
export class AppModule {}