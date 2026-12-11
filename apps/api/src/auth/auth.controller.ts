
import {
  Body, 
  Controller, 
  Post, 
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiUnauthorizedResponse,
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import { AuthService } from './auth.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { RegisterResponseDto } from './dto/register-response.dto.js';
import { LoginDto } from './dto/login.dto.js';

@ApiTags('Auth')
@Controller('api/v1/auth')
export class AuthController {
  constructor(private readonly authService: AuthService) { }

  @Post('register')
  @ApiOperation({
    summary: 'Register a new account',
    description:
      'Creates a new Stamply user account using an email address and password.',
  })
  @ApiCreatedResponse({
    description: 'Account registered successfully.',
    type: RegisterResponseDto,
  })
  @ApiBadRequestResponse({
    description:
      'Invalid request body. Validation failed or unexpected properties were supplied.',
  })
  @ApiConflictResponse({
    description: 'An account with this email address already exists.',
  })
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }


  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Log in to an account',
    description:
      'Verifies account credentials and returns public user information.',
  })
  @ApiOkResponse({
    description: 'Credentials verified successfully.',
  })
  @ApiBadRequestResponse({
    description: 'Invalid request body.',
  })
  @ApiUnauthorizedResponse({
    description: 'Invalid email or password.',
  })
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }
}
