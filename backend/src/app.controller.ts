import { Controller, Get } from '@nestjs/common';
import * as os from 'os';

@Controller()
export class AppController {
  @Get('api/instance')
  getInstance() {
    return {
      message: 'Request handled by the backend',
      instance: process.env.INSTANCE_ID || 'local',
      pod: process.env.HOSTNAME || os.hostname(),
      timestamp: new Date().toISOString(),
    };
  }

  @Get('api/health')
  health() {
    return { status: 'ok', instance: process.env.INSTANCE_ID || 'local' };
  }
}
