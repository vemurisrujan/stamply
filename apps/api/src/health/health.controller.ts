
import { Controller, Get } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  getSchemaPath,
} from '@nestjs/swagger';

import { HealthService } from './health.service.js';
import { DatabaseHealthResponseDto } from './dto/health-response.dto.js';

@ApiTags('Health')
@Controller()
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @ApiOperation({
    summary: 'Get API welcome message',
    description: 'Returns the default Stamply API welcome message.',
  })
  @ApiOkResponse({
    description: 'API is responding successfully.',
    schema: {
      type: 'string',
      example: 'Hello World!',
    },
  })
  getHello(): string {
    return this.healthService.getHello();
  }

  @Get('health/database')
  @ApiOperation({
    summary: 'Check database connectivity',
    description:
      'Executes a lightweight PostgreSQL query to verify database connectivity.',
  })
  @ApiOkResponse({
    description: 'Database connection is successful.',
    type: DatabaseHealthResponseDto,
  })
  getDatabaseHealth() {
    return this.healthService.getDatabaseHealth();
  }
}
