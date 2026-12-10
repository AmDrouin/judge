import { Controller, Get } from '@nestjs/common';

@Controller()
export class HealthController {
  @Get('health')
  check_health() {
    return { status: 'ok' };
  }

  @Get('ready')
  check_ready() {
    return { status: 'ok' };
  }
}
