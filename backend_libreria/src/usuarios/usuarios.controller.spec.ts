import { Test, TestingModule } from '@nestjs/testing';
import { UsuariosController } from './usuarios.controller';
import { UsuariosService } from './usuarios.service';
import { createServiceMock } from '../common/testing/mocks';

describe('UsuariosController', () => {
  let controller: UsuariosController;
  let usuariosService: ReturnType<typeof createServiceMock>;

  beforeEach(async () => {
    usuariosService = createServiceMock();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsuariosController],
      providers: [
        {
          provide: UsuariosService,
          useValue: usuariosService,
        },
      ],
    }).compile();

    controller = module.get<UsuariosController>(UsuariosController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should return all users from UsuariosService.findAll', async () => {
    const usuarios = [{ id: 1, nombre: 'Lucía Gómez', email: 'lucia@example.com' }];
    usuariosService.findAll.mockResolvedValue(usuarios);

    const result = await controller.findAll();

    expect(usuariosService.findAll).toHaveBeenCalled();
    expect(result).toEqual(usuarios);
  });

  it('should return one user by id from UsuariosService.findOne', async () => {
    const usuario = { id: 1, nombre: 'Lucía Gómez', email: 'lucia@example.com' };
    usuariosService.findOne.mockResolvedValue(usuario);

    const result = await controller.findOne('1' as any);

    expect(usuariosService.findOne).toHaveBeenCalledWith(1);
    expect(result).toEqual(usuario);
  });

  it('should create a user using UsuariosService.create', async () => {
    const dto = { nombre: 'Lucía Gómez', email: 'lucia@example.com' };
    const created = { id: 2, ...dto };
    usuariosService.create.mockResolvedValue(created);

    const result = await controller.create(dto as any);

    expect(usuariosService.create).toHaveBeenCalledWith(dto);
    expect(result).toEqual(created);
  });

  it('should update a user using UsuariosService.update', async () => {
    const dto = { nombre: 'Lucía Gómez Actualizada' };
    const updated = { id: 2, ...dto, email: 'lucia@example.com' };
    usuariosService.update.mockResolvedValue(updated);

    const result = await controller.update('2' as any, dto as any);

    expect(usuariosService.update).toHaveBeenCalledWith(2, dto);
    expect(result).toEqual(updated);
  });

  it('should remove a user using UsuariosService.remove', async () => {
    const removed = { id: 2, nombre: 'Lucía Gómez', email: 'lucia@example.com' };
    usuariosService.remove.mockResolvedValue(removed);

    const result = await controller.remove('2' as any);

    expect(usuariosService.remove).toHaveBeenCalledWith(2);
    expect(result).toEqual(removed);
  });
});