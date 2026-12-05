import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('Health')
@Controller('api/v1')
export class AppController {
  @Get('health')
  @ApiOperation({ summary: 'Backend health check' })
  health() {
    return {
      status: 'ok',
      service: 'roms-backend',
      timestamp: new Date().toISOString(),
    };
  }
}
