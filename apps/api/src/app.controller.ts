import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

@ApiTags('Health')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) { }

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('health/database')
  @ApiOperation({ summary: 'Check database connectivity' })
  @ApiResponse({
    status: 200,
    description: 'Database connection is healthy',
  })
  @ApiResponse({
    status: 500,
    description: 'Database connection failed',
  })
  @Get('health/database')
  checkDatabase(): Promise<{ status: string; database: string }> {
    return this.appService.checkDatabase();
  }
}
