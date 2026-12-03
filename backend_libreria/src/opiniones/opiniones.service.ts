import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Opinion } from './entities/opinion.entity';
import { Libro } from '../libros/entities/libro.entity';
import { Editorial } from '../editoriales/entities/editorial.entity';
import { Usuario } from '../usuarios/entities/usuario.entity';
import { DetalleVenta } from '../detalle_ventas/entities/detalle_venta.entity';
import { CreateOpinionDto } from './dto/create-opinion.dto';
import { UpdateOpinionDto } from './dto/update-opinion.dto';

@Injectable()
export class OpinionesService {
  constructor(
    @InjectRepository(Opinion)
    private readonly opinionRepository: Repository<Opinion>,
    @InjectRepository(Libro)
    private readonly libroRepository: Repository<Libro>,
    @InjectRepository(Editorial)
    private readonly editorialRepository: Repository<Editorial>,
    @InjectRepository(Usuario)
    private readonly usuarioRepository: Repository<Usuario>,
    @InjectRepository(DetalleVenta)
    private readonly detalleVentaRepository: Repository<DetalleVenta>,
  ) {}

  private async usuarioComproLibro(usuarioId: number, libroId: number): Promise<boolean> {
    const cantidadCompras = await this.detalleVentaRepository
      .createQueryBuilder('detalle')
      .innerJoin('detalle.venta', 'venta')
      .innerJoin('venta.usuario', 'usuario')
      .innerJoin('detalle.libro', 'libro')
      .where('usuario.id = :usuarioId', { usuarioId })
      .andWhere('libro.id = :libroId', { libroId })
      .andWhere('venta.estado = :estado', { estado: 'completado' })
      .getCount();

    return cantidadCompras > 0;
  }

  async create(createOpinionDto: CreateOpinionDto): Promise<Opinion> {
    const usuario = await this.usuarioRepository.findOneBy({
      id: createOpinionDto.usuarioId,
    });
    if (!usuario) {
      throw new NotFoundException(
        `Usuario con ID ${createOpinionDto.usuarioId} no encontrado`,
      );
    }

    const libro = await this.libroRepository.findOneBy({
      id: createOpinionDto.libroId,
    });
    if (!libro) {
      throw new NotFoundException(
        `Libro con ID ${createOpinionDto.libroId} no encontrado`,
      );
    }

    const editorial = await this.editorialRepository.findOneBy({
      id: createOpinionDto.editorialId,
    });
    if (!editorial) {
      throw new NotFoundException(
        `Editorial con ID ${createOpinionDto.editorialId} no encontrada`,
      );
    }

    const comproLibro = await this.usuarioComproLibro(
      createOpinionDto.usuarioId,
      createOpinionDto.libroId,
    );
    if (!comproLibro) {
      throw new ForbiddenException(
        'Solo puedes dejar una opinión sobre libros que hayas comprado',
      );
    }

    const opinion = this.opinionRepository.create({
      usuario,
      libro,
      editorial,
      comentario: createOpinionDto.comentario.trim(),
      calificacion: createOpinionDto.calificacion,
    });

    return await this.opinionRepository.save(opinion);
  }

  async findAll(
    libroId?: number,
    editorialId?: number,
    usuarioId?: number,
  ): Promise<Opinion[]> {
    return await this.opinionRepository.find({
      where: {
        ...(libroId ? { libro: { id: libroId } } : {}),
        ...(editorialId ? { editorial: { id: editorialId } } : {}),
        ...(usuarioId ? { usuario: { id: usuarioId } } : {}),
      },
      order: { fechaCreacion: 'DESC' },
    });
  }

  async findOne(id: number): Promise<Opinion> {
    const opinion = await this.opinionRepository.findOne({
      where: { id },
    });

    if (!opinion) {
      throw new NotFoundException(`Opinión con ID ${id} no encontrada`);
    }

    return opinion;
  }

  async update(
    id: number,
    updateOpinionDto: UpdateOpinionDto,
  ): Promise<Opinion> {
    const opinion = await this.findOne(id);

    if (updateOpinionDto.usuarioId) {
      const usuario = await this.usuarioRepository.findOneBy({
        id: updateOpinionDto.usuarioId,
      });
      if (!usuario) {
        throw new NotFoundException(
          `Usuario con ID ${updateOpinionDto.usuarioId} no encontrado`,
        );
      }
      opinion.usuario = usuario;
    }

    if (updateOpinionDto.libroId) {
      const libro = await this.libroRepository.findOneBy({
        id: updateOpinionDto.libroId,
      });
      if (!libro) {
        throw new NotFoundException(
          `Libro con ID ${updateOpinionDto.libroId} no encontrado`,
        );
      }
      opinion.libro = libro;
    }

    if (updateOpinionDto.editorialId) {
      const editorial = await this.editorialRepository.findOneBy({
        id: updateOpinionDto.editorialId,
      });
      if (!editorial) {
        throw new NotFoundException(
          `Editorial con ID ${updateOpinionDto.editorialId} no encontrada`,
        );
      }
      opinion.editorial = editorial;
    }

    if (updateOpinionDto.comentario !== undefined) {
      opinion.comentario = updateOpinionDto.comentario.trim();
    }

    if (updateOpinionDto.calificacion !== undefined) {
      opinion.calificacion = updateOpinionDto.calificacion;
    }

    return await this.opinionRepository.save(opinion);
  }

  async remove(id: number): Promise<Opinion> {
    const opinion = await this.findOne(id);
    return await this.opinionRepository.remove(opinion);
  }
}