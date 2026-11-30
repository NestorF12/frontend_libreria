// src/ventas/ventas.service.ts
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  HttpException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Venta } from './entities/venta.entity';
import { DetalleVenta } from '../detalle_ventas/entities/detalle_venta.entity';
import { CreateVentaDto } from './dto/create-venta.dto';
import { Usuario } from '../usuarios/entities/usuario.entity';
import { Libro } from '../libros/entities/libro.entity';

@Injectable()
export class VentasService {
  constructor(
    @InjectRepository(Venta)
    private readonly ventaRepository: Repository<Venta>,

    @InjectRepository(Usuario)
    private readonly usuarioRepository: Repository<Usuario>,

    @InjectRepository(Libro)
    private readonly libroRepository: Repository<Libro>,

    private readonly dataSource: DataSource,
  ) {}

  async create(createVentaDto: CreateVentaDto): Promise<Venta> {
    const { usuarioId, detalles } = createVentaDto;

    if (!detalles || detalles.length === 0) {
      throw new BadRequestException('La venta debe incluir al menos un libro');
    }

    // 1. Verificar si el usuario existe
    const usuario = await this.usuarioRepository.findOneBy({ id: usuarioId });
    if (!usuario) {
      throw new NotFoundException(`Usuario con ID ${usuarioId} no encontrado`);
    }

    // 2. Transacción atómica para venta, detalles y descuento de stock
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      let totalVenta = 0;
      const detallesVenta: DetalleVenta[] = [];

      for (const item of detalles) {
        if (!item.cantidad || item.cantidad <= 0) {
          throw new BadRequestException('La cantidad por libro debe ser mayor a 0');
        }

        // Bloqueo pesimista solo sobre la fila de 'libros' (evita LEFT/OUTER JOIN con FOR UPDATE)
        const libro = await queryRunner.manager
          .createQueryBuilder(Libro, 'libro')
          .setLock('pessimistic_write')
          .where('libro.id = :id', { id: item.libroId })
          .getOne();

        if (!libro) {
          throw new NotFoundException(`Libro con ID ${item.libroId} no encontrado`);
        }

        if (libro.stock <= 0) {
          throw new BadRequestException(`Libro agotado: "${libro.titulo}" no tiene stock disponible`);
        }

        if (libro.stock < item.cantidad) {
          throw new BadRequestException(
            `Stock insuficiente para "${libro.titulo}". Stock disponible: ${libro.stock}, solicitado: ${item.cantidad}`,
          );
        }

        // Descontar stock y persistir en la misma transacción
        libro.stock = libro.stock - item.cantidad;
        await queryRunner.manager.save(Libro, libro);

        const precioUnitario = Number(libro.precio);
        const subtotal = precioUnitario * item.cantidad;
        totalVenta += subtotal;

        const detalle = queryRunner.manager.create(DetalleVenta, {
          cantidad: item.cantidad,
          precioUnitario,
          subtotal,
          libro,
        });

        detallesVenta.push(detalle);
      }

      // 3. Crear y guardar la cabecera de la venta
      const nuevaVenta = queryRunner.manager.create(Venta, {
        usuario,
        total: totalVenta,
        estado: 'completado',
        detalles: detallesVenta,
      });

      const ventaGuardada = await queryRunner.manager.save(Venta, nuevaVenta);

      await queryRunner.commitTransaction();
      return ventaGuardada;
    } catch (error: any) {
      await queryRunner.rollbackTransaction();

      if (error instanceof HttpException) {
        throw error;
      }

      throw new BadRequestException(`Error al procesar la venta: ${error.message}`);
    } finally {
      await queryRunner.release();
    }
  }

  async findAll(): Promise<Venta[]> {
    return await this.ventaRepository.find({
      relations: {
        usuario: true,
        detalles: {
          libro: true,
        },
      },
    });
  }

  async findOne(id: number): Promise<Venta> {
    const venta = await this.ventaRepository.findOne({
      where: { id },
      relations: {
        usuario: true,
        detalles: {
          libro: true,
        },
      },
    });

    if (!venta) {
      throw new NotFoundException(`Venta con ID ${id} no encontrada`);
    }

    return venta;
  }
}