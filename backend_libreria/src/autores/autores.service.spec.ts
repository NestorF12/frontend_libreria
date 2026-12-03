import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';
import { AutoresService } from './autores.service';
import { Autor } from './entities/autor.entity';
import { createRepositoryMock } from '../common/testing/mocks';

describe('AutoresService', () => {
  let service: AutoresService;
  let autorRepository: ReturnType<typeof createRepositoryMock>;

  beforeEach(async () => {
    autorRepository = createRepositoryMock();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AutoresService,
        {
          provide: getRepositoryToken(Autor),
          useValue: autorRepository,
        },
      ],
    }).compile();

    service = module.get<AutoresService>(AutoresService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should return all authors', async () => {
    const autores = [{ id: 1, nombre: 'Gabriel García Márquez' }];
    autorRepository.find.mockResolvedValue(autores);

    const result = await service.findAll();

    expect(autorRepository.find).toHaveBeenCalled();
    expect(result).toEqual(autores);
  });

  it('should return one author by id', async () => {
    const autor = { id: 1, nombre: 'Jorge Luis Borges' };
    autorRepository.findOne.mockResolvedValue(autor);

    const result = await service.findOne(1);

    expect(autorRepository.findOne).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ id: 1 }),
      }),
    );
    expect(result).toEqual(autor);
  });

  it('should throw NotFoundException if author is not found', async () => {
    autorRepository.findOne.mockResolvedValue(null);

    await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
  });

  it('should create and save a new author', async () => {
    const dto = { nombre: 'Isabel Allende' };
    const created = { id: 2, ...dto };
    autorRepository.create.mockReturnValue(created);
    autorRepository.save.mockResolvedValue(created);

    const result = await service.create(dto as any);

    expect(autorRepository.create).toHaveBeenCalledWith(dto);
    expect(autorRepository.save).toHaveBeenCalledWith(created);
    expect(result).toEqual(created);
  });

  it('should update an existing author', async () => {
    const existing = { id: 1, nombre: 'Autor inicial' };
    const dto = { nombre: 'Autor actualizado' };
    const updated = { ...existing, ...dto };

    autorRepository.findOne.mockResolvedValue(existing);
    autorRepository.merge.mockImplementation((target, patch) =>
      Object.assign(target, patch),
    );
    autorRepository.save.mockResolvedValue(updated);

    const result = await service.update(1, dto as any);

    expect(autorRepository.save).toHaveBeenCalled();
    expect(result).toEqual(updated);
  });

  it('should remove an existing author', async () => {
    const existing = { id: 1, nombre: 'Autor a eliminar' };
    autorRepository.findOne.mockResolvedValue(existing);
    autorRepository.remove.mockResolvedValue(existing);

    const result = await service.remove(1);

    expect(autorRepository.remove).toHaveBeenCalledWith(existing);
    expect(result).toEqual(existing);
  });
});