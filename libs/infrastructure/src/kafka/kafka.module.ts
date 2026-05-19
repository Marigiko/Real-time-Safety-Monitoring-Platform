import { Module, Global } from '@nestjs/common';
import { KafkaProducerService } from './kafka-producer.service';
import { KafkaConsumerService } from './kafka-consumer.service';
import { KafkaTelemetryService } from './kafka-telemetry.service';
import { KAFKA_CONFIG, KafkaConfig } from './kafka.tokens';

@Global()
@Module({
  providers: [
    {
      provide: KAFKA_CONFIG,
      useValue: {
        clientId: 'rtsp',
        brokers: [process.env.KAFKA_BROKERS || 'localhost:9092'],
      } as KafkaConfig,
    },
    KafkaProducerService,
    KafkaConsumerService,
    KafkaTelemetryService,
  ],
  exports: [KafkaProducerService, KafkaConsumerService, KafkaTelemetryService, KAFKA_CONFIG],
})
export class KafkaModule {}