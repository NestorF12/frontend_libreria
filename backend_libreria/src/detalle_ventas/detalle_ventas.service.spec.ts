import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';
import { DetalleVentasService } from './detalle_ventas.service';
import { DetalleVenta } from './entities/detalle_venta.entity';
import { createRepositoryMock } from '../common/testing/mocks';

describe('DetalleVentasService', () => {
  let service: DetalleVentasService;
  let detalleVentaRepository: ReturnType<typeof createRepositoryMock>;

  beforeEach(async () => {
    detalleVentaRepository = createRepositoryMock();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DetalleVentasService,
        {
          provide: getRepositoryToken(DetalleVenta),
          useValue: detalleVentaRepository,
        },
      ],
    }).compile();

    service = module.get<DetalleVentasService>(DetalleVentasService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should return all sale details', async () => {
    const detalles = [{ id: 1, cantidad: 2, precioUnitario: 50 }];
    detalleVentaRepository.find.mockResolvedValue(detalles);

    const result = await service.findAll();

    expect(detalleVentaRepository.find).toHaveBeenCalled();
    expect(result).toEqual(detalles);
  });

  it('should return one sale detail by id', async () => {
    const detalle = { id: 1, cantidad: 2, precioUnitario: 50 };
    detalleVentaRepository.findOneBy.mockResolvedValue(detalle);

    const result = await service.findOne(1);

    expect(detalleVentaRepository.findOneBy).toHaveBeenCalledWith({ id: 1 });
    expect(result).toEqual(detalle);
  });

  it('should throw NotFoundException if sale detail is not found', async () => {
    detalleVentaRepository.findOneBy.mockResolvedValue(null);

    await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
  });

  it('should create and save a sale detail', async () => {
    const dto = { ventaId: 1, libroId: 3, cantidad: 2, precioUnitario: 50 };
    const created = { id: 2, ...dto };
    detalleVentaRepository.create.mockReturnValue(created);
    detalleVentaRepository.save.mockResolvedValue(created);

    const result = await service.create(dto as any);

    expect(detalleVentaRepository.create).toHaveBeenCalledWith(dto);
    expect(detalleVentaRepository.save).toHaveBeenCalledWith(created);
    expect(result).toEqual(created);
  });

  it('should remove an existing sale detail', async () => {
    const existing = { id: 1, cantidad: 2, precioUnitario: 50 };
    detalleVentaRepository.findOneBy.mockResolvedValue(existing);
    detalleVentaRepository.remove.mockResolvedValue(existing);

    const result = await service.remove(1);

    expect(detalleVentaRepository.findOneBy).toHaveBeenCalledWith({ id: 1 });
    expect(detalleVentaRepository.remove).toHaveBeenCalledWith(existing);
    expect(result).toEqual(existing);
  });
});