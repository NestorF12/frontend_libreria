import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Libro } from './entities/libro.entity';
import { Editorial } from '../editoriales/entities/editorial.entity';
import { CreateLibroDto } from './dto/create-libro.dto';
import { UpdateLibroDto } from './dto/update-libro.dto';

@Injectable()
export class LibrosService {
  constructor(
    @InjectRepository(Libro)
    private readonly libroRepository: Repository<Libro>,
    @InjectRepository(Editorial)
    private readonly editorialRepository: Repository<Editorial>,
  ) {}

  private async buscarEditorialesPorIds(
    editorialesIds: number[],
  ): Promise<Editorial[]> {
    if (!editorialesIds || editorialesIds.length === 0) {
      return [];
    }

    const editoriales = await this.editorialRepository.findBy({
      id: In(editorialesIds),
    });

    if (editoriales.length !== editorialesIds.length) {
      const encontrados = new Set(editoriales.map((e) => e.id));
      const faltantes = editorialesIds.filter((id) => !encontrados.has(id));
      throw new NotFoundException(
        `Editorial(es) con ID(s) ${faltantes.join(', ')} no encontrada(s)`,
      );
    }

    return editoriales;
  }

  private validarStock(stock?: number) {
    if (stock !== undefined && stock < 0) {
      throw new BadRequestException('El stock del libro no puede ser negativo');
    }
  }

  // CREATE: Registrar un nuevo libro
  async create(createLibroDto: CreateLibroDto) {
    this.validarStock(createLibroDto.stock);

    const { editorialesIds, ...datosLibro } = createLibroDto;
    const editoriales = await this.buscarEditorialesPorIds(editorialesIds ?? []);

    const nuevoLibro = this.libroRepository.create({
      ...datosLibro,
      stock: datosLibro.stock ?? 0,
      editoriales,
    });

    return await this.libroRepository.save(nuevoLibro);
  }

  // READ: Listar todos los libros
  async findAll() {
    return await this.libroRepository.find({
      relations: {
        autor: true,
        categoria: true,
        editoriales: true,
      },
    });
  }

  // READ: Buscar un libro por su ID
  async findOne(id: number) {
    const libro = await this.libroRepository.findOne({
      where: { id },
      relations: {
        autor: true,
        categoria: true,
        editoriales: true,
      },
    });

    if (!libro) {
      throw new NotFoundException(`Libro con ID ${id} no encontrado`);
    }

    return libro;
  }

  // UPDATE: Actualizar un libro existente
async update(id: number, updateLibroDto: UpdateLibroDto) {
  this.validarStock(updateLibroDto.stock);

  const libro = await this.findOne(id);
  const { editorialesIds, autorId, categoriaId, ...datosActualizados } =
    updateLibroDto as UpdateLibroDto & {
      autorId?: number;
      categoriaId?: number;
    };

  if (editorialesIds !== undefined) {
    libro.editoriales = await this.buscarEditorialesPorIds(editorialesIds);
  }

  if (autorId !== undefined) {
    libro.autor = { id: autorId } as Libro['autor'];
  }

  if (categoriaId !== undefined) {
    libro.categoria = { id: categoriaId } as Libro['categoria'];
  }

  this.libroRepository.merge(libro, datosActualizados);
  await this.libroRepository.save(libro);

  // Devuelve el libro ya con sus relaciones actualizadas
  return await this.findOne(id);
}

  // DELETE: Eliminar un libro
  async remove(id: number) {
    const libro = await this.findOne(id);
    return await this.libroRepository.remove(libro);
  }
}