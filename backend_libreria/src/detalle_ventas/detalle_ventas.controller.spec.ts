import { Test, TestingModule } from '@nestjs/testing';
import { DetalleVentasController } from './detalle_ventas.controller';
import { DetalleVentasService } from './detalle_ventas.service';
import { createServiceMock } from '../common/testing/mocks';

describe('DetalleVentasController', () => {
  let controller: DetalleVentasController;
  let detalleVentasService: ReturnType<typeof createServiceMock>;

  beforeEach(async () => {
    detalleVentasService = createServiceMock();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [DetalleVentasController],
      providers: [
        {
          provide: DetalleVentasService,
          useValue: detalleVentasService,
        },
      ],
    }).compile();

    controller = module.get<DetalleVentasController>(DetalleVentasController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should return all sale details from DetalleVentasService.findAll', async () => {
    const detalles = [{ id: 1, cantidad: 2, precioUnitario: 50 }];
    detalleVentasService.findAll.mockResolvedValue(detalles);

    const result = await controller.findAll();

    expect(detalleVentasService.findAll).toHaveBeenCalled();
    expect(result).toEqual(detalles);
  });

  it('should return one sale detail by id from DetalleVentasService.findOne', async () => {
    const detalle = { id: 1, cantidad: 2, precioUnitario: 50 };
    detalleVentasService.findOne.mockResolvedValue(detalle);

    const result = await controller.findOne('1' as any);

    expect(detalleVentasService.findOne).toHaveBeenCalledWith(1);
    expect(result).toEqual(detalle);
  });

  it('should create a sale detail using DetalleVentasService.create', async () => {
    const dto = { ventaId: 1, libroId: 3, cantidad: 2, precioUnitario: 50 };
    const created = { id: 1, ...dto };
    detalleVentasService.create.mockResolvedValue(created);

    const result = await controller.create(dto as any);

    expect(detalleVentasService.create).toHaveBeenCalledWith(dto);
    expect(result).toEqual(created);
  });

  it('should update a sale detail using DetalleVentasService.update', async () => {
    const dto = { cantidad: 3 };
    const updated = { id: 1, cantidad: 3, precioUnitario: 50 };
    detalleVentasService.update.mockResolvedValue(updated);

    const result = await controller.update('1' as any, dto as any);

    expect(detalleVentasService.update).toHaveBeenCalledWith(1, dto);
    expect(result).toEqual(updated);
  });

  it('should remove a sale detail using DetalleVentasService.remove', async () => {
    const removed = { id: 1, cantidad: 3, precioUnitario: 50 };
    detalleVentasService.remove.mockResolvedValue(removed);

    const result = await controller.remove('1' as any);

    expect(detalleVentasService.remove).toHaveBeenCalledWith(1);
    expect(result).toEqual(removed);
  });
});