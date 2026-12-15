import { Test, TestingModule } from '@nestjs/testing';
import { AuthModule } from './auth.module';
import { PasswordService } from './services/password.service';

describe('AuthModule', () => {
  let module: TestingModule;

  beforeEach(async () => {
    module = await Test.createTestingModule({
      imports: [AuthModule],
    }).compile();
  });

  afterEach(async () => {
    await module.close();
  });

  it('should compile successfully', () => {
    expect(module).toBeDefined();
  });

  it('should provide PasswordService', () => {
    const passwordService = module.get<PasswordService>(PasswordService);

    expect(passwordService).toBeInstanceOf(PasswordService);
  });
});