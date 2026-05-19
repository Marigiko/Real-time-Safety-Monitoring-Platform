import { Controller, Get } from '@nestjs/common';
import { HealthService } from '@rtsp/shared';

@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  async check() {
    const health = await this.healthService.getHealth();
    return {
      status: health.status,
      service: 'api-gateway',
      timestamp: new Date().toISOString(),
      services: health.services,
    };
  }
}
