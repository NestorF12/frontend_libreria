import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';
import { UsuariosService } from './usuarios.service';
import { Usuario } from './entities/usuario.entity';
import { createRepositoryMock } from '../common/testing/mocks';

describe('UsuariosService', () => {
  let service: UsuariosService;
  let usuarioRepository: ReturnType<typeof createRepositoryMock>;

  beforeEach(async () => {
    usuarioRepository = createRepositoryMock();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsuariosService,
        {
          provide: getRepositoryToken(Usuario),
          useValue: usuarioRepository,
        },
      ],
    }).compile();

    service = module.get<UsuariosService>(UsuariosService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should return all users', async () => {
    const usuarios = [{ id: 1, nombre: 'Lucía Gómez', email: 'lucia@example.com' }];
    usuarioRepository.find.mockResolvedValue(usuarios);

    const result = await service.findAll();

    expect(usuarioRepository.find).toHaveBeenCalled();
    expect(result).toEqual(usuarios);
  });

  it('should return one user by id', async () => {
    const usuario = { id: 1, nombre: 'Lucía Gómez', email: 'lucia@example.com' };
    usuarioRepository.findOne.mockResolvedValue(usuario);
    usuarioRepository.findOneBy.mockResolvedValue(usuario);

    const result = await service.findOne(1);

    expect(result).toEqual(usuario);
  });

  it('should throw NotFoundException if user is not found', async () => {
    usuarioRepository.findOne.mockResolvedValue(null);
    usuarioRepository.findOneBy.mockResolvedValue(null);

    await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
  });

  it('should create and save a new user', async () => {
    const dto = {
      nombre: 'Lucía Gómez',
      email: 'lucia@example.com',
      clave: 'Password123!',
    };
    const saved = {
      id: 2,
      nombre: dto.nombre,
      email: dto.email,
      clave: dto.clave,
    };

    usuarioRepository.findOneBy.mockResolvedValue(null);
    usuarioRepository.save.mockResolvedValue(saved);

    const result = await service.create(dto as any);

    expect(usuarioRepository.findOneBy).toHaveBeenCalledWith({ email: dto.email });
    expect(usuarioRepository.save).toHaveBeenCalledWith(expect.objectContaining({
      nombre: dto.nombre,
      email: dto.email,
      clave: dto.clave,
    }));
    expect(result).toEqual(saved);
  });

  it('should remove an existing user', async () => {
    const existing = { id: 2, nombre: 'Lucía Gómez', email: 'lucia@example.com' };
    usuarioRepository.findOne.mockResolvedValue(existing);
    usuarioRepository.findOneBy.mockResolvedValue(existing);
    usuarioRepository.softRemove.mockResolvedValue(existing);

    const result = await service.remove(2);

    expect(usuarioRepository.softRemove).toHaveBeenCalledWith(existing);
    expect(result).toEqual(existing);
  });
});