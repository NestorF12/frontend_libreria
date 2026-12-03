import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';
import { OpinionesService } from './opiniones.service';
import { Opinion } from './entities/opinion.entity';
import { Libro } from '../libros/entities/libro.entity';
import { Editorial } from '../editoriales/entities/editorial.entity';
import { Usuario } from '../usuarios/entities/usuario.entity';
import { DetalleVenta } from '../detalle_ventas/entities/detalle_venta.entity';
import {
  createRepositoryMock,
  createQueryBuilderMock,
} from '../common/testing/mocks';

describe('OpinionesService', () => {
  let service: OpinionesService;
  let opinionRepository: ReturnType<typeof createRepositoryMock>;
  let libroRepository: ReturnType<typeof createRepositoryMock>;
  let editorialRepository: ReturnType<typeof createRepositoryMock>;
  let usuarioRepository: ReturnType<typeof createRepositoryMock>;
  let detalleVentaRepository: ReturnType<typeof createRepositoryMock>;
  let queryBuilderMock: ReturnType<typeof createQueryBuilderMock>;

  beforeEach(async () => {
    opinionRepository = createRepositoryMock();
    libroRepository = createRepositoryMock();
    editorialRepository = createRepositoryMock();
    usuarioRepository = createRepositoryMock();
    detalleVentaRepository = createRepositoryMock();

    queryBuilderMock = createQueryBuilderMock();
    queryBuilderMock.getCount.mockResolvedValue(1);
    detalleVentaRepository.createQueryBuilder.mockReturnValue(queryBuilderMock);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OpinionesService,
        { provide: getRepositoryToken(Opinion), useValue: opinionRepository },
        { provide: getRepositoryToken(Libro), useValue: libroRepository },
        { provide: getRepositoryToken(Editorial), useValue: editorialRepository },
        { provide: getRepositoryToken(Usuario), useValue: usuarioRepository },
        {
          provide: getRepositoryToken(DetalleVenta),
          useValue: detalleVentaRepository,
        },
      ],
    }).compile();

    service = module.get<OpinionesService>(OpinionesService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should return all reviews', async () => {
    const opiniones = [{ id: 1, comentario: 'Excelente libro', calificacion: 5 }];
    opinionRepository.find.mockResolvedValue(opiniones);

    const result = await service.findAll();

    expect(opinionRepository.find).toHaveBeenCalled();
    expect(result).toEqual(opiniones);
  });

  it('should return one review by id', async () => {
    const opinion = { id: 1, comentario: 'Muy recomendable', calificacion: 4 };
    opinionRepository.findOne.mockResolvedValue(opinion);

    const result = await service.findOne(1);

    expect(opinionRepository.findOne).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ id: 1 }),
      }),
    );
    expect(result).toEqual(opinion);
  });

  it('should throw NotFoundException if review is not found', async () => {
    opinionRepository.findOne.mockResolvedValue(null);

    await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
  });

  it('should create and save a new review', async () => {
    const dto = {
      usuarioId: 1,
      libroId: 1,
      editorialId: 1,
      detalleVentaId: 1,
      comentario: 'Gran lectura',
      calificacion: 5,
    };
    const created = { id: 2, ...dto };

    usuarioRepository.findOneBy.mockResolvedValue({ id: 1 });
    usuarioRepository.findOne.mockResolvedValue({ id: 1 });
    libroRepository.findOneBy.mockResolvedValue({ id: 1 });
    libroRepository.findOne.mockResolvedValue({ id: 1 });
    editorialRepository.findOneBy.mockResolvedValue({ id: 1 });
    editorialRepository.findOne.mockResolvedValue({ id: 1 });
    detalleVentaRepository.findOneBy.mockResolvedValue({ id: 1 });
    detalleVentaRepository.findOne.mockResolvedValue({ id: 1 });

    opinionRepository.create.mockReturnValue(created);
    opinionRepository.save.mockResolvedValue(created);

    const result = await service.create(dto as any);

    expect(opinionRepository.save).toHaveBeenCalledWith(created);
    expect(result).toEqual(created);
  });

  it('should remove an existing review', async () => {
    const existing = { id: 1, comentario: 'Opinión a eliminar', calificacion: 3 };
    opinionRepository.findOne.mockResolvedValue(existing);
    opinionRepository.remove.mockResolvedValue(existing);

    const result = await service.remove(1);

    expect(opinionRepository.remove).toHaveBeenCalledWith(existing);
    expect(result).toEqual(existing);
  });
});