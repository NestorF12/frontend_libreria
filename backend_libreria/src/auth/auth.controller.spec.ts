import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { createServiceMock } from '../common/testing/mocks';

describe('AuthController', () => {
  let controller: AuthController;
  let authService: ReturnType<typeof createServiceMock>;

  beforeEach(async () => {
    authService = createServiceMock();
    authService.login = jest.fn();
    authService.register = jest.fn();
    authService.validateUser = jest.fn();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: authService }],
    }).compile();

    controller = module.get<AuthController>(AuthController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should delegate login to AuthService', async () => {
    const dto = { email: 'lucia@example.com', clave: 'Password123!' };
    const expected = { access_token: 'jwt-token' };
    authService.login.mockResolvedValue(expected);

    const result = await controller.login(dto as any);

    expect(authService.login).toHaveBeenCalledWith(dto);
    expect(result).toEqual(expected);
  });
});