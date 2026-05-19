import { Injectable } from '@nestjs/common';
import { Alert } from '@rtsp/domain';
import { AlertService } from '@rtsp/application';
import { RabbitMQPublisherService } from '../rabbitmq/rabbitmq-publisher.service';

@Injectable()
export class RabbitMqAlertService implements AlertService {
  constructor(private readonly rabbitPublisher: RabbitMQPublisherService) {}

  async publishAlerts(alerts: Alert[]): Promise<void> {
    for (const alert of alerts) {
      await this.rabbitPublisher.publish({
        id: alert.id,
        deviceId: alert.deviceId,
        severity: alert.severity,
        type: alert.type,
        message: alert.message,
        timestamp: alert.timestamp.toISOString(),
        acknowledged: alert.acknowledged,
        metadata: alert.metadata,
      });
    }
  }

  async subscribe(_handler: (alert: Alert) => void): Promise<void> {
    // Subscription is handled by RabbitMQConsumerService directly
    // This method exists to satisfy the interface but is not used in this implementation
  }
}
