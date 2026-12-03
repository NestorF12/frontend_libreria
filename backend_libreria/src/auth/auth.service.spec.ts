import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { UsuariosService } from '../usuarios/usuarios.service';
import { createServiceMock } from '../common/testing/mocks';

describe('AuthService', () => {
  let service: AuthService;
  let usuariosService: ReturnType<typeof createServiceMock>;
  let jwtService: { signAsync: jest.Mock; sign: jest.Mock };
  let configService: { get: jest.Mock; getOrThrow: jest.Mock };

  beforeEach(async () => {
    usuariosService = createServiceMock();
    usuariosService.validate = jest.fn();
    usuariosService.actualizarUltimaSesion = jest.fn();

    jwtService = {
      signAsync: jest.fn().mockResolvedValue('mock-jwt-token'),
      sign: jest.fn().mockReturnValue('mock-jwt-token'),
    };

    configService = {
      get: jest.fn().mockReturnValue('test-secret'),
      getOrThrow: jest.fn().mockReturnValue('test-secret'),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsuariosService, useValue: usuariosService },
        { provide: JwtService, useValue: jwtService },
        { provide: ConfigService, useValue: configService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should return an access token when credentials are valid', async () => {
    const user = {
      id: 1,
      email: 'lucia@example.com',
      nombre: 'Lucía Gómez',
      rol: 'cliente',
    };
    usuariosService.validate.mockResolvedValue(user);
    usuariosService.actualizarUltimaSesion.mockResolvedValue(undefined);

    const result = await service.login({
      email: 'lucia@example.com',
      clave: 'Password123!',
    } as any);

    expect(usuariosService.validate).toHaveBeenCalledWith(
      'lucia@example.com',
      'Password123!',
    );
    expect(result).toHaveProperty('access_token');
  });

  it('should throw UnauthorizedException when credentials are invalid', async () => {
    usuariosService.validate.mockRejectedValue(
      new UnauthorizedException('Clave incorrecta'),
    );

    await expect(
      service.login({ email: 'lucia@example.com', clave: 'wrong' } as any),
    ).rejects.toThrow(UnauthorizedException);
  });
});