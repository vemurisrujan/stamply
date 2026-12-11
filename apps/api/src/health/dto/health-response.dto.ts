
import { ApiProperty } from '@nestjs/swagger';

export class RootResponseDto {
  @ApiProperty({
    example: 'Hello World!',
    description: 'API welcome message.',
  })
  message: string;
}

export class DatabaseHealthResponseDto {
  @ApiProperty({
    example: true,
    description: 'Indicates whether the database health check succeeded.',
  })
  success: boolean;

  @ApiProperty({
    example: 'connected',
    description: 'Current database connectivity status.',
  })
  database: string;

  @ApiProperty({
    example: 'PostgreSQL connection successful',
    description: 'Database connectivity check result.',
  })
  message: string;
}
