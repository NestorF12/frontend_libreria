import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Editorial } from './entities/editorial.entity';
import { CreateEditorialDto } from './dto/create-editorial.dto';
import { UpdateEditorialDto } from './dto/update-editorial.dto';

@Injectable()
export class EditorialesService {
  constructor(
    @InjectRepository(Editorial)
    private readonly editorialRepository: Repository<Editorial>,
  ) {}

  async create(createEditorialDto: CreateEditorialDto): Promise<Editorial> {
    const existe = await this.editorialRepository.findOneBy({
      nombre: createEditorialDto.nombre.trim(),
    });

    if (existe) {
      throw new ConflictException('La editorial ya existe');
    }

    const editorial = this.editorialRepository.create({
      nombre: createEditorialDto.nombre.trim(),
      ciudad: createEditorialDto.ciudad.trim(),
      pais: createEditorialDto.pais.trim(),
      direccion: createEditorialDto.direccion.trim(),
      telefono: createEditorialDto.telefono.trim(),
      correo: createEditorialDto.correo.trim().toLowerCase(),
    });

    return await this.editorialRepository.save(editorial);
  }

  async findAll(): Promise<Editorial[]> {
    return await this.editorialRepository.find({
      order: { nombre: 'ASC' },
    });
  }

  async findOne(id: number): Promise<Editorial> {
    const editorial = await this.editorialRepository.findOne({
      where: { id },
      relations: { libros: true },
    });

    if (!editorial) {
      throw new NotFoundException(`Editorial con ID ${id} no encontrada`);
    }

    return editorial;
  }

  async update(
    id: number,
    updateEditorialDto: UpdateEditorialDto,
  ): Promise<Editorial> {
    const editorial = await this.findOne(id);

    if (updateEditorialDto.nombre) {
      const duplicada = await this.editorialRepository.findOneBy({
        nombre: updateEditorialDto.nombre.trim(),
      });
      if (duplicada && duplicada.id !== id) {
        throw new ConflictException('Ya existe otra editorial con ese nombre');
      }
      editorial.nombre = updateEditorialDto.nombre.trim();
    }

    if (updateEditorialDto.ciudad) {
      editorial.ciudad = updateEditorialDto.ciudad.trim();
    }
    if (updateEditorialDto.pais) {
      editorial.pais = updateEditorialDto.pais.trim();
    }
    if (updateEditorialDto.direccion) {
      editorial.direccion = updateEditorialDto.direccion.trim();
    }
    if (updateEditorialDto.telefono) {
      editorial.telefono = updateEditorialDto.telefono.trim();
    }
    if (updateEditorialDto.correo) {
      editorial.correo = updateEditorialDto.correo.trim().toLowerCase();
    }

    return await this.editorialRepository.save(editorial);
  }

  async remove(id: number): Promise<Editorial> {
    const editorial = await this.findOne(id);
    return await this.editorialRepository.remove(editorial);
  }
}