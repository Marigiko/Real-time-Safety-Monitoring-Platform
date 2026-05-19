import { Injectable } from '@nestjs/common';
import { Telemetry } from '@rtsp/domain';
import { TelemetryService } from '@rtsp/application';
import { KafkaProducerService } from '../kafka/kafka-producer.service';

@Injectable()
export class KafkaTelemetryService implements TelemetryService {
  constructor(private readonly kafkaProducer: KafkaProducerService) {}

  async publish(telemetry: Telemetry): Promise<void> {
    await this.kafkaProducer.sendTelemetry(telemetry);
  }

  async subscribe(_handler: (telemetry: Telemetry) => void): Promise<void> {
    // Subscription is handled by KafkaConsumerService directly
    // This method exists to satisfy the interface but is not used in this implementation
  }
}
