import { Test, TestingModule } from '@nestjs/testing';
import { CategoriasController } from './categorias.controller';
import { CategoriasService } from './categorias.service';
import { createServiceMock } from '../common/testing/mocks';

describe('CategoriasController', () => {
  let controller: CategoriasController;
  let categoriasService: ReturnType<typeof createServiceMock>;

  beforeEach(async () => {
    categoriasService = createServiceMock();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [CategoriasController],
      providers: [
        {
          provide: CategoriasService,
          useValue: categoriasService,
        },
      ],
    }).compile();

    controller = module.get<CategoriasController>(CategoriasController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should return all categories from CategoriasService.findAll', async () => {
    const categorias = [{ id: 1, nombre: 'Ficción' }];
    categoriasService.findAll.mockResolvedValue(categorias);

    const result = await controller.findAll();

    expect(categoriasService.findAll).toHaveBeenCalled();
    expect(result).toEqual(categorias);
  });

  it('should return one category by id from CategoriasService.findOne', async () => {
    const categoria = { id: 1, nombre: 'Historia' };
    categoriasService.findOne.mockResolvedValue(categoria);

    const result = await controller.findOne(1);

    expect(categoriasService.findOne).toHaveBeenCalledWith(1);
    expect(result).toEqual(categoria);
  });

  it('should create a category using CategoriasService.create', async () => {
    const dto = { nombre: 'Ciencia' };
    const created = { id: 2, ...dto };
    categoriasService.create.mockResolvedValue(created);

    const result = await controller.create(dto as any);

    expect(categoriasService.create).toHaveBeenCalledWith(dto);
    expect(result).toEqual(created);
  });

  it('should update a category using CategoriasService.update', async () => {
    const dto = { nombre: 'Ciencia ficción' };
    const updated = { id: 2, ...dto };
    categoriasService.update.mockResolvedValue(updated);

    const result = await controller.update(2, dto as any);

    expect(categoriasService.update).toHaveBeenCalledWith(2, dto);
    expect(result).toEqual(updated);
  });

  it('should remove a category using CategoriasService.remove', async () => {
    const removed = { id: 2, nombre: 'Ciencia ficción' };
    categoriasService.remove.mockResolvedValue(removed);

    const result = await controller.remove(2);

    expect(categoriasService.remove).toHaveBeenCalledWith(2);
    expect(result).toEqual(removed);
  });
});