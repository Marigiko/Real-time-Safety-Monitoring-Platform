export const RABBITMQ_CONFIG = 'RABBITMQ_CONFIG';

export interface RabbitMQConfig {
  url: string;
  queue: string;
}
