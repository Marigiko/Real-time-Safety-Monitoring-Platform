export const MQTT_CONFIG = 'MQTT_CONFIG';

export interface MqttConfig {
  host: string;
  port: number;
  username?: string;
  password?: string;
  clientId: string;
}
