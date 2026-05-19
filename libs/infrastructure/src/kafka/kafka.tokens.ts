export const KAFKA_CONFIG = 'KAFKA_CONFIG';

export interface KafkaConfig {
  clientId: string;
  brokers: string[];
  groupId?: string;
}
