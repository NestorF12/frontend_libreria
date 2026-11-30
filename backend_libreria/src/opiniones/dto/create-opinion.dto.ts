import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateOpinionDto {
  @ApiProperty({ example: 1 })
  @IsNotEmpty({ message: 'El ID del usuario es obligatorio' })
  @IsInt({ message: 'El ID del usuario debe ser un número entero' })
  @IsPositive({ message: 'El ID del usuario debe ser positivo' })
  readonly usuarioId: number;

  @ApiProperty({ example: 1 })
  @IsNotEmpty({ message: 'El ID del libro es obligatorio' })
  @IsInt({ message: 'El ID del libro debe ser un número entero' })
  @IsPositive({ message: 'El ID del libro debe ser positivo' })
  readonly libroId: number;

  @ApiProperty({ example: 1 })
  @IsNotEmpty({ message: 'El ID de la editorial es obligatorio' })
  @IsInt({ message: 'El ID de la editorial debe ser un número entero' })
  @IsPositive({ message: 'El ID de la editorial debe ser positivo' })
  readonly editorialId: number;

  @ApiProperty({ example: 'Muy buena edición y explicación clara de los temas.' })
  @IsNotEmpty({ message: 'La opinión es obligatoria' })
  @IsString({ message: 'La opinión debe ser una cadena de texto' })
  @MaxLength(1000, { message: 'La opinión no debe exceder 1000 caracteres' })
  readonly comentario: string;

  @ApiPropertyOptional({ example: 5, minimum: 1, maximum: 5 })
  @IsOptional()
  @IsInt({ message: 'La calificación debe ser un número entero' })
  @Min(1, { message: 'La calificación mínima es 1' })
  @Max(5, { message: 'La calificación máxima es 5' })
  readonly calificacion?: number;
}