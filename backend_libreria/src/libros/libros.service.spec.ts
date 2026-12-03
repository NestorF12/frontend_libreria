import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { LibrosService } from './libros.service';
import { Libro } from './entities/libro.entity';
import { Editorial } from '../editoriales/entities/editorial.entity';
import { createRepositoryMock } from '../common/testing/mocks';

describe('LibrosService', () => {
  let service: LibrosService;
  let libroRepository: ReturnType<typeof createRepositoryMock>;
  let editorialRepository: ReturnType<typeof createRepositoryMock>;

  beforeEach(async () => {
    libroRepository = createRepositoryMock();
    editorialRepository = createRepositoryMock();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LibrosService,
        {
          provide: getRepositoryToken(Libro),
          useValue: libroRepository,
        },
        {
          provide: getRepositoryToken(Editorial),
          useValue: editorialRepository,
        },
      ],
    }).compile();

    service = module.get<LibrosService>(LibrosService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should throw BadRequestException if stock is negative on create', async () => {
    await expect(
      service.create({ titulo: 'Libro prueba', stock: -5 } as any),
    ).rejects.toThrow(BadRequestException);
  });

  it('should throw NotFoundException if findOne does not find a book', async () => {
    libroRepository.findOne.mockResolvedValue(null);

    await expect(service.findOne(123)).rejects.toThrow(NotFoundException);
  });
});