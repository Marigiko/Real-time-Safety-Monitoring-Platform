import { Injectable, OnModuleInit } from '@nestjs/common';
import { KafkaConsumerService } from '@rtsp/infrastructure';
import { TelemetryRepository } from '@rtsp/infrastructure';
import { ProcessTelemetryUseCase } from '@rtsp/application';
import { TelemetryEntity } from '@rtsp/domain';

interface TelemetryMessage {
  key: string | null;
  value: string;
}

@Injectable()
export class TelemetryProcessingService implements OnModuleInit {
  constructor(
    private readonly kafkaConsumer: KafkaConsumerService,
    private readonly telemetryRepo: TelemetryRepository,
    private readonly processUseCase: ProcessTelemetryUseCase,
  ) {}

  onModuleInit() {
    this.setupKafkaSubscription();
  }

  private async setupKafkaSubscription() {
    await this.kafkaConsumer.subscribe('telemetry.raw', async (msg: TelemetryMessage) => {
      try {
        const data = JSON.parse(msg.value);
        
        const telemetryEntity: TelemetryEntity = {
          id: data.id,
          deviceId: data.deviceId,
          timestamp: new Date(data.timestamp),
          payload: data.readings,
          rawPayload: msg.value,
        };

        await this.telemetryRepo.save(telemetryEntity);

        const telemetry = {
          id: data.id,
          deviceId: data.deviceId,
          timestamp: new Date(data.timestamp),
          readings: data.readings,
          rawData: msg.value,
        };

        await this.processUseCase.execute({ telemetry });
      } catch (error) {
        console.error('Failed to process telemetry:', error);
      }
    });
  }

  async getHealth(): Promise<{ kafka: boolean; rabbitmq: boolean; database: boolean }> {
    const kafkaHealth = await this.kafkaConsumer.isHealthy();
    const databaseHealth = await this.telemetryRepo.findAll(1).then(() => true).catch(() => false);

    return {
      kafka: kafkaHealth,
      rabbitmq: true,
      database: databaseHealth,
    };
  }
}