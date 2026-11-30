import { Injectable, NotFoundException } from '@nestjs/common';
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

  // CREATE: Registrar un nuevo libro
  async create(createLibroDto: CreateLibroDto) {
    const { editorialesIds, ...datosLibro } = createLibroDto;
    const editoriales = await this.buscarEditorialesPorIds(editorialesIds);

    const nuevoLibro = this.libroRepository.create({
      ...datosLibro,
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
    const libro = await this.findOne(id);
    const { editorialesIds, ...datosActualizados } = updateLibroDto;

    if (editorialesIds !== undefined) {
      libro.editoriales = await this.buscarEditorialesPorIds(editorialesIds);
    }

    this.libroRepository.merge(libro, datosActualizados);
    return await this.libroRepository.save(libro);
  }

  // DELETE: Eliminar un libro
  async remove(id: number) {
    const libro = await this.findOne(id);
    return await this.libroRepository.remove(libro);
  }
}