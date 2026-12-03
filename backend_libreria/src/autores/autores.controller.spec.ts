import { Test, TestingModule } from '@nestjs/testing';
import { AutoresController } from './autores.controller';
import { AutoresService } from './autores.service';
import { createServiceMock } from '../common/testing/mocks';

describe('AutoresController', () => {
  let controller: AutoresController;
  let autoresService: ReturnType<typeof createServiceMock>;

  beforeEach(async () => {
    autoresService = createServiceMock();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AutoresController],
      providers: [
        {
          provide: AutoresService,
          useValue: autoresService,
        },
      ],
    }).compile();

    controller = module.get<AutoresController>(AutoresController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should return all authors from AutoresService.findAll', async () => {
    const autores = [{ id: 1, nombre: 'Gabriel García Márquez' }];
    autoresService.findAll.mockResolvedValue(autores);

    const result = await controller.findAll();

    expect(autoresService.findAll).toHaveBeenCalled();
    expect(result).toEqual(autores);
  });

  it('should return one author by id from AutoresService.findOne', async () => {
    const autor = { id: 1, nombre: 'Jorge Luis Borges' };
    autoresService.findOne.mockResolvedValue(autor);

    const result = await controller.findOne(1);

    expect(autoresService.findOne).toHaveBeenCalledWith(1);
    expect(result).toEqual(autor);
  });

  it('should create an author using AutoresService.create', async () => {
    const dto = { nombre: 'Isabel Allende' };
    const creado = { id: 2, ...dto };
    autoresService.create.mockResolvedValue(creado);

    const result = await controller.create(dto as any);

    expect(autoresService.create).toHaveBeenCalledWith(dto);
    expect(result).toEqual(creado);
  });

  it('should update an author using AutoresService.update', async () => {
    const dto = { nombre: 'Isabel Allende (edición)' };
    const actualizado = { id: 2, ...dto };
    autoresService.update.mockResolvedValue(actualizado);

    const result = await controller.update(2, dto as any);

    expect(autoresService.update).toHaveBeenCalledWith(2, dto);
    expect(result).toEqual(actualizado);
  });

  it('should remove an author using AutoresService.remove', async () => {
    const eliminado = { id: 2, nombre: 'Isabel Allende' };
    autoresService.remove.mockResolvedValue(eliminado);

    const result = await controller.remove(2);

    expect(autoresService.remove).toHaveBeenCalledWith(2);
    expect(result).toEqual(eliminado);
  });
});