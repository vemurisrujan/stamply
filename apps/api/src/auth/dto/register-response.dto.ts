
import { ApiProperty } from '@nestjs/swagger';

export class RegisteredUserDto {
  @ApiProperty({
    description: 'Unique user identifier.',
    example: '822fe166-a806-47a5-ad23-2d3b6c7bd501',
    format: 'uuid',
  })
  id: string;

  @ApiProperty({
    example: 'john@example.com',
  })
  email: string;

  @ApiProperty({
    example: 'John',
  })
  firstName: string;

 @ApiProperty({
  description: 'User last name. Null when not provided.',
  example: 'Doe',
  type: String,
  nullable: true,
})
lastName: string | null;

  @ApiProperty({
    description: 'Whether the account is active.',
    example: true,
  })
  isActive: boolean;

  @ApiProperty({
    description: 'Account creation timestamp.',
    example: '2026-12-12T10:30:00.000Z',
    type: String,
    format: 'date-time',
  })
  createdAt: Date;
}

export class RegisterResponseDto {
  @ApiProperty({
    example: true,
  })
  success: boolean;

  @ApiProperty({
    example: 'Account registered successfully',
  })
  message: string;

  @ApiProperty({
    type: RegisteredUserDto,
  })
  data: RegisteredUserDto;
}
