export const KAFKA_TOPICS = {
  TELEMETRY_RAW: 'telemetry.raw',
  TELEMETRY_PROCESSED: 'telemetry.processed',
  ALERTS: 'alerts',
  HEALTH: 'health',
} as const;

export const KAFKA_CONSUMER_GROUPS = {
  PROCESSING_SERVICE: 'processing-service-group',
} as const;

export const KAFKA_CONFIG = {
  brokers: process.env.KAFKA_BROKERS?.split(',') || ['localhost:9092'],
  clientId: 'rtsp-platform',
} as const;
