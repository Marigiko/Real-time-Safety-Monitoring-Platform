import { Injectable, OnModuleInit } from '@nestjs/common';
import { MqttClientService } from '@rtsp/infrastructure';
import { KafkaProducerService } from '@rtsp/infrastructure';
import { IngestTelemetryUseCase, IngestTelemetryInput } from '@rtsp/application';
import { Telemetry } from '@rtsp/domain';

@Injectable()
export class TelemetryIngestionService implements OnModuleInit {
  constructor(
    private readonly mqttClient: MqttClientService,
    private readonly kafkaProducer: KafkaProducerService,
    private readonly ingestUseCase: IngestTelemetryUseCase,
  ) {}

  onModuleInit() {
    this.setupMqttSubscription();
  }

  private setupMqttSubscription() {
    this.mqttClient.subscribe('telemetry/#', async (topic, message) => {
      try {
        const data = JSON.parse(message);
        const deviceId = topic.split('/')[1] || data.deviceId;
        
        await this.ingest({
          deviceId,
          payload: {
            temperature: data.temperature,
            voltage: data.voltage,
            pressure: data.pressure,
            humidity: data.humidity,
          },
          rawData: message,
        });
      } catch (error) {
        console.error('Failed to process MQTT message:', error);
      }
    });
  }

  async ingest(input: IngestTelemetryInput): Promise<Telemetry | null> {
    const result = await this.ingestUseCase.execute(input);
    return result.success ? result.telemetry : null;
  }

  async getHealth(): Promise<{ mqtt: boolean; kafka: boolean }> {
    const mqttHealth = await this.mqttClient.isHealthy();
    const kafkaHealth = await this.kafkaProducer.isHealthy();
    
    return {
      mqtt: mqttHealth,
      kafka: kafkaHealth,
    };
  }
}