import { Controller, Get } from '@nestjs/common';
import type { HealthResponse } from '@judge/shared';

@Controller()
export class HealthController {
  @Get('health')
  checkHealth(): HealthResponse {
    return { status: 'ok' };
  }

  @Get('ready')
  checkReady(): HealthResponse {
    return { status: 'ok' };
  }
}
