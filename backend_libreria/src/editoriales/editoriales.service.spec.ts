import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';
import { EditorialesService } from './editoriales.service';
import { Editorial } from './entities/editorial.entity';
import { createRepositoryMock } from '../common/testing/mocks';

describe('EditorialesService', () => {
  let service: EditorialesService;
  let editorialRepository: ReturnType<typeof createRepositoryMock>;

  beforeEach(async () => {
    editorialRepository = createRepositoryMock();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EditorialesService,
        {
          provide: getRepositoryToken(Editorial),
          useValue: editorialRepository,
        },
      ],
    }).compile();

    service = module.get<EditorialesService>(EditorialesService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should return all publishers', async () => {
    const editoriales = [{ id: 1, nombre: 'Planeta' }];
    editorialRepository.find.mockResolvedValue(editoriales);

    const result = await service.findAll();

    expect(editorialRepository.find).toHaveBeenCalled();
    expect(result).toEqual(editoriales);
  });

  it('should return one publisher by id', async () => {
    const editorial = { id: 1, nombre: 'Planeta' };
    editorialRepository.findOne.mockResolvedValue(editorial);
    editorialRepository.findOneBy.mockResolvedValue(editorial);

    const result = await service.findOne(1);

    expect(result).toEqual(editorial);
  });

  it('should throw NotFoundException if publisher is not found', async () => {
    editorialRepository.findOne.mockResolvedValue(null);
    editorialRepository.findOneBy.mockResolvedValue(null);

    await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
  });

  it('should create and save a new publisher', async () => {
    const dto = {
      nombre: 'Alfaguara',
      ciudad: 'Madrid',
      pais: 'España',
      direccion: 'Calle Gran Vía 32',
      telefono: '915001122',
      correo: 'contacto@alfaguara.com',
    };
    const created = { id: 2, ...dto, correo: 'contacto@alfaguara.com' };
    editorialRepository.create.mockReturnValue(created);
    editorialRepository.save.mockResolvedValue(created);

    const result = await service.create(dto as any);

    expect(editorialRepository.create).toHaveBeenCalled();
    expect(editorialRepository.save).toHaveBeenCalledWith(created);
    expect(result).toEqual(created);
  });

  it('should remove an existing publisher', async () => {
    const existing = { id: 1, nombre: 'Planeta' };
    editorialRepository.findOne.mockResolvedValue(existing);
    editorialRepository.findOneBy.mockResolvedValue(existing);
    editorialRepository.remove.mockResolvedValue(existing);

    const result = await service.remove(1);

    expect(editorialRepository.remove).toHaveBeenCalledWith(existing);
    expect(result).toEqual(existing);
  });
});