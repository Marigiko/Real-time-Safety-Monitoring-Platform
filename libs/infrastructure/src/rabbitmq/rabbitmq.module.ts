import { Module, Global } from '@nestjs/common';
import { RabbitMQPublisherService } from './rabbitmq-publisher.service';
import { RabbitMQConsumerService } from './rabbitmq-consumer.service';
import { RabbitMqAlertService } from './rabbitmq-alert.service';
import { RABBITMQ_CONFIG, RabbitMQConfig } from './rabbitmq.tokens';

@Global()
@Module({
  providers: [
    {
      provide: RABBITMQ_CONFIG,
      useValue: {
        url: process.env.RABBITMQ_URL || 'amqp://localhost:5672',
        queue: process.env.RABBITMQ_QUEUE || 'alerts',
      } as RabbitMQConfig,
    },
    RabbitMQPublisherService,
    RabbitMQConsumerService,
    RabbitMqAlertService,
  ],
  exports: [RabbitMQPublisherService, RabbitMQConsumerService, RabbitMqAlertService, RABBITMQ_CONFIG],
})
export class RabbitMQModule {}