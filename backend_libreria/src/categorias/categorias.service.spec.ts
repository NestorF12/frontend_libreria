import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';
import { CategoriasService } from './categorias.service';
import { Categoria } from './entities/categoria.entity';
import { createRepositoryMock } from '../common/testing/mocks';

describe('CategoriasService', () => {
  let service: CategoriasService;
  let categoriaRepository: ReturnType<typeof createRepositoryMock>;

  beforeEach(async () => {
    categoriaRepository = createRepositoryMock();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CategoriasService,
        {
          provide: getRepositoryToken(Categoria),
          useValue: categoriaRepository,
        },
      ],
    }).compile();

    service = module.get<CategoriasService>(CategoriasService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should return all categories', async () => {
    const categorias = [{ id: 1, nombre: 'Ficción' }];
    categoriaRepository.find.mockResolvedValue(categorias);

    const result = await service.findAll();

    expect(categoriaRepository.find).toHaveBeenCalled();
    expect(result).toEqual(categorias);
  });

  it('should throw NotFoundException if category is not found', async () => {
    categoriaRepository.findOne.mockResolvedValue(null);

    await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
  });
});