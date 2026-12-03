import { Test, TestingModule } from '@nestjs/testing';
import { VentasController } from './ventas.controller';
import { VentasService } from './ventas.service';
import { createServiceMock } from '../common/testing/mocks';

describe('VentasController', () => {
  let controller: VentasController;
  let ventasService: ReturnType<typeof createServiceMock>;

  beforeEach(async () => {
    ventasService = createServiceMock();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [VentasController],
      providers: [
        {
          provide: VentasService,
          useValue: ventasService,
        },
      ],
    }).compile();

    controller = module.get<VentasController>(VentasController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should return all sales from VentasService.findAll', async () => {
    const ventas = [{ id: 1, total: 120 }];
    ventasService.findAll.mockResolvedValue(ventas);

    const result = await controller.findAll();

    expect(ventasService.findAll).toHaveBeenCalled();
    expect(result).toEqual(ventas);
  });

  it('should return one sale by id from VentasService.findOne', async () => {
    const venta = { id: 1, total: 120 };
    ventasService.findOne.mockResolvedValue(venta);

    const result = await controller.findOne('1' as any);

    expect(ventasService.findOne).toHaveBeenCalledWith(1);
    expect(result).toEqual(venta);
  });

  it('should create a sale using VentasService.create', async () => {
    const dto = { usuarioId: 1, total: 150 };
    const created = { id: 2, ...dto };
    ventasService.create.mockResolvedValue(created);

    const result = await controller.create(dto as any);

    expect(ventasService.create).toHaveBeenCalledWith(dto);
    expect(result).toEqual(created);
  });

  it('should remove a sale using VentasService.remove', async () => {
    const removed = { id: 2, usuarioId: 1, total: 180 };
    ventasService.remove.mockResolvedValue(removed);

    const result = await controller.remove('2' as any);

    expect(ventasService.remove).toHaveBeenCalledWith(2);
    expect(result).toEqual(removed);
  });
});