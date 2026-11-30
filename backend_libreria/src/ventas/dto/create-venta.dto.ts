// src/ventas/dto/create-venta.dto.ts
import {
  IsArray,
  IsNotEmpty,
  IsNumber,
  IsInt,
  Min,
  ArrayMinSize,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

class DetalleVentaDto {
  @ApiProperty({ example: 1, description: 'ID del libro que se está comprando' })
  @IsNotEmpty({ message: 'El ID del libro es obligatorio' })
  @IsInt({ message: 'El ID del libro debe ser un número entero' })
  libroId: number;

  @ApiProperty({ example: 2, description: 'Cantidad de ejemplares' })
  @IsNotEmpty({ message: 'La cantidad es obligatoria' })
  @IsNumber()
  @IsInt({ message: 'La cantidad debe ser un número entero' })
  @Min(1, { message: 'La cantidad debe ser al menos 1' })
  cantidad: number;
}

export class CreateVentaDto {
  @ApiProperty({ example: 1, description: 'ID del usuario que realiza la compra' })
  @IsNotEmpty({ message: 'El ID del usuario es obligatorio' })
  @IsInt({ message: 'El ID del usuario debe ser un número entero' })
  usuarioId: number;

  @ApiProperty({
    type: [DetalleVentaDto],
    description: 'Lista de libros y cantidades en el carrito',
  })
  @IsArray()
  @ArrayMinSize(1, { message: 'La venta debe incluir al menos un producto' })
  @ValidateNested({ each: true })
  @Type(() => DetalleVentaDto)
  detalles: DetalleVentaDto[];
}