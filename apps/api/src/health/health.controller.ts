
import { Controller, Get } from '@nestjs/common';
import {
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { HealthService } from './health.service';
import {
  HealthResponseDto,
  ReadinessResponseDto,
} from './dto/health-response.dto';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @ApiOperation({ summary: 'Check API health' })
  @ApiResponse({
    status: 200,
    description: 'API is operational',
    type: HealthResponseDto,
  })
  checkHealth(): HealthResponseDto {
    return this.healthService.checkHealth();
  }

  @Get('ready')
  @ApiOperation({ summary: 'Check API and dependency readiness' })
  @ApiResponse({
    status: 200,
    description: 'API and database are ready',
    type: ReadinessResponseDto,
  })
  @ApiResponse({
    status: 503,
    description: 'A required dependency is unavailable',
  })
  checkReadiness(): Promise<ReadinessResponseDto> {
    return this.healthService.checkReadiness();
  }
}
