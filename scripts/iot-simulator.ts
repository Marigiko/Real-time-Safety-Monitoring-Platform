import mqtt from 'mqtt';

const MQTT_HOST = process.env.MQTT_HOST || 'localhost';
const MQTT_PORT = parseInt(process.env.MQTT_PORT || '1883', 10);
const INTERVAL_MS = parseInt(process.env.INTERVAL_MS || '2000', 10);
const DEVICE_COUNT = parseInt(process.env.DEVICE_COUNT || '3', 10);

const devices: string[] = [];
for (let i = 0; i < DEVICE_COUNT; i++) {
  devices.push(`sensor-${String(i + 1).padStart(3, '0')}`);
}

function randomReading(min: number, max: number, decimals = 1): number {
  return parseFloat((Math.random() * (max - min) + min).toFixed(decimals));
}

function generateTelemetry(deviceId: string) {
  return {
    deviceId,
    temperature: randomReading(20, 110),
    voltage: randomReading(100, 260),
    pressure: randomReading(50, 160),
    humidity: randomReading(30, 90),
  };
}

const client = mqtt.connect(`mqtt://${MQTT_HOST}:${MQTT_PORT}`, {
  clientId: `iot-simulator-${Date.now()}`,
});

client.on('connect', () => {
  console.log(`Connected to MQTT broker at ${MQTT_HOST}:${MQTT_PORT}`);
  console.log(`Simulating ${DEVICE_COUNT} devices every ${INTERVAL_MS}ms`);
  console.log('Devices:', devices.join(', '));

  setInterval(() => {
    for (const deviceId of devices) {
      const telemetry = generateTelemetry(deviceId);
      const topic = `telemetry/${deviceId}`;
      client.publish(topic, JSON.stringify(telemetry));
      console.log(`[${new Date().toISOString()}] Published to ${topic}:`, telemetry);
    }
  }, INTERVAL_MS);
});

client.on('error', (err) => {
  console.error('MQTT error:', err.message);
  process.exit(1);
});

process.on('SIGINT', () => {
  console.log('\nStopping simulator...');
  client.end();
  process.exit(0);
});
