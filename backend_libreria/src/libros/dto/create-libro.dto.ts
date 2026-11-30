import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayUnique,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateLibroDto {
  @ApiProperty({ example: 'Cien años de soledad', maxLength: 150 })
  @IsNotEmpty({ message: 'El título es obligatorio' })
  @IsString()
  @MaxLength(150)
  titulo: string;

  @ApiPropertyOptional({ example: '978-3-16-148410-0', maxLength: 50 })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  isbn?: string;

  @ApiPropertyOptional({ example: 'https://ejemplo.com/portada.jpg', maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  portada?: string;

  @ApiProperty({ example: 85.0, minimum: 0 })
  @IsNotEmpty({ message: 'El precio es obligatorio' })
  @Type(() => Number)
  @IsNumber({}, { message: 'El precio debe ser un número' })
  @Min(0, { message: 'El precio no puede ser negativo' })
  precio: number;

  @ApiProperty({ example: 10, minimum: 0 })
  @IsNotEmpty({ message: 'El stock es obligatorio' })
  @Type(() => Number)
  @IsInt({ message: 'El stock debe ser un número entero' })
  @Min(0, { message: 'El stock no puede ser negativo' })
  stock: number;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'El ID de categoría debe ser un número entero' })
  categoriaId?: number;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'El ID de autor debe ser un número entero' })
  autorId?: number;

  @ApiPropertyOptional({ type: [Number], example: [1, 2] })
  @IsOptional()
  @IsArray({ message: 'editorialesIds debe ser un arreglo' })
  @ArrayUnique()
  @Type(() => Number)
  @IsInt({ each: true, message: 'Cada ID de editorial debe ser un número entero' })
  editorialesIds?: number[];
}