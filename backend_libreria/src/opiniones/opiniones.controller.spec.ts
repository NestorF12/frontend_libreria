import { Test, TestingModule } from '@nestjs/testing';
import { OpinionesController } from './opiniones.controller';
import { OpinionesService } from './opiniones.service';
import { createServiceMock } from '../common/testing/mocks';

describe('OpinionesController', () => {
  let controller: OpinionesController;
  let opinionesService: ReturnType<typeof createServiceMock>;

  beforeEach(async () => {
    opinionesService = createServiceMock();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [OpinionesController],
      providers: [
        {
          provide: OpinionesService,
          useValue: opinionesService,
        },
      ],
    }).compile();

    controller = module.get<OpinionesController>(OpinionesController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should return all reviews from OpinionesService.findAll', async () => {
    const opiniones = [{ id: 1, comentario: 'Excelente libro', calificacion: 5 }];
    opinionesService.findAll.mockResolvedValue(opiniones);

    const result = await controller.findAll();

    expect(opinionesService.findAll).toHaveBeenCalled();
    expect(result).toEqual(opiniones);
  });

  it('should return one review by id from OpinionesService.findOne', async () => {
    const opinion = { id: 1, comentario: 'Muy recomendable', calificacion: 4 };
    opinionesService.findOne.mockResolvedValue(opinion);

    const result = await controller.findOne('1' as any);

    expect(opinionesService.findOne).toHaveBeenCalledWith('1');
    expect(result).toEqual(opinion);
  });

  it('should create a review using OpinionesService.create', async () => {
    const dto = { libroId: 1, comentario: 'Gran lectura', calificacion: 5 };
    const created = { id: 2, ...dto };
    opinionesService.create.mockResolvedValue(created);

    const result = await controller.create(dto as any);

    expect(opinionesService.create).toHaveBeenCalledWith(dto);
    expect(result).toEqual(created);
  });

  it('should update a review using OpinionesService.update', async () => {
    const dto = { comentario: 'Comentario actualizado', calificacion: 4 };
    const updated = { id: 2, ...dto };
    opinionesService.update.mockResolvedValue(updated);

    const result = await controller.update('2' as any, dto as any);

    expect(opinionesService.update).toHaveBeenCalledWith('2', dto);
    expect(result).toEqual(updated);
  });

  it('should remove a review using OpinionesService.remove', async () => {
    const removed = { id: 2, comentario: 'Comentario eliminado', calificacion: 4 };
    opinionesService.remove.mockResolvedValue(removed);

    const result = await controller.remove('2' as any);

    expect(opinionesService.remove).toHaveBeenCalledWith('2');
    expect(result).toEqual(removed);
  });
});