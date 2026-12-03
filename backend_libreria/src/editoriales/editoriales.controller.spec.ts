import { Test, TestingModule } from '@nestjs/testing';
import { EditorialesController } from './editoriales.controller';
import { EditorialesService } from './editoriales.service';
import { createServiceMock } from '../common/testing/mocks';

describe('EditorialesController', () => {
  let controller: EditorialesController;
  let editorialesService: ReturnType<typeof createServiceMock>;

  beforeEach(async () => {
    editorialesService = createServiceMock();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [EditorialesController],
      providers: [
        {
          provide: EditorialesService,
          useValue: editorialesService,
        },
      ],
    }).compile();

    controller = module.get<EditorialesController>(EditorialesController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should return all publishers from EditorialesService.findAll', async () => {
    const editoriales = [{ id: 1, nombre: 'Planeta' }];
    editorialesService.findAll.mockResolvedValue(editoriales);

    const result = await controller.findAll();

    expect(editorialesService.findAll).toHaveBeenCalled();
    expect(result).toEqual(editoriales);
  });

  it('should return one publisher by id from EditorialesService.findOne', async () => {
    const editorial = { id: 1, nombre: 'Planeta' };
    editorialesService.findOne.mockResolvedValue(editorial);

    const result = await controller.findOne('1' as any);

    expect(editorialesService.findOne).toHaveBeenCalled();
    expect(result).toEqual(editorial);
  });

  it('should create a publisher using EditorialesService.create', async () => {
    const dto = { nombre: 'Alfaguara' };
    const created = { id: 2, ...dto };
    editorialesService.create.mockResolvedValue(created);

    const result = await controller.create(dto as any);

    expect(editorialesService.create).toHaveBeenCalledWith(dto);
    expect(result).toEqual(created);
  });

  it('should update a publisher using EditorialesService.update', async () => {
    const dto = { nombre: 'Alfaguara Editores' };
    const updated = { id: 2, ...dto };
    editorialesService.update.mockResolvedValue(updated);

    const result = await controller.update('2' as any, dto as any);

    expect(editorialesService.update).toHaveBeenCalled();
    expect(result).toEqual(updated);
  });

  it('should remove a publisher using EditorialesService.remove', async () => {
    const removed = { id: 2, nombre: 'Alfaguara' };
    editorialesService.remove.mockResolvedValue(removed);

    const result = await controller.remove('2' as any);

    expect(editorialesService.remove).toHaveBeenCalled();
    expect(result).toEqual(removed);
  });
});