import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { VentasService } from './ventas.service';
import { Venta } from './entities/venta.entity';
import { Usuario } from '../usuarios/entities/usuario.entity';
import { Libro } from '../libros/entities/libro.entity';
import {
  createRepositoryMock,
  createQueryBuilderMock,
} from '../common/testing/mocks';

describe('VentasService', () => {
  let service: VentasService;
  let ventaRepository: ReturnType<typeof createRepositoryMock>;
  let usuarioRepository: ReturnType<typeof createRepositoryMock>;
  let libroRepository: ReturnType<typeof createRepositoryMock>;
  let qbMock: ReturnType<typeof createQueryBuilderMock>;
  let managerMock: {
    findOneBy: jest.Mock;
    findOne: jest.Mock;
    create: jest.Mock;
    save: jest.Mock;
    remove: jest.Mock;
    update: jest.Mock;
    createQueryBuilder: jest.Mock;
  };
  let queryRunnerMock: {
    connect: jest.Mock;
    startTransaction: jest.Mock;
    commitTransaction: jest.Mock;
    rollbackTransaction: jest.Mock;
    release: jest.Mock;
    manager: typeof managerMock;
  };

  beforeEach(async () => {
    ventaRepository = createRepositoryMock();
    usuarioRepository = createRepositoryMock();
    libroRepository = createRepositoryMock();
    qbMock = createQueryBuilderMock();

    managerMock = {
      findOneBy: jest.fn(),
      findOne: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      remove: jest.fn(),
      update: jest.fn(),
      createQueryBuilder: jest.fn().mockReturnValue(qbMock),
    };

    queryRunnerMock = {
      connect: jest.fn(),
      startTransaction: jest.fn(),
      commitTransaction: jest.fn(),
      rollbackTransaction: jest.fn(),
      release: jest.fn(),
      manager: managerMock,
    };

    const dataSourceMock = {
      createQueryRunner: jest.fn().mockReturnValue(queryRunnerMock),
      transaction: jest.fn().mockImplementation(async (cb: any) => cb(managerMock)),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        VentasService,
        { provide: getRepositoryToken(Venta), useValue: ventaRepository },
        { provide: getRepositoryToken(Usuario), useValue: usuarioRepository },
        { provide: getRepositoryToken(Libro), useValue: libroRepository },
        { provide: DataSource, useValue: dataSourceMock },
      ],
    }).compile();

    service = module.get<VentasService>(VentasService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should return all sales', async () => {
    const ventas = [{ id: 1, total: 120, estado: 'pendiente' }];
    ventaRepository.find.mockResolvedValue(ventas);

    const result = await service.findAll();

    expect(ventaRepository.find).toHaveBeenCalled();
    expect(result).toEqual(ventas);
  });

  it('should return one sale by id', async () => {
    const venta = { id: 1, total: 120, estado: 'pendiente' };
    ventaRepository.findOne.mockResolvedValue(venta);

    const result = await service.findOne(1);

    expect(ventaRepository.findOne).toHaveBeenCalled();
    expect(result).toEqual(venta);
  });

  it('should throw NotFoundException if sale is not found', async () => {
    ventaRepository.findOne.mockResolvedValue(null);

    await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
  });

  it('should create and save a new sale', async () => {
    const dto = {
      usuarioId: 1,
      total: 150,
      detalles: [{ libroId: 1, cantidad: 2, precioUnitario: 75 }],
    };
    const created = { id: 2, ...dto, estado: 'pendiente' };
    const libro = { id: 1, stock: 10, precio: 75 };

    usuarioRepository.findOneBy.mockResolvedValue({ id: 1 });
    libroRepository.findOneBy.mockResolvedValue(libro);
    libroRepository.findOne.mockResolvedValue(libro);

    managerMock.findOneBy.mockResolvedValue(libro);
    managerMock.findOne.mockResolvedValue(libro);
    managerMock.create.mockReturnValue(created);
    managerMock.save.mockResolvedValue(created);

    qbMock.getOne.mockResolvedValue(libro);
    qbMock.getRawOne.mockResolvedValue(libro);

    ventaRepository.create.mockReturnValue(created);
    ventaRepository.save.mockResolvedValue(created);

    const result = await service.create(dto as any);

    expect(result).toBeDefined();
  });

  it('should remove an existing sale', async () => {
    const existing = { id: 1, total: 120, estado: 'pendiente', detalles: [] };

    ventaRepository.findOne.mockResolvedValue(existing);
    ventaRepository.findOneBy.mockResolvedValue(existing);
    ventaRepository.remove.mockResolvedValue(existing);

    managerMock.findOne.mockResolvedValue(existing);
    managerMock.findOneBy.mockResolvedValue(existing);
    managerMock.remove.mockResolvedValue(existing);

    const result = await service.remove(1);

    expect(result).toBeDefined();
  });
});