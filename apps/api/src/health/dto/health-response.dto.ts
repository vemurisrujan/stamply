
import { ApiProperty } from '@nestjs/swagger';

export class HealthResponseDto {
  @ApiProperty({
    example: 'ok',
    description: 'Current API health status',
  })
  status: string;
}

export class ReadinessResponseDto extends HealthResponseDto {
  @ApiProperty({
    example: {
      database: 'connected',
    },
    description: 'Status of application dependencies',
  })
  checks: {
    database: string;
  };
}
